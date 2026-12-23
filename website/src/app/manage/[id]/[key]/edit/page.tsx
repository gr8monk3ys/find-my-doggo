import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { editAction } from '@/app/actions';
import PostForm from '@/components/PostForm';
import { paths, verify } from '@/lib/links';
import { getOwnedPost } from '@/lib/posts';

export const metadata: Metadata = { title: 'Change your post', robots: { index: false } };

export default async function Edit({ params }: { params: Promise<{ id: string; key: string }> }) {
  const { id, key } = await params;
  const post = verify('manage', id, key) ? await getOwnedPost(id) : null;
  if (!post) notFound();
  return (
    <div className="page pt-6">
      <h1>Change your post</h1>
      <p className="mt-2 mb-6">
        <Link href={paths.manage(id)} className="link font-bold">
          Back without changing anything
        </Link>
      </p>
      <PostForm kind={post.kind} action={editAction.bind(null, id, key)} post={post} />
    </div>
  );
}
