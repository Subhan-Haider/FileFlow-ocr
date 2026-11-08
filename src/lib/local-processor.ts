/**
 * Local Browser Processing Utilities
 * Executes text manipulations, JSON operations, diffing, ZIP inspections,
 * and file metadata analysis directly inside the user's browser.
 */

import JSZip from 'jszip';
import * as Diff from 'diff';

export interface TextStats {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  lines: number;
  paragraphs: number;
}

export function computeTextStats(text: string): TextStats {
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const words = text.trim() ? (text.trim().match(/\S+/g) || []).length : 0;
  const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
  const paragraphs = text.trim()
    ? text
        .split(/\n\s*\n/)
        .filter((p) => p.trim().length > 0).length
    : 0;

  return { characters, charactersNoSpaces, words, lines, paragraphs };
}

// ----------------------------------------------------
// Text Utilities
// ----------------------------------------------------

export function removeExtraSpaces(text: string): string {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.replace(/[ \t]+/g, ' '))
    .join('\n');
}

export function trimLines(text: string): string {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .join('\n');
}

export function normalizeLineEndings(text: string, to: '\n' | '\r\n' = '\n'): string {
  const normalized = text.replace(/\r\n|\r/g, '\n');
  return to === '\r\n' ? normalized.replace(/\n/g, '\r\n') : normalized;
}

export function removeBlankLines(text: string): string {
  return text
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim().length > 0)
    .join('\n');
}

export function removeDuplicateLines(text: string): string {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (!seen.has(line)) {
      seen.add(line);
      result.push(line);
    }
  }
  return result.join('\n');
}

export function sortLines(text: string, direction: 'asc' | 'desc' = 'asc'): string {
  const lines = text.split(/\r\n|\r|\n/);
  lines.sort((a, b) => (direction === 'asc' ? a.localeCompare(b) : b.localeCompare(a)));
  return lines.join('\n');
}

export function capitalizeSentences(text: string): string {
  return text.replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, p1, p2) => p1 + p2.toUpperCase());
}

export function findAndReplace(
  text: string,
  find: string,
  replaceWith: string,
  caseSensitive = false
): string {
  if (!find) return text;
  const flags = caseSensitive ? 'g' : 'gi';
  const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(escaped, flags), replaceWith);
}

// ----------------------------------------------------
// Text Comparison (Diff)
// ----------------------------------------------------

export interface DiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
  count?: number;
}

export interface DiffResult {
  parts: DiffPart[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
}

export function computeDiff(originalText: string, modifiedText: string): DiffResult {
  const diffs = Diff.diffLines(originalText, modifiedText);
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  for (const part of diffs) {
    const lines = part.value.split(/\r\n|\r|\n/).filter((_, idx, arr) => idx < arr.length - 1 || _ !== '');
    const count = lines.length || 1;
    if (part.added) addedCount += count;
    else if (part.removed) removedCount += count;
    else unchangedCount += count;
  }

  return {
    parts: diffs,
    addedCount,
    removedCount,
    unchangedCount,
  };
}

// ----------------------------------------------------
// JSON Tools
// ----------------------------------------------------

export interface JsonParseError {
  error: string;
  line?: number;
  column?: number;
}

export function parseJsonWithPosition(raw: string): { data?: any; error?: JsonParseError } {
  try {
    const data = JSON.parse(raw);
    return { data };
  } catch (err: any) {
    const msg = err.message || 'Invalid JSON';
    let line: number | undefined;
    let column: number | undefined;

    const lineColMatch = msg.match(/line (\d+) column (\d+)/i) || msg.match(/at (\d+):(\d+)/i);
    if (lineColMatch) {
      line = parseInt(lineColMatch[1], 10);
      column = parseInt(lineColMatch[2], 10);
    } else {
      const posMatch = msg.match(/position (\d+)/i);
      if (posMatch) {
        const pos = parseInt(posMatch[1], 10);
        const prefix = raw.slice(0, pos);
        line = prefix.split('\n').length;
        column = pos - prefix.lastIndexOf('\n');
      } else {
        line = 1;
        column = 1;
      }
    }

    return {
      error: {
        error: msg,
        line: line || 1,
        column: column || 1,
      },
    };
  }
}

export function formatJson(raw: string, space = 2): { formatted?: string; error?: JsonParseError } {
  const parsed = parseJsonWithPosition(raw);
  if (parsed.error) return { error: parsed.error };
  return { formatted: JSON.stringify(parsed.data, null, space) };
}

export function minifyJson(raw: string): { minified?: string; error?: JsonParseError } {
  const parsed = parseJsonWithPosition(raw);
  if (parsed.error) return { error: parsed.error };
  return { minified: JSON.stringify(parsed.data) };
}

export function jsonToCsv(raw: string): { csv?: string; error?: string } {
  const parsed = parseJsonWithPosition(raw);
  if (parsed.error) return { error: parsed.error.error };

  const data = parsed.data;
  let items: any[] = [];

  if (Array.isArray(data)) {
    items = data;
  } else if (typeof data === 'object' && data !== null) {
    // If it's an object with an array property, check if there's an obvious list
    const arrayKey = Object.keys(data).find((k) => Array.isArray(data[k]));
    if (arrayKey) {
      items = data[arrayKey];
    } else {
      items = [data];
    }
  } else {
    return { error: 'JSON root must be an array or object to convert to CSV.' };
  }

  if (items.length === 0) {
    return { csv: '' };
  }

  // Collect unique headers
  const headersSet = new Set<string>();
  for (const item of items) {
    if (typeof item === 'object' && item !== null) {
      for (const key of Object.keys(item)) {
        headersSet.add(key);
      }
    } else {
      headersSet.add('value');
    }
  }

  const headers = Array.from(headersSet);
  const escapeCell = (val: any) => {
    if (val === null || val === undefined) return '';
    let str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      str = `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCell).join(',')];
  for (const item of items) {
    if (typeof item === 'object' && item !== null) {
      const row = headers.map((h) => escapeCell(item[h]));
      lines.push(row.join(','));
    } else {
      lines.push(escapeCell(item));
    }
  }

  return { csv: lines.join('\n') };
}

export function csvToJson(raw: string): { json?: string; error?: string } {
  const lines = raw.split(/\r\n|\r|\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { json: '[]' };

  // Simple CSV parser supporting quotes
  const parseLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        cells.push(current);
        current = '';
      } else {
        current += c;
      }
    }
    cells.push(current);
    return cells;
  };

  const headers = parseLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, any>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = parseLine(lines[i]);
    const rowObj: Record<string, any> = {};
    headers.forEach((h, idx) => {
      let val: any = cells[idx] !== undefined ? cells[idx].trim() : '';
      if (!isNaN(Number(val)) && val !== '') {
        val = Number(val);
      } else if (val.toLowerCase() === 'true') {
        val = true;
      } else if (val.toLowerCase() === 'false') {
        val = false;
      } else if (val.toLowerCase() === 'null') {
        val = null;
      }
      rowObj[h] = val;
    });
    rows.push(rowObj);
  }

  return { json: JSON.stringify(rows, null, 2) };
}

// ----------------------------------------------------
// Local HTML Text Extractor (Sanitized & Untrusted Safe)
// ----------------------------------------------------

export function extractTextFromHtml(html: string): string {
  // Strip script, style, noscript, svg, and iframe tags
  let cleaned = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '');

  // Replace block elements with line breaks
  cleaned = cleaned.replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|article)>/gi, '\n');
  cleaned = cleaned.replace(/<br\s*[\/]?>/gi, '\n');
  cleaned = cleaned.replace(/<td\b[^>]*>/gi, '\t');

  // Strip all remaining HTML tags
  cleaned = cleaned.replace(/<[^>]+>/g, '');

  // Decode common HTML entities
  cleaned = cleaned
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  // Normalize blank lines
  return cleaned
    .split(/\r\n|\r|\n/)
    .map((l) => l.trim())
    .filter((l, i, arr) => l.length > 0 || (i > 0 && arr[i - 1].length > 0))
    .join('\n');
}

// ----------------------------------------------------
// Local File Inspector & Magic Bytes
// ----------------------------------------------------

export interface InspectedMetadata {
  filename: string;
  extension: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  browserMime: string;
  detectedFormat: string;
  magicSignatureHex: string;
  extensionMatchesContent: boolean;
  isTruncatedOrEmpty: boolean;
  processingMethod: 'local' | 'server';
  imageDimensions?: { width: number; height: number; aspectRatio: string };
  textStats?: TextStats;
  archiveStats?: { fileCount: number; folderCount: number; uncompressedBytes: number };
  warning?: string;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export async function inspectFileLocally(file: File): Promise<InspectedMetadata> {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const buffer = await file.slice(0, 16).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ')
    .toUpperCase();

  let detected = 'Unknown / Plaintext';
  let isTruncatedOrEmpty = file.size === 0;

  // Check magic byte signatures
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    detected = 'PDF Document';
  } else if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    detected = 'PNG Image';
  } else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    detected = 'JPEG Image';
  } else if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    detected = ['docx', 'xlsx', 'pptx'].includes(extension)
      ? `${extension.toUpperCase()} Office Package`
      : 'ZIP Archive';
  } else if (
    bytes[0] === 0x37 &&
    bytes[1] === 0x7a &&
    bytes[2] === 0xbc &&
    bytes[3] === 0xaf &&
    bytes[4] === 0x27 &&
    bytes[5] === 0x1c
  ) {
    detected = '7-Zip Archive';
  } else if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    detected = 'WebP Image';
  } else if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    detected = 'GIF Image';
  }

  // Extension matching validation
  let extensionMatchesContent = true;
  let warning: string | undefined;

  if (detected.includes('PDF') && extension !== 'pdf') {
    extensionMatchesContent = false;
    warning = `Warning: File has .${extension} extension but contains PDF binary header (%PDF).`;
  } else if (detected.includes('PNG') && extension !== 'png') {
    extensionMatchesContent = false;
    warning = `Warning: File has .${extension} extension but contains PNG image data.`;
  } else if (detected.includes('JPEG') && !['jpg', 'jpeg'].includes(extension)) {
    extensionMatchesContent = false;
    warning = `Warning: File has .${extension} extension but contains JPEG image data.`;
  } else if (detected.includes('ZIP') && !['zip', 'docx', 'xlsx', 'pptx', 'epub'].includes(extension)) {
    extensionMatchesContent = false;
    warning = `Warning: File has .${extension} extension but contains PK-ZIP container data.`;
  }

  if (file.size === 0) {
    warning = 'File is completely empty (0 bytes).';
  }

  const result: InspectedMetadata = {
    filename: file.name,
    extension,
    fileSizeBytes: file.size,
    fileSizeFormatted: formatBytes(file.size),
    browserMime: file.type || 'application/octet-stream',
    detectedFormat: detected,
    magicSignatureHex: hex,
    extensionMatchesContent,
    isTruncatedOrEmpty,
    processingMethod: ['txt', 'md', 'html', 'json', 'csv', 'tsv', 'zip'].includes(extension)
      ? 'local'
      : 'server',
    warning,
  };

  // If image, inspect dimensions
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(extension) && file.size > 0 && typeof window !== 'undefined') {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = url;
      });
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const divisor = gcd(img.naturalWidth, img.naturalHeight) || 1;
      result.imageDimensions = {
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: `${img.naturalWidth / divisor}:${img.naturalHeight / divisor}`,
      };
      URL.revokeObjectURL(url);
    } catch {
      // Ignored if image couldn't decode
    }
  }

  // If text file, inspect stats
  if (['txt', 'md', 'json', 'csv', 'tsv', 'html'].includes(extension) && file.size < 5 * 1024 * 1024) {
    try {
      const text = await file.text();
      result.textStats = computeTextStats(text);
    } catch {
      // Ignored
    }
  }

  // If zip, inspect archive stats
  if (extension === 'zip') {
    try {
      const zip = await JSZip.loadAsync(file);
      let fileCount = 0;
      let folderCount = 0;
      let uncompressedBytes = 0;
      zip.forEach((path, entry) => {
        if (entry.dir) {
          folderCount++;
        } else {
          fileCount++;
          // @ts-ignore
          uncompressedBytes += entry._data?.uncompressedSize || 0;
        }
      });
      result.archiveStats = {
        fileCount,
        folderCount,
        uncompressedBytes,
      };
    } catch {
      // Ignored
    }
  }

  return result;
}

// ----------------------------------------------------
// Local ZIP Archive Explorer
// ----------------------------------------------------

export interface LocalZipEntry {
  path: string;
  name: string;
  dir: boolean;
  size: number;
  formattedSize: string;
  date: Date;
}

export async function readLocalZipEntries(file: File): Promise<LocalZipEntry[]> {
  const zip = await JSZip.loadAsync(file);
  const entries: LocalZipEntry[] = [];

  zip.forEach((relativePath, zipEntry) => {
    // Sanitize path against traversal
    if (relativePath.includes('..') || relativePath.startsWith('/') || relativePath.startsWith('\\')) {
      return; // Skip unsafe paths
    }

    // @ts-ignore
    const size = zipEntry._data?.uncompressedSize || 0;
    entries.push({
      path: relativePath,
      name: relativePath.split('/').filter(Boolean).pop() || relativePath,
      dir: zipEntry.dir,
      size,
      formattedSize: formatBytes(size),
      date: zipEntry.date,
    });
  });

  return entries;
}

export async function readZipFileText(file: File, entryPath: string): Promise<string> {
  const zip = await JSZip.loadAsync(file);
  const entry = zip.file(entryPath);
  if (!entry) throw new Error(`Entry not found: ${entryPath}`);
  return entry.async('string');
}

export async function createZipFromSelected(
  sourceFile: File,
  selectedPaths: string[]
): Promise<Blob> {
  const sourceZip = await JSZip.loadAsync(sourceFile);
  const targetZip = new JSZip();

  for (const path of selectedPaths) {
    const entry = sourceZip.file(path);
    if (entry) {
      const content = await entry.async('uint8array');
      targetZip.file(path, content);
    }
  }

  return targetZip.generateAsync({ type: 'blob' });
}
