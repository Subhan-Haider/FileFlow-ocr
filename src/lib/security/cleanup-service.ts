import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { sanitizeFilename } from './path-sanitizer';
import { getMimeTypeForExt } from '../format-matrix';

// Base storage directory in the project root
const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'temp');
const UPLOADS_DIR = path.join(STORAGE_ROOT, 'uploads');
const OUTPUTS_DIR = path.join(STORAGE_ROOT, 'conversions');

// Default TTL: 30 minutes
const DEFAULT_TTL_MS = 30 * 60 * 1000;

export interface StoredFileMeta {
  id: string;
  originalName: string;
  outputName: string;
  mimeType: string;
  filePath: string;
  createdAt: number;
  size: number;
}

// In-memory cache for fast lookup within the same process
const fileRegistry = new Map<string, StoredFileMeta>();

/**
 * Ensures temporary directories exist
 */
export function ensureStorageDirs(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(OUTPUTS_DIR)) {
    fs.mkdirSync(OUTPUTS_DIR, { recursive: true });
  }
}

/**
 * Saves a buffer to the conversions directory, writes metadata to disk and in-memory
 */
export async function storeConvertedFile(
  buffer: Buffer,
  outputName: string,
  mimeType: string,
  originalName: string = 'file'
): Promise<{ fileId: string; filePath: string }> {
  ensureStorageDirs();

  const fileId = uuidv4();
  const safeName = sanitizeFilename(outputName);
  const diskFilename = `${fileId}_${safeName}`;
  const diskPath = path.join(OUTPUTS_DIR, diskFilename);
  const metaPath = path.join(OUTPUTS_DIR, `${fileId}.meta.json`);

  // Write converted data file
  await fs.promises.writeFile(diskPath, buffer);

  const meta: StoredFileMeta = {
    id: fileId,
    originalName,
    outputName: safeName,
    mimeType: mimeType || getMimeTypeForExt(safeName),
    filePath: diskPath,
    createdAt: Date.now(),
    size: buffer.length,
  };

  // Write persistent metadata JSON file
  try {
    await fs.promises.writeFile(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write meta JSON:', err);
  }

  // Also update in-memory cache
  fileRegistry.set(fileId, meta);

  return { fileId, filePath: diskPath };
}

/**
 * Retrieves file metadata by ID with persistent disk fallback
 */
export function getStoredFile(fileId: string): StoredFileMeta | null {
  ensureStorageDirs();

  // 1. Check in-memory map
  const cached = fileRegistry.get(fileId);
  if (cached && fs.existsSync(cached.filePath)) {
    return cached;
  }

  // 2. Check persistent metadata file on disk (${fileId}.meta.json)
  const metaPath = path.join(OUTPUTS_DIR, `${fileId}.meta.json`);
  if (fs.existsSync(metaPath)) {
    try {
      const raw = fs.readFileSync(metaPath, 'utf-8');
      const meta: StoredFileMeta = JSON.parse(raw);
      if (fs.existsSync(meta.filePath)) {
        fileRegistry.set(fileId, meta);
        return meta;
      }
    } catch (err) {
      console.warn(`Failed reading metadata file for ${fileId}:`, err);
    }
  }

  // 3. Robust fallback: scan conversions directory for file starting with ${fileId}_
  try {
    const files = fs.readdirSync(OUTPUTS_DIR);
    const targetPrefix = `${fileId}_`;
    const matchedFile = files.find((f) => f.startsWith(targetPrefix));

    if (matchedFile) {
      const filePath = path.join(OUTPUTS_DIR, matchedFile);
      const outputName = matchedFile.substring(targetPrefix.length);
      const stats = fs.statSync(filePath);
      const mimeType = getMimeTypeForExt(outputName);

      const recoveredMeta: StoredFileMeta = {
        id: fileId,
        originalName: outputName,
        outputName,
        mimeType,
        filePath,
        createdAt: stats.mtimeMs,
        size: stats.size,
      };

      fileRegistry.set(fileId, recoveredMeta);
      return recoveredMeta;
    }
  } catch (err) {
    console.error('Error scanning conversions directory:', err);
  }

  return null;
}

/**
 * Deletes a stored file and its metadata by ID
 */
export async function deleteStoredFile(fileId: string): Promise<boolean> {
  const meta = getStoredFile(fileId);
  fileRegistry.delete(fileId);

  const metaPath = path.join(OUTPUTS_DIR, `${fileId}.meta.json`);
  try {
    if (fs.existsSync(metaPath)) {
      await fs.promises.unlink(metaPath);
    }
  } catch {
    // ignore
  }

  if (!meta) return false;

  try {
    if (fs.existsSync(meta.filePath)) {
      await fs.promises.unlink(meta.filePath);
    }
    return true;
  } catch (err) {
    console.error(`Failed to delete file ${meta.filePath}:`, err);
    return false;
  }
}

/**
 * Scans storage directories and deletes files older than TTL
 */
export async function runCleanup(ttlMs: number = DEFAULT_TTL_MS): Promise<{ deletedCount: number }> {
  ensureStorageDirs();
  const now = Date.now();
  let deletedCount = 0;

  // Clean in-memory registry
  for (const [id, meta] of Array.from(fileRegistry.entries())) {
    if (now - meta.createdAt > ttlMs) {
      try {
        if (fs.existsSync(meta.filePath)) {
          await fs.promises.unlink(meta.filePath);
        }
      } catch {
        // ignore
      }
      fileRegistry.delete(id);
      deletedCount++;
    }
  }

  // Clean orphan files & meta files in storage directories
  const dirs = [UPLOADS_DIR, OUTPUTS_DIR];
  for (const dir of dirs) {
    try {
      const files = await fs.promises.readdir(dir);
      for (const file of files) {
        const fullPath = path.join(dir, file);
        try {
          const stats = await fs.promises.stat(fullPath);
          if (now - stats.mtimeMs > ttlMs) {
            await fs.promises.unlink(fullPath);
            deletedCount++;
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  }

  return { deletedCount };
}
