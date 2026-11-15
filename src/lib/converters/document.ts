import PDFDocument from 'pdfkit';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { marked } from 'marked';
import TurndownService from 'turndown';
import AdmZip from 'adm-zip';
import pdfParse from 'pdf-parse';
import * as XLSX from 'xlsx';
import { ConversionOptions } from '../types';
import { getSystemCapabilities, safeExec } from './system-tools';
import fs from 'fs';
import path from 'path';
import os from 'os';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
});

/**
 * Extracts plain text from RTF (Rich Text Format) buffer
 */
export function extractTextFromRtf(rtfString: string): string {
  // Strip RTF control words and groups
  let text = rtfString;

  // Replace RTF newlines and paragraph breaks
  text = text.replace(/\\par\b/gi, '\n');
  text = text.replace(/\\line\b/gi, '\n');
  text = text.replace(/\\tab\b/gi, '\t');

  // Handle hex characters \'hh
  text = text.replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => {
    try {
      return String.fromCharCode(parseInt(hex, 16));
    } catch {
      return '';
    }
  });

  // Remove fonts, color tables, stylesheets info groups: {\fonttbl...}, {\colortbl...}, etc.
  text = text.replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/gi, '');

  // Strip remaining RTF control words (e.g. \b, \i, \fs24, etc.)
  text = text.replace(/\\[a-zA-Z]+(-?\d+)? ?/g, '');

  // Remove leftover braces
  text = text.replace(/[{}]/g, '');

  // Clean multiple empty lines
  text = text.replace(/\n\s*\n\s*\n/g, '\n\n');

  return text.trim();
}

/**
 * Extracts readable text and HTML from EPUB buffer
 */
export function extractFromEpub(buffer: Buffer): { text: string; html: string } {
  const zip = new AdmZip(buffer);
  const zipEntries = zip.getEntries();
  const textParts: string[] = [];
  const htmlParts: string[] = [];

  // Sort entries to keep reasonable chapter order (e.g. chapter1.xhtml, ...)
  const xhtmlEntries = zipEntries
    .filter((entry) => !entry.isDirectory && /\.(xhtml|html|htm)$/i.test(entry.entryName))
    .sort((a, b) => a.entryName.localeCompare(b.entryName));

  for (const entry of xhtmlEntries) {
    const content = entry.getData().toString('utf-8');
    htmlParts.push(content);
    // Strip HTML tags for plain text
    const plain = content
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();

    if (plain) {
      textParts.push(plain);
    }
  }

  const combinedText = textParts.join('\n\n');
  const combinedHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${htmlParts.join(
    '<hr/>'
  )}</body></html>`;

  return { text: combinedText, html: combinedHtml };
}

/**
 * Extracts readable text from PPTX slides
 */
export function extractFromPptx(buffer: Buffer): string {
  const zip = new AdmZip(buffer);
  const zipEntries = zip.getEntries();
  const slideEntries = zipEntries
    .filter((entry) => !entry.isDirectory && entry.entryName.startsWith('ppt/slides/slide') && entry.entryName.endsWith('.xml'))
    .sort((a, b) => {
      const numA = parseInt(a.entryName.replace(/\D/g, '') || '0', 10);
      const numB = parseInt(b.entryName.replace(/\D/g, '') || '0', 10);
      return numA - numB;
    });

  const slideTexts: string[] = [];

  slideEntries.forEach((entry, idx) => {
    const xml = entry.getData().toString('utf-8');
    // PowerPoint text elements are inside <a:t>...</a:t>
    const matches = xml.match(/<a:t[^>]*>(.*?)<\/a:t>/g);
    if (matches && matches.length > 0) {
      const text = matches
        .map((m) => m.replace(/<[^>]+>/g, '').trim())
        .filter(Boolean)
        .join(' ');
      if (text) {
        slideTexts.push(`--- Slide ${idx + 1} ---\n${text}`);
      }
    }
  });

  return slideTexts.join('\n\n') || 'No readable text found in presentation.';
}

/**
 * Extracts embedded JPEG images from PDF byte streams (common in scanned PDFs like CamScanner)
 */
export function extractImagesFromPdf(pdfBuffer: Buffer): Buffer[] {
  const images: Buffer[] = [];
  let pos = 0;
  while (pos < pdfBuffer.length) {
    const streamIdx = pdfBuffer.indexOf('stream', pos);
    if (streamIdx === -1) break;

    const prevChar = streamIdx > 0 ? pdfBuffer[streamIdx - 1] : 0x0A;
    if (prevChar !== 0x0A && prevChar !== 0x0D && prevChar !== 0x20) {
      pos = streamIdx + 6;
      continue;
    }

    let dataStart = streamIdx + 6;
    if (pdfBuffer[dataStart] === 0x0D && pdfBuffer[dataStart + 1] === 0x0A) {
      dataStart += 2;
    } else if (pdfBuffer[dataStart] === 0x0A || pdfBuffer[dataStart] === 0x0D) {
      dataStart += 1;
    }

    const endstreamIdx = pdfBuffer.indexOf('endstream', dataStart);
    if (endstreamIdx !== -1) {
      let dataEnd = endstreamIdx;
      if (pdfBuffer[dataEnd - 2] === 0x0D && pdfBuffer[dataEnd - 1] === 0x0A) {
        dataEnd -= 2;
      } else if (pdfBuffer[dataEnd - 1] === 0x0A || pdfBuffer[dataEnd - 1] === 0x0D) {
        dataEnd -= 1;
      }

      const streamData = pdfBuffer.subarray(dataStart, dataEnd);
      if (streamData.length > 1024 && streamData[0] === 0xFF && streamData[1] === 0xD8 && streamData[2] === 0xFF) {
        images.push(streamData);
      }
      pos = endstreamIdx + 9;
    } else {
      pos = streamIdx + 6;
    }
  }
  return images;
}

/**
 * Converts text or markdown to a formatted PDF buffer using PDFKit
 */
export async function textToPdf(
  text: string,
  options: ConversionOptions = {}
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: options.pdfPageSize === 'LETTER' ? 'letter' : 'A4',
      margin: 48,
      info: {
        Title: 'Converted Document',
        Creator: 'FileFlow File Converter',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fontSize = options.pdfFontSize || 11;
    const lines = text.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Markdown-like heading detection
      if (line.startsWith('# ')) {
        doc.moveDown(0.5);
        doc.fontSize(fontSize + 8).font('Helvetica-Bold').text(line.replace(/^#\s*/, ''));
        doc.moveDown(0.3);
      } else if (line.startsWith('## ')) {
        doc.moveDown(0.4);
        doc.fontSize(fontSize + 4).font('Helvetica-Bold').text(line.replace(/^##\s*/, ''));
        doc.moveDown(0.2);
      } else if (line.startsWith('### ')) {
        doc.moveDown(0.3);
        doc.fontSize(fontSize + 2).font('Helvetica-Bold').text(line.replace(/^###\s*/, ''));
        doc.moveDown(0.2);
      } else if (line.startsWith('--- Slide') || line.startsWith('--- Page')) {
        doc.moveDown(0.5);
        doc.fontSize(fontSize).font('Helvetica-Bold').text(line);
        doc.moveDown(0.2);
      } else {
        doc.fontSize(fontSize).font('Helvetica').text(line, {
          align: 'left',
          lineGap: 3,
        });
      }
    }

    doc.end();
  });
}

/**
 * Converts plain text or HTML to DOCX using the `docx` library
 */
export async function textToDocx(text: string, title: string = 'Converted Document'): Promise<Buffer> {
  const lines = text.split('\n');
  const paragraphs: Paragraph[] = [];

  // Add Title
  paragraphs.push(
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 300 },
    })
  );

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: '' }));
      continue;
    }

    if (trimmed.startsWith('# ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^#\s*/, ''),
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        })
      );
    } else if (trimmed.startsWith('## ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^##\s*/, ''),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 100 },
        })
      );
    } else if (trimmed.startsWith('### ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^###\s*/, ''),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 140, after: 80 },
        })
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^[-*]\s*/, ''),
          bullet: { level: 0 },
        })
      );
    } else {
      paragraphs.push(
        new Paragraph({
          children: [new TextRun({ text: line })],
          spacing: { after: 100 },
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}

/**
 * Headless LibreOffice conversion when available
 */
async function convertViaLibreOffice(
  inputBuffer: Buffer,
  inputExt: string,
  outputExt: string
): Promise<Buffer | null> {
  const caps = await getSystemCapabilities();
  if (!caps.libreOffice) return null;

  const tempDir = path.join(os.tmpdir(), `soffice_${Date.now()}_${Math.random().toString(36).substring(7)}`);
  fs.mkdirSync(tempDir, { recursive: true });

  const inputPath = path.join(tempDir, `input.${inputExt}`);
  fs.writeFileSync(inputPath, inputBuffer);

  try {
    const binary = process.platform === 'win32' ? 'soffice.exe' : 'soffice';
    await safeExec(binary, [
      '--headless',
      '--convert-to',
      outputExt,
      '--outdir',
      tempDir,
      inputPath,
    ], { timeoutMs: 30000 });

    const expectedOutput = path.join(tempDir, `input.${outputExt}`);
    if (fs.existsSync(expectedOutput)) {
      const outputBuffer = fs.readFileSync(expectedOutput);
      return outputBuffer;
    }
  } catch (err) {
    console.warn('LibreOffice headless conversion failed:', err);
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }

  return null;
}

/**
 * Main document conversion dispatcher
 */
export async function convertDocument(
  inputBuffer: Buffer,
  fromExt: string,
  toExt: string,
  options: ConversionOptions = {}
): Promise<{ buffer: Buffer; mimeType: string; extractedText?: string }> {
  const from = fromExt.toLowerCase();
  const to = toExt.toLowerCase();

  // Try LibreOffice headless for office-to-pdf or office-to-office if available
  if (['docx', 'doc', 'odt', 'pptx', 'ppt', 'rtf'].includes(from) && to === 'pdf') {
    const loResult = await convertViaLibreOffice(inputBuffer, from, to);
    if (loResult) {
      return { buffer: loResult, mimeType: 'application/pdf' };
    }
  }

  // 1. Extract text and HTML representations from source format
  let rawText = '';
  let rawHtml = '';

  if (from === 'pdf') {
    // Ensure we pass a standalone Uint8Array with its own ArrayBuffer slice,
    // preventing PDFJS from reading the shared Node Buffer pool from byte 0 (which causes 'bad XRef entry' / 'Command token too long').
    const cleanUint8 = new Uint8Array(
      inputBuffer.buffer.slice(inputBuffer.byteOffset, inputBuffer.byteOffset + inputBuffer.length)
    );
    try {
      const data = await pdfParse(cleanUint8 as unknown as Buffer);
      rawText = (data.text || '').trim();
    } catch (err: any) {
      console.warn('PDF-parse primary extraction failed, trying fallback:', err?.message);
      // Fallback: extract ASCII strings from PDF stream
      const textMatches = inputBuffer.toString('binary').match(/\(([^()]+)\)\s*T[jJ]/g);
      if (textMatches && textMatches.length > 0) {
        rawText = textMatches.map((m) => m.replace(/^[(\s]+|[)\sTjJ]+$/g, '')).join(' ');
      }
    }

    // If PDF contains no digital text layer (e.g. scanned document from CamScanner / phone cameras / scanner)
    if (!rawText || rawText.trim().length === 0) {
      try {
        const extractedImages = extractImagesFromPdf(inputBuffer);
        if (extractedImages.length > 0) {
          const { performOcr } = await import('./ocr');
          const pageTexts: string[] = [];
          for (let i = 0; i < extractedImages.length; i++) {
            try {
              const ocrRes = await performOcr(extractedImages[i], options);
              if (ocrRes.text && ocrRes.text.trim()) {
                pageTexts.push(
                  extractedImages.length > 1
                    ? `--- Page ${i + 1} ---\n${ocrRes.text.trim()}`
                    : ocrRes.text.trim()
                );
              }
            } catch (ocrErr) {
              console.warn(`OCR failed on extracted PDF image ${i + 1}:`, ocrErr);
            }
          }
          if (pageTexts.length > 0) {
            rawText = pageTexts.join('\n\n');
          }
        }
      } catch (ocrExtractionErr) {
        console.warn('Failed to extract images or run OCR on scanned PDF:', ocrExtractionErr);
      }
    }

    if (!rawText || rawText.trim().length === 0) {
      rawText = '[No readable text found in document. If this is a scanned document, please ensure the image is clear or try uploading the image directly for OCR.]';
    }

    rawHtml = `<pre>${rawText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`;
  } else if (from === 'docx') {
    const textRes = await mammoth.extractRawText({ buffer: inputBuffer });
    const htmlRes = await mammoth.convertToHtml({ buffer: inputBuffer });
    rawText = textRes.value || '';
    rawHtml = htmlRes.value || '';
  } else if (from === 'doc') {
    // DOC legacy binary format
    const loResult = await convertViaLibreOffice(inputBuffer, from, 'txt');
    if (loResult) {
      rawText = loResult.toString('utf-8');
    } else {
      // Clean string extraction fallback
      rawText = inputBuffer
        .toString('binary')
        .replace(/[^\x20-\x7E\r\n\t]/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    rawHtml = `<pre>${rawText}</pre>`;
  } else if (from === 'rtf') {
    rawText = extractTextFromRtf(inputBuffer.toString('utf-8'));
    rawHtml = `<pre>${rawText}</pre>`;
  } else if (from === 'html' || from === 'htm') {
    rawHtml = inputBuffer.toString('utf-8');
    rawText = turndown.turndown(rawHtml);
  } else if (from === 'md' || from === 'markdown') {
    rawText = inputBuffer.toString('utf-8');
    rawHtml = await marked(rawText);
  } else if (from === 'txt') {
    rawText = inputBuffer.toString('utf-8');
    rawHtml = `<pre>${rawText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`;
  } else if (from === 'epub') {
    const epub = extractFromEpub(inputBuffer);
    rawText = epub.text;
    rawHtml = epub.html;
  } else if (from === 'pptx') {
    rawText = extractFromPptx(inputBuffer);
    rawHtml = `<pre>${rawText}</pre>`;
  } else {
    rawText = inputBuffer.toString('utf-8');
    rawHtml = `<pre>${rawText}</pre>`;
  }

  // 2. Render to target format
  if (to === 'txt') {
    const buf = Buffer.from(rawText, 'utf-8');
    return { buffer: buf, mimeType: 'text/plain', extractedText: rawText };
  }

  if (to === 'html') {
    const fullHtml = rawHtml.includes('<html')
      ? rawHtml
      : `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Converted Document</title><style>body{font-family:system-ui,-apple-system,sans-serif;line-height:1.6;max-width:800px;margin:2rem auto;padding:0 1rem;color:#1e293b;}table{border-collapse:collapse;width:100%;margin:1rem 0;}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left;}th{background:#f1f5f9;}</style></head><body>${rawHtml}</body></html>`;
    return { buffer: Buffer.from(fullHtml, 'utf-8'), mimeType: 'text/html', extractedText: rawText };
  }

  if (to === 'md') {
    const md = turndown.turndown(rawHtml) || rawText;
    return { buffer: Buffer.from(md, 'utf-8'), mimeType: 'text/markdown', extractedText: md };
  }

  if (to === 'pdf') {
    const pdfBuf = await textToPdf(rawText, options);
    return { buffer: pdfBuf, mimeType: 'application/pdf', extractedText: rawText };
  }

  if (to === 'docx') {
    const docxBuf = await textToDocx(rawText);
    return {
      buffer: docxBuf,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      extractedText: rawText,
    };
  }

  if (to === 'json') {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const words = rawText.split(/\s+/).filter(Boolean);
    const jsonPayload = {
      sourceFormat: from,
      convertedAt: new Date().toISOString(),
      characterCount: rawText.length,
      wordCount: words.length,
      lineCount: lines.length,
      paragraphs: lines,
      text: rawText,
    };
    const jsonStr = JSON.stringify(jsonPayload, null, 2);
    return {
      buffer: Buffer.from(jsonStr, 'utf-8'),
      mimeType: 'application/json',
      extractedText: jsonStr,
    };
  }

  if (to === 'rtf') {
    const escaped = rawText
      .replace(/\\/g, '\\\\')
      .replace(/{/g, '\\{')
      .replace(/}/g, '\\}')
      .replace(/\n/g, '\\par\n');
    const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}\\fs22 ${escaped}}`;
    return {
      buffer: Buffer.from(rtf, 'utf-8'),
      mimeType: 'application/rtf',
      extractedText: rawText,
    };
  }

  if (to === 'csv') {
    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const csvContent = lines.map((l) => `"${l.replace(/"/g, '""')}"`).join('\n');
    return {
      buffer: Buffer.from(csvContent, 'utf-8'),
      mimeType: 'text/csv',
      extractedText: csvContent,
    };
  }

  if (to === 'xlsx') {
    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rows = lines.map((line, idx) => ({ 'Line #': idx + 1, Content: line }));
    const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ 'Line #': 1, Content: '' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Document');
    const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer: xlsxBuf,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      extractedText: rawText,
    };
  }

  throw new Error(`Unsupported document conversion from .${from} to .${to}`);
}

