import AdmZip from 'adm-zip';
import tar from 'tar-stream';
import zlib from 'zlib';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFileSync } from 'child_process';
import { ArchiveEntry, ArchiveInspectionResult } from '../types';
import {
  MAX_ARCHIVE_ENTRIES,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
  MAX_DECOMPRESSION_RATIO,
} from '../security/file-validator';
import { sanitizeFilename } from '../security/path-sanitizer';

// Dynamically resolve 7zip-bin if installed
let path7za: string | null = null;
try {
  const sevenZipBin = require('7zip-bin');
  path7za = sevenZipBin.path7za;
} catch {
  // fallback if not available
}

const TEXT_EXTS = ['.txt', '.md', '.html', '.htm', '.json', '.xml', '.csv', '.tsv', '.srt', '.vtt', '.log', '.rtf'];
const DANGEROUS_EXTS = ['.exe', '.dll', '.bat', '.cmd', '.sh', '.vbs', '.ps1', '.scr', '.com', '.msi'];

/**
 * Checks if a filename has an executable or risky script extension
 */
export function isDangerousArchiveEntry(entryPath: string): boolean {
  const ext = path.extname(entryPath).toLowerCase();
  return DANGEROUS_EXTS.includes(ext);
}

/**
 * Checks if a file inside an archive is readable text
 */
export function isTextExtractable(entryPath: string): boolean {
  const ext = path.extname(entryPath).toLowerCase();
  return TEXT_EXTS.includes(ext);
}

/**
 * Safely inspects archive contents without unpacking to disk
 * Protects against zip bombs, excessive entries, and path traversal
 */
export async function inspectArchive(
  buffer: Buffer,
  format: string
): Promise<ArchiveInspectionResult> {
  const normFormat = format.toLowerCase();

  if (normFormat === 'zip') {
    let zip: AdmZip;
    try {
      zip = new AdmZip(buffer);
    } catch (e: any) {
      throw new Error(`Failed to parse ZIP archive: ${e.message}`);
    }

    const zipEntries = zip.getEntries();
    if (zipEntries.length > MAX_ARCHIVE_ENTRIES) {
      throw new Error(
        `Archive bomb detected: Contains ${zipEntries.length} files (limit: ${MAX_ARCHIVE_ENTRIES})`
      );
    }

    let totalUncompressed = 0;
    const entries: ArchiveEntry[] = [];

    for (const entry of zipEntries) {
      totalUncompressed += entry.header.size;
      if (totalUncompressed > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new Error(
          `Archive bomb detected: Uncompressed size exceeds ${MAX_ARCHIVE_UNCOMPRESSED_BYTES / (1024 * 1024)} MB`
        );
      }

      if (entry.header.compressedSize > 0) {
        const ratio = entry.header.size / entry.header.compressedSize;
        if (ratio > MAX_DECOMPRESSION_RATIO && entry.header.size > 10 * 1024 * 1024) {
          throw new Error(`Archive bomb detected: Suspicious compression ratio (${ratio.toFixed(0)}:1) for ${entry.entryName}`);
        }
      }

      const cleanPath = entry.entryName.replace(/\.\.[\/\\]/g, '').replace(/^[\\\/]+/, '');

      entries.push({
        path: cleanPath,
        name: path.basename(cleanPath),
        size: entry.header.size,
        compressedSize: entry.header.compressedSize,
        isDirectory: entry.isDirectory,
        isTextExtractable: isTextExtractable(cleanPath),
        date: entry.header.time ? new Date(entry.header.time).toISOString() : undefined,
      });
    }

    return {
      success: true,
      archiveType: 'ZIP',
      totalFiles: entries.filter((e) => !e.isDirectory).length,
      totalSize: totalUncompressed,
      compressedSize: buffer.length,
      entries,
    };
  }

  // Handle 7-Zip (.7z) archives via 7za binary
  if (normFormat === '7z') {
    if (!path7za) {
      throw new Error('7-Zip extraction tool is not available on this server.');
    }

    const tempDir = path.join(os.tmpdir(), `7z_inspect_${Date.now()}_${Math.random().toString(36).substring(7)}`);
    fs.mkdirSync(tempDir, { recursive: true });
    const archivePath = path.join(tempDir, 'input.7z');
    fs.writeFileSync(archivePath, buffer);

    try {
      const output = execFileSync(path7za, ['l', '-slt', archivePath], { timeout: 15000 }).toString('utf-8');
      const blocks = output.split(/\r?\n\r?\n/);
      const entries: ArchiveEntry[] = [];
      let totalUncompressed = 0;

      for (const block of blocks) {
        const lines = block.split(/\r?\n/);
        let itemPath = '';
        let size = 0;
        let packedSize = 0;
        let isDir = false;
        let modified = '';

        for (const line of lines) {
          if (line.startsWith('Path = ')) itemPath = line.substring(7).trim();
          else if (line.startsWith('Size = ')) size = parseInt(line.substring(7).trim(), 10) || 0;
          else if (line.startsWith('Packed Size = ')) packedSize = parseInt(line.substring(14).trim(), 10) || 0;
          else if (line.startsWith('Folder = ')) isDir = line.substring(9).trim() === '+';
          else if (line.startsWith('Modified = ')) modified = line.substring(11).trim();
        }

        // Filter out header archive metadata block
        if (!itemPath || itemPath.toLowerCase().endsWith('input.7z')) continue;

        // Anti-traversal clean
        const cleanPath = itemPath.replace(/\.\.[\/\\]/g, '').replace(/^[\\\/]+/, '');
        totalUncompressed += size;

        if (totalUncompressed > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
          throw new Error('Archive bomb detected: Uncompressed size exceeds limit');
        }

        entries.push({
          path: cleanPath,
          name: path.basename(cleanPath),
          size,
          compressedSize: packedSize,
          isDirectory: isDir,
          isTextExtractable: isTextExtractable(cleanPath),
          date: modified || undefined,
        });
      }

      return {
        success: true,
        archiveType: '7Z',
        totalFiles: entries.filter((e) => !e.isDirectory).length,
        totalSize: totalUncompressed,
        compressedSize: buffer.length,
        entries,
      };
    } finally {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }

  // Handle TAR or TAR.GZ
  if (normFormat === 'tar' || normFormat === 'gz' || normFormat === 'tgz') {
    return new Promise((resolve, reject) => {
      let tarBuffer = buffer;
      if (normFormat === 'gz' || normFormat === 'tgz') {
        try {
          tarBuffer = zlib.gunzipSync(buffer);
        } catch (e: any) {
          return reject(new Error(`Failed to decompress gzip archive: ${e.message}`));
        }
      }

      const extract = tar.extract();
      const entries: ArchiveEntry[] = [];
      let totalUncompressed = 0;

      extract.on('entry', (header, stream, next) => {
        totalUncompressed += header.size || 0;
        if (totalUncompressed > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
          return reject(new Error('Archive bomb detected: Exceeds safe decompression limits'));
        }
        if (entries.length > MAX_ARCHIVE_ENTRIES) {
          return reject(new Error('Archive bomb detected: Exceeds maximum entry count'));
        }

        const cleanPath = header.name.replace(/\.\.[\/\\]/g, '').replace(/^[\\\/]+/, '');
        entries.push({
          path: cleanPath,
          name: path.basename(cleanPath),
          size: header.size || 0,
          compressedSize: header.size || 0,
          isDirectory: header.type === 'directory',
          isTextExtractable: isTextExtractable(cleanPath),
          date: header.mtime ? header.mtime.toISOString() : undefined,
        });

        stream.on('end', () => next());
        stream.resume(); // drain stream
      });

      extract.on('finish', () => {
        resolve({
          success: true,
          archiveType: normFormat.toUpperCase(),
          totalFiles: entries.filter((e) => !e.isDirectory).length,
          totalSize: totalUncompressed,
          compressedSize: buffer.length,
          entries,
        });
      });

      extract.on('error', (err) => reject(new Error(`Tar parsing error: ${err.message}`)));

      extract.end(tarBuffer);
    });
  }

  throw new Error(`Unsupported archive format: ${format}`);
}

/**
 * Extracts a specific file from an archive safely
 */
export async function extractSingleFile(
  buffer: Buffer,
  format: string,
  entryPath: string
): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
  const normFormat = format.toLowerCase();
  const targetNormalized = entryPath.replace(/\\/g, '/').replace(/^\/+/, '');

  if (normFormat === 'zip') {
    const zip = new AdmZip(buffer);
    const entry = zip.getEntries().find((e) => {
      const eName = e.entryName.replace(/\\/g, '/').replace(/^\/+/, '');
      return eName === targetNormalized;
    });

    if (!entry || entry.isDirectory) {
      throw new Error(`Entry "${entryPath}" not found in ZIP archive`);
    }

    if (entry.header.size > 50 * 1024 * 1024) {
      throw new Error('Individual extracted file exceeds 50MB limit');
    }

    const data = entry.getData();
    const safeName = sanitizeFilename(path.basename(targetNormalized));
    return {
      buffer: data,
      filename: safeName,
      mimeType: 'application/octet-stream',
    };
  }

  // 7Z extraction via 7za binary
  if (normFormat === '7z') {
    if (!path7za) throw new Error('7-Zip tool is not available on this server');

    const tempDir = path.join(os.tmpdir(), `7z_extract_${Date.now()}_${Math.random().toString(36).substring(7)}`);
    fs.mkdirSync(tempDir, { recursive: true });
    const archivePath = path.join(tempDir, 'input.7z');
    const outDir = path.join(tempDir, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(archivePath, buffer);

    try {
      execFileSync(path7za, ['e', archivePath, `-o${outDir}`, targetNormalized, '-y'], { timeout: 15000 });
      const baseFilename = path.basename(targetNormalized);
      const extractedPath = path.join(outDir, baseFilename);

      if (!fs.existsSync(extractedPath)) {
        throw new Error(`File "${baseFilename}" could not be extracted from 7Z archive`);
      }

      const fileData = fs.readFileSync(extractedPath);
      return {
        buffer: fileData,
        filename: sanitizeFilename(baseFilename),
        mimeType: 'application/octet-stream',
      };
    } finally {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }

  if (normFormat === 'tar' || normFormat === 'gz' || normFormat === 'tgz') {
    return new Promise((resolve, reject) => {
      let tarBuffer = buffer;
      if (normFormat === 'gz' || normFormat === 'tgz') {
        try {
          tarBuffer = zlib.gunzipSync(buffer);
        } catch (e: any) {
          return reject(e);
        }
      }

      const extract = tar.extract();
      let found = false;

      extract.on('entry', (header, stream, next) => {
        const cleanName = header.name.replace(/\\/g, '/').replace(/^\/+/, '');
        if (cleanName === targetNormalized && !found && header.type !== 'directory') {
          found = true;
          const chunks: Buffer[] = [];
          stream.on('data', (c) => chunks.push(c));
          stream.on('end', () => {
            const data = Buffer.concat(chunks);
            resolve({
              buffer: data,
              filename: sanitizeFilename(path.basename(cleanName)),
              mimeType: 'application/octet-stream',
            });
          });
          stream.resume();
        } else {
          stream.on('end', () => next());
          stream.resume();
        }
      });

      extract.on('finish', () => {
        if (!found) reject(new Error(`Entry "${entryPath}" not found in archive`));
      });

      extract.on('error', (err) => reject(err));
      extract.end(tarBuffer);
    });
  }

  throw new Error(`Unsupported archive format: ${format}`);
}

/**
 * Extracts readable text from all supported documents inside the archive
 */
export async function extractAllTextFromArchive(
  buffer: Buffer,
  format: string
): Promise<string> {
  const normFormat = format.toLowerCase();
  const results: string[] = [];

  if (normFormat === 'zip') {
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();

    for (const entry of entries) {
      if (entry.isDirectory) continue;
      if (isTextExtractable(entry.entryName)) {
        try {
          const content = entry.getData().toString('utf-8');
          results.push(`=================================================================\nFILE: ${entry.entryName}\n=================================================================\n\n${content}`);
        } catch {
          // ignore binary decoding errors
        }
      }
    }
  } else if (normFormat === '7z' && path7za) {
    const tempDir = path.join(os.tmpdir(), `7z_txt_${Date.now()}_${Math.random().toString(36).substring(7)}`);
    fs.mkdirSync(tempDir, { recursive: true });
    const archivePath = path.join(tempDir, 'input.7z');
    const outDir = path.join(tempDir, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(archivePath, buffer);

    try {
      execFileSync(path7za, ['x', archivePath, `-o${outDir}`, '-y'], { timeout: 20000 });
      const readDirRecursive = (dir: string) => {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            readDirRecursive(fullPath);
          } else if (isTextExtractable(file)) {
            try {
              const content = fs.readFileSync(fullPath, 'utf-8');
              const relName = path.relative(outDir, fullPath).replace(/\\/g, '/');
              results.push(`=================================================================\nFILE: ${relName}\n=================================================================\n\n${content}`);
            } catch {
              // ignore
            }
          }
        }
      };
      readDirRecursive(outDir);
    } finally {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }

  if (results.length === 0) {
    return 'No plain text documents found inside this archive.';
  }

  return results.join('\n\n\n');
}

/**
 * Repacks any archive format into a clean standard ZIP archive
 */
export async function repackArchiveToZip(
  buffer: Buffer,
  format: string
): Promise<Buffer> {
  const normFormat = format.toLowerCase();
  if (normFormat === 'zip') {
    return buffer; // already a zip
  }

  const outZip = new AdmZip();

  // 7Z to ZIP conversion
  if (normFormat === '7z') {
    if (!path7za) throw new Error('7-Zip tool is not available on this server');

    const tempDir = path.join(os.tmpdir(), `7z_repack_${Date.now()}_${Math.random().toString(36).substring(7)}`);
    fs.mkdirSync(tempDir, { recursive: true });
    const archivePath = path.join(tempDir, 'input.7z');
    const outDir = path.join(tempDir, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(archivePath, buffer);

    try {
      execFileSync(path7za, ['x', archivePath, `-o${outDir}`, '-y'], { timeout: 20000 });
      (outZip as any).addLocalFolder(outDir);
      return outZip.toBuffer();
    } finally {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }

  if (normFormat === 'tar' || normFormat === 'gz' || normFormat === 'tgz') {
    return new Promise((resolve, reject) => {
      let tarBuffer = buffer;
      if (normFormat === 'gz' || normFormat === 'tgz') {
        try {
          tarBuffer = zlib.gunzipSync(buffer);
        } catch (e: any) {
          return reject(e);
        }
      }

      const extract = tar.extract();
      extract.on('entry', (header, stream, next) => {
        if (header.type === 'directory') {
          next();
          return;
        }

        const chunks: Buffer[] = [];
        stream.on('data', (c) => chunks.push(c));
        stream.on('end', () => {
          const data = Buffer.concat(chunks);
          const cleanName = header.name.replace(/\.\.[\/\\]/g, '').replace(/^[\\\/]+/, '');
          outZip.addFile(cleanName, data);
          next();
        });
      });

      extract.on('finish', () => resolve(outZip.toBuffer()));
      extract.on('error', (err) => reject(err));
      extract.end(tarBuffer);
    });
  }

  throw new Error(`Cannot repack ${format} to ZIP`);
}
