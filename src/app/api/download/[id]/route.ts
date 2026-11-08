import { NextRequest, NextResponse } from 'next/server';
import { getStoredFile } from '@/lib/security/cleanup-service';
import fs from 'fs';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await context.params;
    const fileId = resolvedParams?.id;

    if (!fileId) {
      return new NextResponse('File ID missing', { status: 400 });
    }

    const meta = getStoredFile(fileId);
    if (!meta) {
      return new NextResponse('File not found or expired from storage', { status: 404 });
    }

    if (!fs.existsSync(meta.filePath)) {
      return new NextResponse('File missing on disk or expired', { status: 404 });
    }

    const fileBuffer = await fs.promises.readFile(meta.filePath);

    // Encode filename for Content-Disposition according to RFC 5987
    const safeAsciiFilename = meta.outputName.replace(/["\r\n\\]/g, '_');
    const encodedFilename = encodeURIComponent(meta.outputName).replace(/['()]/g, escape);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': meta.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${safeAsciiFilename}"; filename*=UTF-8''${encodedFilename}`,
        'Content-Length': fileBuffer.length.toString(),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      },
    });
  } catch (error: any) {
    console.error('Download error:', error);
    return new NextResponse('Internal server error retrieving file', { status: 500 });
  }
}
