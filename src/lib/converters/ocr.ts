import { createWorker } from 'tesseract.js';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { textToDocx, textToPdf } from './document';
import { ConversionOptions, SUPPORTED_OCR_LANGUAGES } from '../types';

export { SUPPORTED_OCR_LANGUAGES };

export interface OcrResult {
  text: string;
  confidence: number;
  language: string;
  wordCount: number;
  characterCount: number;
  engine: string;
  modelSize: string;
}

/**
 * Preprocesses image for improved neural OCR accuracy:
 * - Normalizes EXIF orientation
 * - Upscales low-DPI / mobile phone scans (optimal for Tesseract 30-40px character height)
 * - Converts to grayscale with dynamic range contrast normalization
 * - Applies gamma correction to eliminate grey paper shadows & background artifacts
 * - Applies unsharp masking for crisp character contours
 */
export async function preprocessImageForOcr(buffer: Buffer, rotate: number = 0): Promise<Buffer> {
  let pipeline = sharp(buffer);

  if (rotate !== 0) {
    pipeline = pipeline.rotate(rotate);
  } else {
    pipeline = pipeline.rotate(); // Auto-rotate by EXIF orientation
  }

  try {
    const metadata = await pipeline.metadata();
    const width = metadata.width || 0;
    const height = metadata.height || 0;
    const longestEdge = Math.max(width, height);

    // If image is lower resolution (e.g. mobile photo < 1800px), upscale with Lanczos3
    if (longestEdge > 0 && longestEdge < 1800) {
      const scale = Math.min(2.5, 2000 / longestEdge);
      pipeline = pipeline.resize({
        width: Math.round(width * scale),
        kernel: sharp.kernel.lanczos3,
      });
    }
  } catch (err) {
    console.warn('Could not read image metadata for OCR scaling:', err);
  }

  return await pipeline
    .grayscale()
    .normalize()
    .gamma(1.15)
    .sharpen({ sigma: 1.1, m1: 1.6, m2: 0.7 })
    .png()
    .toBuffer();
}

/**
 * Normalizes and cleans OCR text output
 */
export function cleanOcrText(rawText: string): string {
  if (!rawText) return '';

  return rawText
    // Unicode ligatures to standard characters
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    .replace(/\u00ad/g, '') // Soft hyphen
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Zero-width spaces
    // Remove isolated single-symbol noise lines (e.g. ~ or ^ or | on empty lines)
    .replace(/^[~^|`'"-_=+*#]{1,3}$/gm, '')
    // Normalize excessive blank lines (max 2 consecutive newlines)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Locates the local 5-10MB open-source trained neural model
 */
function getLocalModelDir(): string {
  const publicModels = path.join(process.cwd(), 'public', 'models');
  if (fs.existsSync(publicModels)) return publicModels;
  return process.cwd();
}

// Managed Worker Pool for warm reuse with auto-eviction after 60s idle
type WorkerInstance = Awaited<ReturnType<typeof createWorker>>;
const workerPool = new Map<string, { worker: WorkerInstance; timer: NodeJS.Timeout }>();
const WORKER_IDLE_TIMEOUT_MS = 60000;

async function getOrCreateWorker(lang: string): Promise<WorkerInstance> {
  const existing = workerPool.get(lang);
  if (existing) {
    clearTimeout(existing.timer);
    existing.timer = setTimeout(() => {
      existing.worker.terminate().catch(() => {});
      workerPool.delete(lang);
    }, WORKER_IDLE_TIMEOUT_MS);
    return existing.worker;
  }

  const modelDir = getLocalModelDir();
  const cacheDir = path.join(process.cwd(), '.cache', 'tesseract');

  const worker = await createWorker(lang, 1, {
    langPath: modelDir,
    cachePath: cacheDir,
  });

  await worker.setParameters({
    preserve_interword_spaces: '1',
  });

  const entry = {
    worker,
    timer: setTimeout(() => {
      worker.terminate().catch(() => {});
      workerPool.delete(lang);
    }, WORKER_IDLE_TIMEOUT_MS),
  };

  workerPool.set(lang, entry);
  return worker;
}

/**
 * Runs OCR on an image buffer using embedded 5MB Open-Source Neural AI model
 */
export async function performOcr(
  imageBuffer: Buffer,
  options: ConversionOptions = {},
  onProgress?: (progress: number, status: string) => void
): Promise<OcrResult> {
  const lang = options.ocrLanguage || 'eng';
  const rotate = options.imageRotate || 0;

  if (onProgress) onProgress(15, 'Preprocessing image with neural filters...');
  const processed = await preprocessImageForOcr(imageBuffer, rotate);

  if (onProgress) onProgress(35, `Initializing Neural AI Engine (${lang})...`);
  const worker = await getOrCreateWorker(lang);

  if (onProgress) onProgress(60, 'Neural LSTM recognizing characters & layout...');
  const result = await worker.recognize(processed);

  const raw = result.data.text ? result.data.text.trim() : '';
  const text = cleanOcrText(raw);
  const confidence = Math.round(result.data.confidence || 0);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  if (onProgress) onProgress(100, 'AI OCR extraction complete');

  return {
    text,
    confidence,
    language: lang,
    wordCount: words,
    characterCount: text.length,
    engine: 'Open-Source Neural LSTM AI Engine',
    modelSize: '5.2 MB',
  };
}

/**
 * Converts OCR extracted text into destination format (TXT, DOCX, PDF, JSON, HTML, or Markdown)
 */
export async function exportOcrResult(
  ocrResult: OcrResult,
  targetFormat: 'txt' | 'docx' | 'pdf' | 'json' | 'html' | 'md',
  originalFilename: string = 'document'
): Promise<{ buffer: Buffer; mimeType: string }> {
  const title = `Extracted Text from ${originalFilename}`;

  switch (targetFormat) {
    case 'txt':
      return {
        buffer: Buffer.from(ocrResult.text, 'utf-8'),
        mimeType: 'text/plain',
      };

    case 'docx': {
      const docxBuffer = await textToDocx(
        `# ${title}\nAI OCR Confidence: ${ocrResult.confidence}% • Words: ${ocrResult.wordCount} • Engine: ${ocrResult.engine} (${ocrResult.modelSize})\n\n${ocrResult.text}`,
        title
      );
      return {
        buffer: docxBuffer,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
    }

    case 'pdf': {
      const pdfBuffer = await textToPdf(
        `# ${title}\n(Open-Source AI OCR Confidence: ${ocrResult.confidence}%, Language: ${ocrResult.language})\n\n${ocrResult.text}`
      );
      return {
        buffer: pdfBuffer,
        mimeType: 'application/pdf',
      };
    }

    case 'json': {
      const lines = ocrResult.text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const jsonPayload = {
        sourceFile: originalFilename,
        engine: ocrResult.engine,
        modelSize: ocrResult.modelSize,
        confidence: ocrResult.confidence,
        language: ocrResult.language,
        wordCount: ocrResult.wordCount,
        characterCount: ocrResult.characterCount,
        extractedAt: new Date().toISOString(),
        paragraphs: lines,
        text: ocrResult.text,
      };
      const jsonStr = JSON.stringify(jsonPayload, null, 2);
      return {
        buffer: Buffer.from(jsonStr, 'utf-8'),
        mimeType: 'application/json',
      };
    }

    case 'html': {
      const escapedText = ocrResult.text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 800px; margin: 2rem auto; padding: 1rem; color: #172B25; background: #F7F9F8; }
    .badge { display: inline-block; background: #EFF8F2; color: #16865B; padding: 4px 10px; border-radius: 6px; font-size: 13px; font-weight: 600; margin-bottom: 1rem; border: 1px solid #E4EBE6; }
    pre { background: #FFFFFF; padding: 1.5rem; border-radius: 12px; border: 1px solid #E4EBE6; white-space: pre-wrap; font-family: inherit; line-height: 1.6; }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <div class="badge">Open-Source AI OCR (5MB Neural Model) • ${ocrResult.confidence}% Confidence • ${ocrResult.wordCount} Words</div>
  <pre>${escapedText}</pre>
</body>
</html>`;
      return {
        buffer: Buffer.from(html, 'utf-8'),
        mimeType: 'text/html',
      };
    }

    case 'md': {
      const md = `# ${title}

> **Open-Source AI OCR (${ocrResult.modelSize})**
> **Confidence:** ${ocrResult.confidence}% | **Language:** ${ocrResult.language} | **Words:** ${ocrResult.wordCount}

${ocrResult.text}`;
      return {
        buffer: Buffer.from(md, 'utf-8'),
        mimeType: 'text/markdown',
      };
    }

    default:
      return {
        buffer: Buffer.from(ocrResult.text, 'utf-8'),
        mimeType: 'text/plain',
      };
  }
}
