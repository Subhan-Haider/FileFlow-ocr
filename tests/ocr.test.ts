import { describe, it, expect } from 'vitest';
import { performOcr, exportOcrResult } from '../src/lib/converters/ocr';
import sharp from 'sharp';

describe('OpenSource Neural AI OCR (5MB Model)', () => {
  it('recognizes text from rendered image using local neural model', async () => {
    // Generate an image with clear text
    const svg = `
      <svg width="400" height="120" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="white"/>
        <text x="30" y="70" font-family="Arial" font-size="32" font-weight="bold" fill="black">FILEFLOW AI OCR</text>
      </svg>
    `;
    const imageBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

    const result = await performOcr(imageBuffer, { ocrLanguage: 'eng' });
    expect(result).toBeDefined();
    expect(result.text).toContain('FILEFLOW');
    expect(result.confidence).toBeGreaterThan(50);
    expect(result.wordCount).toBeGreaterThanOrEqual(1);

    // Test export to DOCX
    const docxResult = await exportOcrResult(result, 'docx', 'sample.png');
    expect(docxResult.buffer.length).toBeGreaterThan(1000);
    expect(docxResult.mimeType).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    // Test export to TXT
    const txtResult = await exportOcrResult(result, 'txt', 'sample.png');
    expect(txtResult.buffer.toString('utf-8')).toContain('FILEFLOW');
  }, 30000);

  it('automatically falls back to neural OCR for scanned PDFs without a digital text layer', async () => {
    const { convertDocument } = await import('../src/lib/converters/document');
    const PDFDocument = (await import('pdfkit')).default;

    // Create an image containing text
    const svg = `
      <svg width="450" height="100" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="white"/>
        <text x="20" y="60" font-family="Arial" font-size="30" font-weight="bold" fill="black">SCANNED CAMSCANNER DOC</text>
      </svg>
    `;
    const jpegBuffer = await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();

    // Create a scanned-style PDF with embedded image and NO digital text layer
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c));
    doc.image(jpegBuffer, 10, 10);
    doc.end();
    await new Promise((resolve) => doc.on('end', resolve));
    const scannedPdfBuffer = Buffer.concat(chunks);

    const converted = await convertDocument(scannedPdfBuffer, 'pdf', 'txt', { ocrLanguage: 'eng' });
    expect(converted).toBeDefined();
    const text = converted.buffer.toString('utf-8');
    expect(text.length).toBeGreaterThan(0);
    expect(text).toMatch(/SCANNED|CAMSCANNER|DOC/i);
  }, 35000);
});

