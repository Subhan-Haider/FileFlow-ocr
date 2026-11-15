import { NextRequest, NextResponse } from 'next/server';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { extractTextFromRtf } from '@/lib/converters/document';

export const dynamic = 'force-dynamic';

const MAX_FILES = 20;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;

function htmlToText(html: string) {
  return html
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, '\n')
    .replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function readText(file: File, buffer: Buffer, suppliedText: string) {
  if (suppliedText.trim()) return suppliedText.trim();

  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  if (extension === 'pdf') {
    const result = await pdfParse(buffer);
    let text = result.text.trim();
    if (!text) {
      const { extractImagesFromPdf } = await import('@/lib/converters/document');
      const { performOcr } = await import('@/lib/converters/ocr');
      const images = extractImagesFromPdf(buffer);
      for (const img of images) {
        try {
          const ocrRes = await performOcr(img);
          if (ocrRes.text.trim()) {
            text += (text ? '\n\n' : '') + ocrRes.text.trim();
          }
        } catch {}
      }
    }
    return text;
  }
  if (extension === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }
  if (extension === 'rtf') {
    return extractTextFromRtf(buffer.toString('utf8')).trim();
  }
  if (['xls', 'xlsx', 'ods'].includes(extension)) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    return workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      return `${sheetName}\n${XLSX.utils.sheet_to_csv(sheet)}`;
    }).join('\n\n').trim();
  }
  if (['html', 'htm', 'xml'].includes(extension)) {
    return htmlToText(buffer.toString('utf8'));
  }
  if (['txt', 'md', 'csv', 'tsv', 'json'].includes(extension)) {
    return buffer.toString('utf8').replace(/^\uFEFF/, '').trim();
  }
  throw new Error(`“${file.name}” cannot be combined as text. Convert it to a text or document format first.`);
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files').filter((entry): entry is File => entry instanceof File);
    const suppliedTexts = formData.getAll('extractedTexts');

    if (files.length < 2) {
      return NextResponse.json({ error: 'Choose at least two completed files to combine.' }, { status: 400 });
    }
    if (files.length > MAX_FILES) {
      return NextResponse.json({ error: `Combine up to ${MAX_FILES} files at a time.` }, { status: 400 });
    }
    const totalBytes = files.reduce((total, file) => total + file.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: 'The combined files must be smaller than 100 MB.' }, { status: 413 });
    }

    const sections: { name: string; text: string }[] = [];
    for (const [index, file] of files.entries()) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const extracted = suppliedTexts[index];
      const text = await readText(file, buffer, typeof extracted === 'string' ? extracted : '');
      if (!text.trim()) {
        throw new Error(`No readable text could be extracted from “${file.name}”.`);
      }
      sections.push({ name: file.name, text });
    }

    const paragraphs = [
      new Paragraph({ text: 'Combined files', heading: HeadingLevel.TITLE }),
      new Paragraph({
        children: [new TextRun({ text: `${sections.length} files combined`, color: '718078', size: 20 })],
        spacing: { after: 360 },
      }),
      ...sections.flatMap((section) => [
        new Paragraph({ text: section.name, heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }),
        ...section.text.split(/\r?\n/).map((line) => new Paragraph({ text: line })),
        new Paragraph({ text: '', spacing: { after: 240 } }),
      ]),
    ];
    const document = new Document({
      sections: [{
        properties: { page: { margin: { top: 900, right: 900, bottom: 900, left: 900 } } },
        children: paragraphs,
      }],
    });
    const combinedDocx = await Packer.toBuffer(document);
    return new NextResponse(new Uint8Array(combinedDocx), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': 'attachment; filename="fileflow-combined.docx"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not combine these files.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
