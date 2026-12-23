import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sightingAction } from '@/app/actions';
import SightingForm from '@/components/SightingForm';
import { paths } from '@/lib/links';
import { dogName } from '@/lib/mail';
import { getPublicPost } from '@/lib/posts';

export const metadata: Metadata = { title: 'I saw this dog', robots: { index: false } };

export default async function Saw({ params }: { params: Promise<{ id: string }> }) {
  const post = await getPublicPost((await params).id);
  if (!post || post.kind !== 'lost' || post.home) notFound();
  return (
    <div className="page page-slim">
      <h1>Where did you see {dogName(post)}?</h1>
      <p className="mt-2 mb-7">
        Only the owner is told. We do not show sightings to everyone, because a crowd can scare a lost dog further away.{' '}
        <Link href={`${paths.post(post.id)}/message`} className="link font-bold">
          I have the dog with me
        </Link>
      </p>
      <SightingForm action={sightingAction.bind(null, post.id)} />
    </div>
  );
}
