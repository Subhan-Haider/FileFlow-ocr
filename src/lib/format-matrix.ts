import { FileCategory, FormatDefinition } from './types';

export const ALL_FORMATS: Record<string, FormatDefinition> = {
  // Documents
  pdf: {
    id: 'pdf',
    name: 'Portable Document Format',
    category: 'document',
    mimeTypes: ['application/pdf'],
    extensions: ['pdf'],
    description: 'Universal document format by Adobe',
    isTextExtractable: true,
  },
  docx: {
    id: 'docx',
    name: 'Microsoft Word (DOCX)',
    category: 'document',
    mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    extensions: ['docx'],
    description: 'Modern Microsoft Word document',
    isTextExtractable: true,
  },
  doc: {
    id: 'doc',
    name: 'Microsoft Word 97-2003 (DOC)',
    category: 'document',
    mimeTypes: ['application/msword'],
    extensions: ['doc'],
    description: 'Legacy Microsoft Word document',
    isTextExtractable: true,
  },
  txt: {
    id: 'txt',
    name: 'Plain Text (TXT)',
    category: 'document',
    mimeTypes: ['text/plain'],
    extensions: ['txt', 'text'],
    description: 'Standard unformatted plain text',
    isTextExtractable: true,
  },
  rtf: {
    id: 'rtf',
    name: 'Rich Text Format (RTF)',
    category: 'document',
    mimeTypes: ['application/rtf', 'text/rtf'],
    extensions: ['rtf'],
    description: 'Cross-platform formatted text',
    isTextExtractable: true,
  },
  odt: {
    id: 'odt',
    name: 'OpenDocument Text (ODT)',
    category: 'document',
    mimeTypes: ['application/vnd.oasis.opendocument.text'],
    extensions: ['odt'],
    description: 'Open standard word processor format',
    isTextExtractable: true,
  },
  html: {
    id: 'html',
    name: 'HyperText Markup Language (HTML)',
    category: 'document',
    mimeTypes: ['text/html'],
    extensions: ['html', 'htm'],
    description: 'Standard web document format',
    isTextExtractable: true,
  },
  md: {
    id: 'md',
    name: 'Markdown (MD)',
    category: 'document',
    mimeTypes: ['text/markdown', 'text/x-markdown'],
    extensions: ['md', 'markdown'],
    description: 'Lightweight markup language with plain text syntax',
    isTextExtractable: true,
  },
  epub: {
    id: 'epub',
    name: 'Electronic Publication (EPUB)',
    category: 'document',
    mimeTypes: ['application/epub+zip'],
    extensions: ['epub'],
    description: 'Standard digital book format',
    isTextExtractable: true,
  },

  // Spreadsheets
  xlsx: {
    id: 'xlsx',
    name: 'Microsoft Excel (XLSX)',
    category: 'spreadsheet',
    mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    extensions: ['xlsx'],
    description: 'Modern Excel spreadsheet',
    isTextExtractable: true,
  },
  xls: {
    id: 'xls',
    name: 'Microsoft Excel 97-2003 (XLS)',
    category: 'spreadsheet',
    mimeTypes: ['application/vnd.ms-excel'],
    extensions: ['xls'],
    description: 'Legacy Excel spreadsheet',
    isTextExtractable: true,
  },
  ods: {
    id: 'ods',
    name: 'OpenDocument Spreadsheet (ODS)',
    category: 'spreadsheet',
    mimeTypes: ['application/vnd.oasis.opendocument.spreadsheet'],
    extensions: ['ods'],
    description: 'OpenDocument spreadsheet format',
    isTextExtractable: true,
  },
  csv: {
    id: 'csv',
    name: 'Comma-Separated Values (CSV)',
    category: 'spreadsheet',
    mimeTypes: ['text/csv', 'application/csv'],
    extensions: ['csv'],
    description: 'Tabular data stored in plain text',
    isTextExtractable: true,
  },
  tsv: {
    id: 'tsv',
    name: 'Tab-Separated Values (TSV)',
    category: 'spreadsheet',
    mimeTypes: ['text/tab-separated-values'],
    extensions: ['tsv'],
    description: 'Tab-delimited tabular data',
    isTextExtractable: true,
  },

  // Data
  json: {
    id: 'json',
    name: 'JavaScript Object Notation (JSON)',
    category: 'data',
    mimeTypes: ['application/json', 'text/json'],
    extensions: ['json'],
    description: 'Standard data interchange format',
    isTextExtractable: true,
  },
  xml: {
    id: 'xml',
    name: 'Extensible Markup Language (XML)',
    category: 'data',
    mimeTypes: ['application/xml', 'text/xml'],
    extensions: ['xml'],
    description: 'Hierarchical markup data format',
    isTextExtractable: true,
  },

  // Images
  png: {
    id: 'png',
    name: 'Portable Network Graphics (PNG)',
    category: 'image',
    mimeTypes: ['image/png'],
    extensions: ['png'],
    description: 'Lossless raster image format with transparency',
  },
  jpg: {
    id: 'jpg',
    name: 'JPEG Image (JPG)',
    category: 'image',
    mimeTypes: ['image/jpeg', 'image/jpg'],
    extensions: ['jpg', 'jpeg'],
    description: 'Standard compressed digital photo format',
  },
  webp: {
    id: 'webp',
    name: 'WebP Image (WebP)',
    category: 'image',
    mimeTypes: ['image/webp'],
    extensions: ['webp'],
    description: 'Modern high-compression image format for web',
  },
  gif: {
    id: 'gif',
    name: 'Graphics Interchange Format (GIF)',
    category: 'image',
    mimeTypes: ['image/gif'],
    extensions: ['gif'],
    description: 'Bitmap image format supporting animation',
  },
  bmp: {
    id: 'bmp',
    name: 'Bitmap Image (BMP)',
    category: 'image',
    mimeTypes: ['image/bmp', 'image/x-ms-bmp'],
    extensions: ['bmp'],
    description: 'Uncompressed raster graphics format',
  },
  tiff: {
    id: 'tiff',
    name: 'Tagged Image File Format (TIFF)',
    category: 'image',
    mimeTypes: ['image/tiff'],
    extensions: ['tiff', 'tif'],
    description: 'High-quality image format popular in photography and print',
  },

  // Archives
  zip: {
    id: 'zip',
    name: 'ZIP Archive',
    category: 'archive',
    mimeTypes: ['application/zip', 'application/x-zip-compressed'],
    extensions: ['zip'],
    description: 'Widely used archive file format with lossless data compression',
  },
  tar: {
    id: 'tar',
    name: 'TAR Archive',
    category: 'archive',
    mimeTypes: ['application/x-tar'],
    extensions: ['tar'],
    description: 'Tape archive format widely used on Unix systems',
  },
  gz: {
    id: 'gz',
    name: 'GZip Archive',
    category: 'archive',
    mimeTypes: ['application/gzip', 'application/x-gzip'],
    extensions: ['gz', 'tgz'],
    description: 'Compressed archive using the DEFLATE algorithm',
  },
  '7z': {
    id: '7z',
    name: '7-Zip Archive (7Z)',
    category: 'archive',
    mimeTypes: ['application/x-7z-compressed'],
    extensions: ['7z'],
    description: 'High compression ratio archive container',
    isTextExtractable: true,
  },

  // Subtitles
  srt: {
    id: 'srt',
    name: 'SubRip Subtitle (SRT)',
    category: 'subtitle',
    mimeTypes: ['application/x-subrip', 'text/plain'],
    extensions: ['srt'],
    description: 'Standard text subtitle format with timestamps',
    isTextExtractable: true,
  },
  vtt: {
    id: 'vtt',
    name: 'WebVTT Subtitle (VTT)',
    category: 'subtitle',
    mimeTypes: ['text/vtt'],
    extensions: ['vtt'],
    description: 'W3C standard subtitle format for HTML5 video',
    isTextExtractable: true,
  },

  // Presentations
  pptx: {
    id: 'pptx',
    name: 'PowerPoint Presentation (PPTX)',
    category: 'presentation',
    mimeTypes: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    extensions: ['pptx'],
    description: 'Modern Microsoft PowerPoint presentation',
    isTextExtractable: true,
  },
  ppt: {
    id: 'ppt',
    name: 'PowerPoint 97-2003 (PPT)',
    category: 'presentation',
    mimeTypes: ['application/vnd.ms-powerpoint'],
    extensions: ['ppt'],
    description: 'Legacy Microsoft PowerPoint presentation',
    isTextExtractable: true,
  },
};

/**
 * Mapping of input format -> strictly supported output formats
 */
export const CONVERSION_MATRIX: Record<string, string[]> = {
  // Documents
  pdf: ['txt', 'docx', 'html', 'md', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  docx: ['pdf', 'txt', 'html', 'md', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  doc: ['txt', 'pdf', 'docx', 'html', 'md', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  txt: ['pdf', 'docx', 'html', 'md', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  rtf: ['txt', 'pdf', 'docx', 'html', 'md', 'json', 'csv', 'xlsx', 'zip'],
  odt: ['txt', 'pdf', 'html', 'docx', 'md', 'json', 'csv', 'xlsx', 'zip'],
  html: ['txt', 'md', 'pdf', 'docx', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  htm: ['txt', 'md', 'pdf', 'docx', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  md: ['html', 'txt', 'pdf', 'docx', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  markdown: ['html', 'txt', 'pdf', 'docx', 'json', 'rtf', 'csv', 'xlsx', 'zip'],
  epub: ['txt', 'html', 'md', 'pdf', 'docx', 'json', 'rtf', 'zip'],

  // Spreadsheets
  xlsx: ['csv', 'json', 'html', 'txt', 'tsv', 'pdf', 'docx', 'zip'],
  xls: ['csv', 'json', 'html', 'txt', 'tsv', 'xlsx', 'pdf', 'docx', 'zip'],
  ods: ['csv', 'json', 'html', 'txt', 'xlsx', 'pdf', 'docx', 'zip'],
  csv: ['xlsx', 'json', 'html', 'txt', 'tsv', 'xml', 'pdf', 'docx', 'zip'],
  tsv: ['csv', 'xlsx', 'json', 'html', 'txt', 'pdf', 'docx', 'zip'],

  // Data
  json: ['docx', 'pdf', 'html', 'md', 'txt', 'csv', 'xlsx', 'xml', 'rtf', 'zip'],
  xml: ['json', 'csv', 'txt', 'html', 'pdf', 'docx', 'zip'],

  // Images
  png: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'jpg', 'webp', 'tiff', 'gif', 'bmp', 'zip'],
  jpg: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'webp', 'tiff', 'gif', 'bmp', 'zip'],
  jpeg: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'webp', 'tiff', 'gif', 'bmp', 'zip'],
  webp: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'jpg', 'tiff', 'gif', 'bmp', 'zip'],
  gif: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'jpg', 'webp', 'zip'],
  bmp: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'jpg', 'webp', 'zip'],
  tiff: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'jpg', 'webp', 'zip'],
  tif: ['txt', 'docx', 'json', 'pdf', 'html', 'md', 'png', 'jpg', 'webp', 'zip'],

  // Subtitles
  srt: ['vtt', 'txt', 'json'],
  vtt: ['srt', 'txt', 'json'],

  // Archives
  zip: ['zip', 'txt'],
  '7z': ['zip', 'txt'],
  tar: ['zip', 'tar', 'txt'],
  gz: ['zip', 'txt'],
  tgz: ['zip', 'txt'],

  // Presentations
  pptx: ['pdf', 'txt', 'html', 'docx', 'json', 'zip'],
  ppt: ['txt', 'pdf', 'docx', 'json', 'zip'],
};

/**
 * Normalizes an extension (lowercases, removes leading dot)
 */
export function normalizeExtension(extOrFilename: string): string {
  if (!extOrFilename) return '';
  const clean = extOrFilename.trim().toLowerCase();
  const lastDot = clean.lastIndexOf('.');
  const ext = lastDot !== -1 ? clean.substring(lastDot + 1) : clean;
  if (ext === 'jpeg') return 'jpg';
  if (ext === 'htm') return 'html';
  if (ext === 'markdown') return 'md';
  if (ext === 'tif') return 'tiff';
  if (ext === 'tgz') return 'gz';
  return ext;
}

/**
 * Returns supported target formats for a given input format/extension
 */
export function getSupportedTargets(inputExt: string): FormatDefinition[] {
  const norm = normalizeExtension(inputExt);
  const targetIds = CONVERSION_MATRIX[norm] || [];
  return targetIds
    .map((id) => ALL_FORMATS[id])
    .filter(Boolean);
}

/**
 * MIME type by extension
 */
export function getMimeTypeForExt(ext: string): string {
  const norm = normalizeExtension(ext);
  const def = ALL_FORMATS[norm];
  return def?.mimeTypes[0] || 'application/octet-stream';
}

