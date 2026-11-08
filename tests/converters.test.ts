import { describe, it, expect } from 'vitest';
import { textToPdf, textToDocx, extractTextFromRtf } from '../src/lib/converters/document';
import { convertSpreadsheet } from '../src/lib/converters/spreadsheet';
import { convertData } from '../src/lib/converters/data';
import { convertSubtitle, parseSrt, cuesToVtt } from '../src/lib/converters/subtitle';
import { inspectArchive, extractSingleFile } from '../src/lib/converters/archive';
import { convertImage } from '../src/lib/converters/image';
import AdmZip from 'adm-zip';
import sharp from 'sharp';

describe('Document Converters', () => {
  it('converts plain text to PDF buffer', async () => {
    const text = '# Document Title\n\nThis is a sample document for PDF generation.';
    const pdfBuf = await textToPdf(text);
    expect(pdfBuf).toBeInstanceOf(Buffer);
    expect(pdfBuf.length).toBeGreaterThan(500);
    expect(pdfBuf.toString('ascii', 0, 5)).toBe('%PDF-');
  });

  it('converts PDF to HTML, TXT, and JSON', async () => {
    const text = 'Hello PDF World!\nSecond line of document.';
    const pdfBuf = await textToPdf(text);
    const { convertDocument } = await import('../src/lib/converters/document');
    
    const txtRes = await convertDocument(pdfBuf, 'pdf', 'txt');
    expect(txtRes.mimeType).toBe('text/plain');
    expect(txtRes.extractedText).toContain('Hello PDF World!');

    const htmlRes = await convertDocument(pdfBuf, 'pdf', 'html');
    expect(htmlRes.mimeType).toBe('text/html');
    expect(htmlRes.extractedText).toContain('Hello PDF World!');
    expect(htmlRes.buffer.toString('utf-8')).toContain('Hello PDF World!');

    const jsonRes = await convertDocument(pdfBuf, 'pdf', 'json');
    expect(jsonRes.mimeType).toBe('application/json');
    const parsed = JSON.parse(jsonRes.buffer.toString('utf-8'));
    expect(parsed.sourceFormat).toBe('pdf');
    expect(parsed.text).toContain('Hello PDF World!');
    expect(parsed.paragraphs).toBeInstanceOf(Array);
  });

  it('converts plain text to DOCX buffer', async () => {
    const text = '# Title\n\n- Bullet 1\n- Bullet 2\n\nRegular paragraph content.';
    const docxBuf = await textToDocx(text);
    expect(docxBuf).toBeInstanceOf(Buffer);
    expect(docxBuf.length).toBeGreaterThan(1000);
    // DOCX starts with ZIP magic bytes PK\x03\x04
    expect(docxBuf[0]).toBe(0x50);
    expect(docxBuf[1]).toBe(0x4b);
  });

  it('extracts plain text from RTF content', () => {
    const rtf = '{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Courier;}}\\f0\\fs24 Hello \\b World!\\b0 \\par This is line two.}';
    const text = extractTextFromRtf(rtf);
    expect(text).toContain('Hello World!');
    expect(text).toContain('This is line two.');
  });
});

describe('Spreadsheet & Data Converters', () => {
  it('converts CSV to JSON', async () => {
    const csv = 'Name,Age,Role\nAlice,30,Developer\nBob,25,Designer';
    const res = await convertSpreadsheet(Buffer.from(csv), 'csv', 'json');
    expect(res.mimeType).toBe('application/json');
    const parsed = JSON.parse(res.buffer.toString('utf-8'));
    expect(parsed).toHaveLength(2);
    expect(parsed[0].Name).toBe('Alice');
    expect(parsed[1].Role).toBe('Designer');
  });

  it('converts JSON to CSV', async () => {
    const json = JSON.stringify([
      { product: 'Keyboard', price: 99 },
      { product: 'Mouse', price: 49 },
    ]);
    const res = await convertData(Buffer.from(json), 'json', 'csv');
    expect(res.mimeType).toBe('text/csv');
    const csv = res.buffer.toString('utf-8');
    expect(csv).toContain('Keyboard');
    expect(csv).toContain('99');
  });

  it('converts XML to JSON and vice-versa', async () => {
    const xml = '<root><user><name>John</name><email>john@example.com</email></user></root>';
    const jsonRes = await convertData(Buffer.from(xml), 'xml', 'json');
    const parsed = JSON.parse(jsonRes.buffer.toString('utf-8'));
    expect(parsed.root.user.name).toBe('John');

    const xmlRes = await convertData(jsonRes.buffer, 'json', 'xml');
    expect(xmlRes.buffer.toString('utf-8')).toContain('<name>John</name>');
  });

  it('converts JSON to PDF, DOCX, XLSX, HTML, and RTF', async () => {
    const resumeJson = JSON.stringify({
      text: 'Subhan Haider\nSoftware Engineer\nExperience in web development.',
      paragraphs: ['Subhan Haider', 'Software Engineer', 'Experience in web development.'],
    });
    const buf = Buffer.from(resumeJson, 'utf-8');

    // PDF
    const pdfRes = await convertData(buf, 'json', 'pdf');
    expect(pdfRes.mimeType).toBe('application/pdf');
    expect(pdfRes.buffer.length).toBeGreaterThan(500);

    // DOCX
    const docxRes = await convertData(buf, 'json', 'docx');
    expect(docxRes.mimeType).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(docxRes.buffer.length).toBeGreaterThan(1000);

    // XLSX
    const xlsxRes = await convertData(buf, 'json', 'xlsx');
    expect(xlsxRes.mimeType).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(xlsxRes.buffer.length).toBeGreaterThan(1000);

    // HTML
    const htmlRes = await convertData(buf, 'json', 'html');
    expect(htmlRes.mimeType).toBe('text/html');
    expect(htmlRes.buffer.toString('utf-8')).toContain('Subhan Haider');

    // RTF
    const rtfRes = await convertData(buf, 'json', 'rtf');
    expect(rtfRes.mimeType).toBe('application/rtf');
    expect(rtfRes.buffer.toString('utf-8')).toContain('Subhan Haider');
  });
});

describe('Subtitle Converters', () => {
  const sampleSrt = `1
00:00:01,000 --> 00:00:04,000
Welcome to our file converter.

2
00:00:04,500 --> 00:00:08,000
Easily convert any document or image.`;

  it('parses SRT and converts to WebVTT', async () => {
    const cues = parseSrt(sampleSrt);
    expect(cues).toHaveLength(2);
    expect(cues[0].text).toBe('Welcome to our file converter.');

    const vtt = cuesToVtt(cues);
    expect(vtt).toContain('WEBVTT');
    expect(vtt).toContain('00:00:01.000 --> 00:00:04.000');
  });

  it('converts SRT to plain dialogue text', async () => {
    const res = await convertSubtitle(Buffer.from(sampleSrt), 'srt', 'txt');
    const txt = res.buffer.toString('utf-8');
    expect(txt).toContain('Welcome to our file converter.');
    expect(txt).not.toContain('-->');
  });
});

describe('Archive Converters', () => {
  it('inspects ZIP archive safely', async () => {
    const zip = new AdmZip();
    zip.addFile('hello.txt', Buffer.from('Hello world inside zip'));
    zip.addFile('notes.md', Buffer.from('# Markdown notes'));
    const zipBuffer = zip.toBuffer();

    const inspection = await inspectArchive(zipBuffer, 'zip');
    expect(inspection.success).toBe(true);
    expect(inspection.totalFiles).toBe(2);
    expect(inspection.entries.some((e) => e.name === 'hello.txt')).toBe(true);
  });

  it('extracts single file from ZIP', async () => {
    const zip = new AdmZip();
    zip.addFile('data.csv', Buffer.from('a,b,c\n1,2,3'));
    const zipBuffer = zip.toBuffer();

    const extracted = await extractSingleFile(zipBuffer, 'zip', 'data.csv');
    expect(extracted.filename).toBe('data.csv');
    expect(extracted.buffer.toString('utf-8')).toBe('a,b,c\n1,2,3');
  });
});

describe('Image Converters', () => {
  it('converts and resizes PNG to JPEG via sharp', async () => {
    // Create simple 100x100 solid image
    const initial = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 3,
        background: { r: 50, g: 120, b: 240 },
      },
    })
      .png()
      .toBuffer();

    const converted = await convertImage(initial, 'jpg', {
      imageWidth: 50,
      imageQuality: 80,
    });

    expect(converted.mimeType).toBe('image/jpeg');
    const meta = await sharp(converted.buffer).metadata();
    expect(meta.format).toBe('jpeg');
    expect(meta.width).toBe(50);
  });
});

