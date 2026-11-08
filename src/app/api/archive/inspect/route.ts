import { NextRequest, NextResponse } from 'next/server';
import { validateUploadedFile } from '@/lib/security/file-validator';
import { inspectArchive } from '@/lib/converters/archive';
import { normalizeExtension } from '@/lib/format-matrix';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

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
    const result = await inspectArchive(buffer, format);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('API /api/archive/inspect error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to inspect archive' },
      { status: 400 }
    );
  }
}

