import { normalizeExtension, getMimeTypeForExt } from '../format-matrix';
import { ConversionOptions, ConversionResult } from '../types';
import { convertDocument } from './document';
import { convertImage } from './image';
import { performOcr, exportOcrResult } from './ocr';
import { convertSpreadsheet } from './spreadsheet';
import { convertData } from './data';
import { repackArchiveToZip, extractAllTextFromArchive } from './archive';
import { convertSubtitle } from './subtitle';
import { storeConvertedFile } from '../security/cleanup-service';
import { sanitizeFilename } from '../security/path-sanitizer';

const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'tif', 'gif'];
const SPREADSHEET_EXTS = ['xlsx', 'xls', 'ods', 'csv', 'tsv'];
const DATA_EXTS = ['json', 'xml'];
const ARCHIVE_EXTS = ['zip', '7z', 'tar', 'gz', 'tgz'];
const SUBTITLE_EXTS = ['srt', 'vtt'];
const DOC_EXTS = ['pdf', 'docx', 'doc', 'txt', 'rtf', 'odt', 'html', 'htm', 'md', 'markdown', 'epub', 'pptx', 'ppt'];

export async function processConversion(
  fileBuffer: Buffer,
  originalFilename: string,
  targetFormat: string,
  options: ConversionOptions = {}
): Promise<ConversionResult> {
  const startTime = Date.now();
  const fromExt = normalizeExtension(originalFilename);
  const toExt = normalizeExtension(targetFormat);

  const cleanOriginalName = sanitizeFilename(originalFilename);
  const baseName = cleanOriginalName.replace(/\.[^.]+$/, '');
  const outputFilename = `${baseName}.${toExt}`;

  let outBuffer: Buffer;
  let outMime: string;
  let extractedText: string | undefined;
  let engineUsed = 'native-node';
  let ocrMetadata: { confidence?: number; wordCount?: number } = {};

  try {
    // 0. Universal ZIP packaging: Any file can be packaged into a .zip archive
    if (toExt === 'zip' && !ARCHIVE_EXTS.includes(fromExt)) {
      engineUsed = 'zip-packager';
      const AdmZip = (await import('adm-zip')).default;
      const zip = new AdmZip();
      zip.addFile(cleanOriginalName, fileBuffer);
      outBuffer = zip.toBuffer();
      outMime = 'application/zip';
    }
    // 1. Neural AI OCR Conversion (Image -> TXT/DOCX/JSON/HTML/MD)
    else if (
      IMAGE_EXTS.includes(fromExt) &&
      ['txt', 'docx', 'json', 'html', 'md'].includes(toExt)
    ) {
      engineUsed = 'opensource-neural-ai-ocr-5mb';
      const ocrResult = await performOcr(fileBuffer, options);
      const exported = await exportOcrResult(ocrResult, toExt as any, cleanOriginalName);
      outBuffer = exported.buffer;
      outMime = exported.mimeType;
      extractedText = ocrResult.text;
      ocrMetadata = { confidence: ocrResult.confidence, wordCount: ocrResult.wordCount };
    }
    // 2. Image to Image or Image to PDF
    else if (IMAGE_EXTS.includes(fromExt)) {
      engineUsed = 'sharp';
      const res = await convertImage(fileBuffer, toExt, options);
      outBuffer = res.buffer;
      outMime = res.mimeType;
    }
    // 3. Subtitles (SRT <-> VTT <-> TXT <-> JSON)
    else if (SUBTITLE_EXTS.includes(fromExt)) {
      engineUsed = 'subtitle-engine';
      const res = await convertSubtitle(fileBuffer, fromExt, toExt);
      outBuffer = res.buffer;
      outMime = res.mimeType;
      extractedText = res.extractedText;
    }
    // 4. Spreadsheets (XLSX, XLS, ODS, CSV, TSV)
    else if (SPREADSHEET_EXTS.includes(fromExt)) {
      engineUsed = 'sheetjs';
      const res = await convertSpreadsheet(fileBuffer, fromExt, toExt, options);
      outBuffer = res.buffer;
      outMime = res.mimeType;
      extractedText = res.extractedText;
    }
    // 5. Data (JSON, XML)
    else if (DATA_EXTS.includes(fromExt)) {
      engineUsed = 'fast-xml-papaparse';
      const res = await convertData(fileBuffer, fromExt, toExt, options);
      outBuffer = res.buffer;
      outMime = res.mimeType;
      extractedText = res.extractedText;
    }
    // 6. Archives (ZIP, TAR, GZ)
    else if (ARCHIVE_EXTS.includes(fromExt)) {
      engineUsed = 'archive-engine';
      if (toExt === 'txt') {
        const text = await extractAllTextFromArchive(fileBuffer, fromExt);
        outBuffer = Buffer.from(text, 'utf-8');
        outMime = 'text/plain';
        extractedText = text;
      } else {
        outBuffer = await repackArchiveToZip(fileBuffer, fromExt);
        outMime = 'application/zip';
      }
    }
    // 7. Documents (PDF, DOCX, DOC, TXT, HTML, MD, RTF, ODT, EPUB, PPTX)
    else if (DOC_EXTS.includes(fromExt)) {
      engineUsed = 'document-engine';
      const res = await convertDocument(fileBuffer, fromExt, toExt, options);
      outBuffer = res.buffer;
      outMime = res.mimeType;
      extractedText = res.extractedText;
    } else {
      throw new Error(`Unsupported source file type: .${fromExt}`);
    }

    // Persist to safe conversions store
    const { fileId } = await storeConvertedFile(
      outBuffer,
      outputFilename,
      outMime,
      cleanOriginalName
    );

    return {
      success: true,
      fileId,
      filename: outputFilename,
      targetFormat: toExt,
      mimeType: outMime,
      size: outBuffer.length,
      downloadUrl: `/api/download/${fileId}`,
      extractedText,
      executionTimeMs: Date.now() - startTime,
      engineUsed,
      confidence: ocrMetadata.confidence,
      wordCount: ocrMetadata.wordCount,
    };
  } catch (error: any) {
    console.error(`Conversion failed [${fromExt} -> ${toExt}]:`, error);
    return {
      success: false,
      filename: outputFilename,
      targetFormat: toExt,
      mimeType: getMimeTypeForExt(toExt),
      size: 0,
      error: error.message || 'An unexpected error occurred during conversion',
      executionTimeMs: Date.now() - startTime,
    };
  }
}

