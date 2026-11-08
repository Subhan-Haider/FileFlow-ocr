import { NextRequest, NextResponse } from 'next/server';
import { validateUploadedFile } from '@/lib/security/file-validator';
import { extractSingleFile, repackArchiveToZip } from '@/lib/converters/archive';
import { storeConvertedFile } from '@/lib/security/cleanup-service';
import { normalizeExtension } from '@/lib/format-matrix';
import { sanitizeFilename } from '@/lib/security/path-sanitizer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const entryPath = formData.get('entryPath') as string;
    const extractAll = formData.get('extractAll') === 'true';

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No archive file uploaded' },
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

    const format = normalizeExtension(file.name);

    if (extractAll) {
      // Repack as standard ZIP
      const zipBuffer = await repackArchiveToZip(buffer, format);
      const outName = `${sanitizeFilename(file.name).replace(/\.[^.]+$/, '')}_extracted.zip`;
      const { fileId } = await storeConvertedFile(
        zipBuffer,
        outName,
        'application/zip',
        file.name
      );

      return NextResponse.json({
        success: true,
        fileId,
        filename: outName,
        downloadUrl: `/api/download/${fileId}`,
        size: zipBuffer.length,
      });
    }

    if (!entryPath) {
      return NextResponse.json(
        { success: false, error: 'No entry path specified for single extraction' },
        { status: 400 }
      );
    }

    const extracted = await extractSingleFile(buffer, format, entryPath);
    const { fileId } = await storeConvertedFile(
      extracted.buffer,
      extracted.filename,
      extracted.mimeType,
      file.name
    );

    return NextResponse.json({
      success: true,
      fileId,
      filename: extracted.filename,
      downloadUrl: `/api/download/${fileId}`,
      size: extracted.buffer.length,
    });
  } catch (error: any) {
    console.error('API /api/archive/extract error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to extract archive entry' },
      { status: 400 }
    );
  }
}

