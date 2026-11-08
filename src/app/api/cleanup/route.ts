import { NextResponse } from 'next/server';
import { runCleanup } from '@/lib/security/cleanup-service';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const result = await runCleanup(0); // Clean all expired or force clean
    return NextResponse.json({
      success: true,
      message: `Cleaned ${result.deletedCount} temporary files`,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

