import { normalizeExtension } from '../format-matrix';

export interface FileValidationOptions {
  maxSizeBytes?: number; // default: 50MB
  allowedExtensions?: string[];
}

export interface ValidationResult {
  isValid: boolean;
  detectedExtension?: string;
  error?: string;
}

const DEFAULT_MAX_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_ARCHIVE_UNCOMPRESSED_BYTES = 150 * 1024 * 1024; // 150MB
export const MAX_ARCHIVE_ENTRIES = 1000;
export const MAX_DECOMPRESSION_RATIO = 100; // 100:1 ratio limit

/**
 * Validates file buffer against known magic bytes to prevent spoofing
 */
export function inspectFileMagicBytes(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 4) return null;

  // PDF: %PDF- (0x25 0x50 0x44 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return 'pdf';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'jpg';
  }

  // GIF: GIF87a or GIF89a (47 49 46 38)
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return 'gif';
  }

  // WebP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'webp';
  }

  // ZIP signature: PK\x03\x04 (50 4B 03 04)
  // Used by ZIP, DOCX, XLSX, PPTX, EPUB
  if (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06)
  ) {
    return 'zip'; // or zip-based container (docx, xlsx, pptx, epub)
  }

  // GZ: 1F 8B
  if (buffer[0] === 0x1f && buffer[1] === 0x8b) {
    return 'gz';
  }

  // 7Z: 37 7A BC AF 27 1C
  if (
    buffer.length >= 6 &&
    buffer[0] === 0x37 &&
    buffer[1] === 0x7a &&
    buffer[2] === 0xbc &&
    buffer[3] === 0xaf &&
    buffer[4] === 0x27 &&
    buffer[5] === 0x1c
  ) {
    return '7z';
  }

  // BMP: BM (42 4D)
  if (buffer[0] === 0x42 && buffer[1] === 0x4d) {
    return 'bmp';
  }

  // TIFF: II*\0 (49 49 2A 00) or MM\0* (4D 4D 00 2A)
  if (
    (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
    (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)
  ) {
    return 'tiff';
  }

  // RTF: {\rtf (7B 5C 72 74 66)
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x7b &&
    buffer[1] === 0x5c &&
    buffer[2] === 0x72 &&
    buffer[3] === 0x74 &&
    buffer[4] === 0x66
  ) {
    return 'rtf';
  }

  // Executable check (PE / DOS executable: MZ - 4D 5A, or ELF: 7F 45 4C 46) -> Strictly disallowed!
  if (
    (buffer[0] === 0x4d && buffer[1] === 0x5a) ||
    (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46)
  ) {
    return 'executable_blocked';
  }

  return null;
}

/**
 * Validates file upload for security, size limit, and format consistency
 */
export function validateUploadedFile(
  filename: string,
  buffer: Buffer,
  options: FileValidationOptions = {}
): ValidationResult {
  const maxSize = options.maxSizeBytes || DEFAULT_MAX_SIZE;

  // 1. File size check
  if (buffer.length > maxSize) {
    const sizeMb = (buffer.length / (1024 * 1024)).toFixed(1);
    const limitMb = (maxSize / (1024 * 1024)).toFixed(0);
    return {
      isValid: false,
      error: `File is too large (${sizeMb} MB). Maximum allowed size is ${limitMb} MB.`,
    };
  }

  if (buffer.length === 0) {
    return {
      isValid: false,
      error: 'Uploaded file is empty (0 bytes).',
    };
  }

  // 2. Extension check
  const declaredExt = normalizeExtension(filename);
  if (!declaredExt) {
    return {
      isValid: false,
      error: 'File has no extension. Please upload a file with a valid extension.',
    };
  }

  // 3. Executable check
  const magic = inspectFileMagicBytes(buffer);
  if (magic === 'executable_blocked') {
    return {
      isValid: false,
      error: 'Security Alert: Executable binaries or scripts are not permitted.',
    };
  }

  // 4. Magic byte mismatch detection
  // If magic detected is an image or PDF, but declared is text or vice versa
  if (magic && magic !== 'zip') {
    const imageTypes = ['png', 'jpg', 'gif', 'webp', 'bmp', 'tiff'];
    if (magic === 'pdf' && declaredExt !== 'pdf') {
      return {
        isValid: false,
        error: `File appears to be a PDF, but has extension .${declaredExt}.`,
      };
    }
    if (imageTypes.includes(magic) && !imageTypes.includes(declaredExt)) {
      return {
        isValid: false,
        error: `File header matches an image (${magic}), but declared format is .${declaredExt}.`,
      };
    }
  }

  return {
    isValid: true,
    detectedExtension: declaredExt,
  };
}

