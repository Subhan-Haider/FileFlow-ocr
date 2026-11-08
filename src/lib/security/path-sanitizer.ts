import path from 'path';

/**
 * Sanitizes an untrusted filename to prevent path traversal, command injection,
 * or unsafe filesystem operations.
 */
export function sanitizeFilename(filename: string, fallback: string = 'file'): string {
  if (!filename || typeof filename !== 'string') {
    return fallback;
  }

  // Remove null bytes
  let clean = filename.replace(/\0/g, '');

  // Extract base filename only, stripping any path directory characters
  clean = path.basename(clean);

  // Replace any dangerous characters (Windows + Unix illegal chars: < > : " / \ | ? *)
  clean = clean.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_');

  // Strip leading dots or whitespace
  clean = clean.replace(/^[\.\s]+/, '');

  // Limit filename length to 200 chars
  if (clean.length > 200) {
    const ext = path.extname(clean);
    const base = path.basename(clean, ext);
    clean = base.substring(0, 190) + ext;
  }

  return clean || fallback;
}

/**
 * Verifies that a target file path strictly resides within the designated base directory.
 * Throws an error or returns null if a path traversal attempt is detected.
 */
export function resolveSafePath(baseDir: string, relativePath: string): string {
  // Disallow any relative traversal elements
  if (relativePath.includes('..') || path.isAbsolute(relativePath)) {
    throw new Error('Security Violation: Path traversal attempt detected');
  }

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(baseDir, relativePath);

  // Ensure target starts with the base path followed by path separator or end
  if (!resolvedTarget.startsWith(resolvedBase + path.sep) && resolvedTarget !== resolvedBase) {
    throw new Error('Security Violation: Path traversal attempt detected');
  }

  return resolvedTarget;
}
