import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { headline } from '@/components/Poster';
import { SHARE_SIZE, shareImage } from '@/components/ShareImage';
import { localPhotoPath } from '@/lib/photos';
import { getPublicPost } from '@/lib/posts';

export const alt = 'The dog’s poster';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

/** The drawing happens on the server, which reads a local photo from disk and not from its own address. */
async function drawable(url: string | null): Promise<string | null> {
  const local = url?.startsWith('/uploads/')
    ? localPhotoPath(url.slice('/uploads/'.length))
    : url?.startsWith('/samples/')
      ? path.join(process.cwd(), 'public/samples', path.basename(url))
      : null;
  return local ? `data:image/jpeg;base64,${(await readFile(local)).toString('base64')}` : url;
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const post = await getPublicPost((await params).id);
  if (!post) notFound();
  return shareImage({
    look: post.home ? 'home' : post.kind,
    lines: [headline(post), post.name ?? post.looks, post.home ? 'Thank you to everyone who looked.' : post.place],
    photo: await drawable(post.photoUrl),
  });
}
