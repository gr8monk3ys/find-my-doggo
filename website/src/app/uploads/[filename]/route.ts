import { readFile } from 'node:fs/promises';
import { NextResponse } from 'next/server';
import { localPhotoPath } from '@/lib/photos';

/** Photos kept on this computer. Unused once Vercel Blob is set up. */
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const file = localPhotoPath((await params).filename);
  const body = file && (await readFile(file).catch(() => null));
  if (!body) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(body), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
