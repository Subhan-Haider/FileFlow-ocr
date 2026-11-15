import { NextRequest, NextResponse } from 'next/server';
import { validateUploadedFile } from '@/lib/security/file-validator';
import { normalizeExtension } from '@/lib/format-matrix';
import { getSpreadsheetPreview } from '@/lib/converters/spreadsheet';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { extractTextFromRtf } from '@/lib/converters/document';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateUploadedFile(file.name, buffer);

    if (!validation.isValid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    const ext = normalizeExtension(file.name);

    // Spreadsheets: return table data
    if (['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(ext)) {
      const preview = getSpreadsheetPreview(buffer, ext);
      return NextResponse.json({
        success: true,
        type: 'spreadsheet',
        data: preview,
      });
    }

    // PDF preview
    if (ext === 'pdf') {
      const data = await pdfParse(buffer, { max: 5 }); // max first 5 pages for preview
      let text = (data.text || '').substring(0, 10000).trim();
      if (!text) {
        const { extractImagesFromPdf } = await import('@/lib/converters/document');
        const images = extractImagesFromPdf(buffer);
        if (images.length > 0) {
          const { performOcr } = await import('@/lib/converters/ocr');
          try {
            const ocrRes = await performOcr(images[0]);
            text = ocrRes.text.trim();
          } catch (err) {
            console.warn('Preview OCR error:', err);
          }
        }
      }
      return NextResponse.json({
        success: true,
        type: 'text',
        data: {
          text: text || '[Scanned PDF document - convert to TXT, DOCX, or MD to run full OCR text extraction]',
          pages: data.numpages,
        },
      });
    }

    // DOCX preview
    if (ext === 'docx') {
      const htmlRes = await mammoth.convertToHtml({ buffer });
      return NextResponse.json({
        success: true,
        type: 'html',
        data: {
          html: htmlRes.value,
        },
      });
    }

    // RTF preview
    if (ext === 'rtf') {
      const text = extractTextFromRtf(buffer.toString('utf-8'));
      return NextResponse.json({
        success: true,
        type: 'text',
        data: {
          text: text.substring(0, 10000),
        },
      });
    }

    // Plain text / Markdown / JSON / XML
    if (['txt', 'md', 'json', 'xml', 'srt', 'vtt', 'html'].includes(ext)) {
      const text = buffer.toString('utf-8', 0, Math.min(buffer.length, 50000));
      return NextResponse.json({
        success: true,
        type: 'text',
        data: {
          text,
        },
      });
    }

    // Images
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext)) {
      const base64 = buffer.toString('base64');
      const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      return NextResponse.json({
        success: true,
        type: 'image',
        data: {
          dataUrl: `data:${mime};base64,${base64}`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      type: 'unsupported',
      message: 'Preview not available for this format',
    });
  } catch (error: any) {
    console.error('API /api/preview error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Preview generation failed' },
      { status: 500 }
    );
  }
}

