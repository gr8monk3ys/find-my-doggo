import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { features } from './features';
import { PHOTO_MAX_BYTES } from './validation';

const LONG_EDGE = 1400;

/**
 * Local photos live under `data/`, not `public/`, and are served by the
 * /uploads route: `next start` reads `public/` once at boot, so a file added
 * later would 404.
 */
const localFolder = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOADS_DIR ?? './data/uploads');

export class PhotoProblem extends Error {}

/**
 * Decodes and re-encodes, whatever the file claims to be. That proves it is a
 * picture, turns it the right way up, and drops every bit of metadata: a
 * phone photo carries the GPS position of where it was taken.
 */
export async function cleanPhoto(file: File): Promise<Buffer> {
  if (file.size > PHOTO_MAX_BYTES) throw new PhotoProblem('That photo is too big. Choose one under 4 MB.');
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(LONG_EDGE, LONG_EDGE, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
  } catch {
    throw new PhotoProblem('That file is not a photo we can open. Use a JPEG, PNG or WebP.');
  }
}

export async function savePhoto(photo: Buffer): Promise<string> {
  const filename = `${crypto.randomUUID()}.jpg`;
  if (features().durablePhotos) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`dogs/${filename}`, photo, { access: 'public', contentType: 'image/jpeg' });
    return blob.url;
  }
  await mkdir(localFolder(), { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ localFolder(), filename), photo);
  return `/uploads/${filename}`;
}

/** Best effort: a photo left behind must not stop a post from being deleted. */
export async function deletePhoto(url: string | null): Promise<void> {
  if (!url) return;
  try {
    const local = url.startsWith('/uploads/') ? localPhotoPath(url.slice('/uploads/'.length)) : null;
    if (local) await unlink(local);
    else if (features().durablePhotos && url.startsWith('https://')) {
      const { del } = await import('@vercel/blob');
      await del(url);
    }
  } catch (error) {
    console.error('[photos] could not delete a photo', error);
  }
}

/** Only names this module could have made, so a crafted path cannot leave the folder. */
export function localPhotoPath(filename: string): string | null {
  return /^[0-9a-f-]{36}\.jpg$/.test(filename) ? path.join(/* turbopackIgnore: true */ localFolder(), filename) : null;
}
