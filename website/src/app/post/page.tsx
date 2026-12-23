import type { Metadata } from 'next';
import Link from 'next/link';
import { postAction } from '@/app/actions';
import PostForm from '@/components/PostForm';

export const metadata: Metadata = { title: 'Post a dog' };

export default async function NewPost({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const kind = (await searchParams).kind === 'found' ? 'found' : 'lost';
  const lost = kind === 'lost';
  return (
    <div className="page pt-6">
      <h1>{lost ? 'Post your lost dog' : 'Post the dog you found'}</h1>
      <p className="mt-2 mb-6">
        {lost ? 'Found one instead?' : 'Lost one instead?'}{' '}
        <Link href={`/post?kind=${lost ? 'found' : 'lost'}`} className="link font-bold">
          {lost ? 'Post a found dog' : 'Post a lost dog'}
        </Link>
      </p>
      <PostForm key={kind} kind={kind} action={postAction} />
    </div>
  );
}
