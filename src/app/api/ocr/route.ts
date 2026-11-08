import { NextRequest, NextResponse } from 'next/server';
import { validateUploadedFile } from '@/lib/security/file-validator';
import { performOcr, exportOcrResult } from '@/lib/converters/ocr';
import { storeConvertedFile } from '@/lib/security/cleanup-service';
import { sanitizeFilename } from '@/lib/security/path-sanitizer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const language = (formData.get('language') as string) || 'eng';
    const rotate = parseInt((formData.get('rotate') as string) || '0', 10);
    const exportFormat = ((formData.get('exportFormat') as string) || 'txt').toLowerCase();

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No image file uploaded' },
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

    // Perform OCR
    const ocrResult = await performOcr(buffer, {
      ocrLanguage: language,
      imageRotate: rotate,
    });

    // Generate output file
    const cleanOriginal = sanitizeFilename(file.name);
    const baseName = cleanOriginal.replace(/\.[^.]+$/, '');
    const outFilename = `${baseName}_ocr.${exportFormat}`;

    const exported = await exportOcrResult(
      ocrResult,
      exportFormat as 'txt' | 'docx' | 'pdf',
      cleanOriginal
    );

    const { fileId } = await storeConvertedFile(
      exported.buffer,
      outFilename,
      exported.mimeType,
      cleanOriginal
    );

    return NextResponse.json({
      success: true,
      fileId,
      filename: outFilename,
      mimeType: exported.mimeType,
      size: exported.buffer.length,
      downloadUrl: `/api/download/${fileId}`,
      extractedText: ocrResult.text,
      confidence: ocrResult.confidence,
      language: ocrResult.language,
      wordCount: ocrResult.wordCount,
      characterCount: ocrResult.characterCount,
    });
  } catch (error: any) {
    console.error('API /api/ocr error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'OCR processing failed' },
      { status: 500 }
    );
  }
}

