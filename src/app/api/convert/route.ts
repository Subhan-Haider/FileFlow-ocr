import { NextRequest, NextResponse } from 'next/server';
import { validateUploadedFile } from '@/lib/security/file-validator';
import { processConversion } from '@/lib/converters';
import { ConversionOptions, ConversionResult } from '@/lib/types';
import { runCleanup } from '@/lib/security/cleanup-service';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // Run cleanup of expired temp files opportunistically in background
    runCleanup().catch(() => {});

    const formData = await req.formData();
    const files = (formData.getAll('files').length > 0
      ? formData.getAll('files')
      : formData.getAll('file')) as File[];
    const targetFormat = (formData.get('targetFormat') as string) || '';
    const optionsRaw = formData.get('options') as string;
    let options: ConversionOptions = {};

    if (optionsRaw) {
      try {
        options = JSON.parse(optionsRaw);
      } catch {
        // ignore
      }
    }

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No files provided for conversion' },
        { status: 400 }
      );
    }

    const results: ConversionResult[] = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const validation = validateUploadedFile(file.name, buffer);

      if (!validation.isValid) {
        results.push({
          success: false,
          filename: file.name,
          targetFormat: targetFormat || 'unknown',
          mimeType: 'application/octet-stream',
          size: file.size,
          error: validation.error || 'File validation failed',
        });
        continue;
      }

      // If targetFormat was not globally set, check if file had specific target in options
      const fileTarget = (formData.get(`target_${file.name}`) as string) || targetFormat;
      if (!fileTarget) {
        results.push({
          success: false,
          filename: file.name,
          targetFormat: 'unknown',
          mimeType: 'application/octet-stream',
          size: file.size,
          error: 'No target conversion format specified for this file',
        });
        continue;
      }

      const conversionResult = await processConversion(
        buffer,
        file.name,
        fileTarget,
        options
      );

      results.push(conversionResult);
    }

    const first = results[0];
    return NextResponse.json({
      success: results.some((r) => r.success),
      results,
      downloadUrl: first?.downloadUrl,
      filename: first?.filename,
      extractedText: first?.extractedText,
      confidence: first?.confidence,
      engineUsed: first?.engineUsed,
      wordCount: first?.wordCount,
    });
  } catch (error: any) {
    console.error('API /api/convert error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error during conversion' },
      { status: 500 }
    );
  }
}

