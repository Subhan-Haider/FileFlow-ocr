import { NextResponse } from 'next/server';
import { getSystemCapabilities } from '@/lib/converters/system-tools';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const capabilities = await getSystemCapabilities();
    return NextResponse.json({
      success: true,
      capabilities,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

