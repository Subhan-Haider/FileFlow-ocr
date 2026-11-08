export type FileCategory =
  | 'document'
  | 'image'
  | 'spreadsheet'
  | 'data'
  | 'archive'
  | 'subtitle'
  | 'presentation'
  | 'audio'
  | 'video';

export interface FormatDefinition {
  id: string; // extension e.g. 'pdf', 'docx', 'txt'
  name: string;
  category: FileCategory;
  mimeTypes: string[];
  extensions: string[];
  description: string;
  isTextExtractable?: boolean;
}

export interface ConversionOptions {
  // OCR Options
  ocrLanguage?: string;
  ocrPsm?: number;

  // Image Options
  imageWidth?: number;
  imageHeight?: number;
  imageQuality?: number; // 1-100
  imageRotate?: number; // 0, 90, 180, 270
  imageFlip?: boolean;
  imageFlop?: boolean;
  imageFit?: 'cover' | 'contain' | 'fill' | 'inside';

  // Spreadsheet / CSV / Data Options
  csvDelimiter?: string;
  jsonPretty?: boolean;
  sheetIndex?: number;
  includeHeaders?: boolean;

  // Document & PDF Options
  pdfPageSize?: 'A4' | 'LETTER';
  pdfFontSize?: number;
  preserveFormatting?: boolean;

  // Archive options
  extractPath?: string;
}

export interface ConversionResult {
  success: boolean;
  fileId?: string;
  filename: string;
  targetFormat: string;
  mimeType: string;
  size: number;
  dataBuffer?: Buffer;
  extractedText?: string;
  downloadUrl?: string;
  previewUrl?: string;
  error?: string;
  executionTimeMs?: number;
  engineUsed?: string;
  confidence?: number;
  wordCount?: number;
}

export interface ArchiveEntry {
  path: string;
  name: string;
  size: number;
  compressedSize: number;
  isDirectory: boolean;
  isTextExtractable: boolean;
  date?: string;
}

export interface ArchiveInspectionResult {
  success: boolean;
  archiveType: string;
  totalFiles: number;
  totalSize: number;
  compressedSize: number;
  entries: ArchiveEntry[];
  error?: string;
}

export interface SystemCapabilities {
  libreOffice: boolean;
  pandoc: boolean;
  poppler: boolean;
  ffmpeg: boolean;
  systemTesseract: boolean;
  embeddedTesseract: boolean; // tesseract.js
  sharpImageEngine: boolean;
  supportedInputFormats: string[];
  supportedOutputFormats: string[];
}

export interface SheetInfo {
  name: string;
  rowCount: number;
  columnCount: number;
}

export interface SpreadsheetPreview {
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: (string | number | boolean | null)[][];
  totalRows: number;
}

export const SUPPORTED_OCR_LANGUAGES = [
  { code: 'eng', name: 'English' },
  { code: 'spa', name: 'Spanish (Español)' },
  { code: 'fra', name: 'French (Français)' },
  { code: 'deu', name: 'German (Deutsch)' },
  { code: 'ita', name: 'Italian (Italiano)' },
  { code: 'por', name: 'Portuguese (Português)' },
  { code: 'chi_sim', name: 'Chinese Simplified (简体中文)' },
  { code: 'jpn', name: 'Japanese (日本語)' },
  { code: 'rus', name: 'Russian (Русский)' },
  { code: 'ara', name: 'Arabic (العربية)' },
  { code: 'hin', name: 'Hindi (हिन्दी)' },
  { code: 'kor', name: 'Korean (한국어)' },
];

