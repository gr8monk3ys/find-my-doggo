import { NextResponse } from 'next/server';
import { version } from '../../../../package.json';
import { db } from '@/lib/db';
import { features } from '@/lib/features';

export const dynamic = 'force-dynamic';

/** Is the database answering, and which optional services does this copy have? */
export async function GET() {
  const started = performance.now();
  const body = { version, features: features() };
  try {
    await (await db()).query('SELECT 1');
    return NextResponse.json({ status: 'ok', databaseMs: Math.round(performance.now() - started), ...body });
  } catch (error) {
    console.error('[api/health] database unreachable', error);
    return NextResponse.json({ status: 'degraded', ...body }, { status: 503 });
  }
}
