import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));

    const logs = await prisma.evaluationLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json(logs, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to fetch evaluation logs', details: error.message },
      { status: 500 }
    );
  }
}
