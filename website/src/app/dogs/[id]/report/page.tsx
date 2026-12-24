import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { reportAction } from '@/app/actions';
import SimpleForm from '@/components/SimpleForm';
import { dogName } from '@/lib/mail';
import { getPublicPost } from '@/lib/posts';
import { REPORT_REASONS } from '@/lib/validation';

export const metadata: Metadata = { title: 'Report a post', robots: { index: false } };

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const post = await getPublicPost((await params).id);
  if (!post) notFound();
  return (
    <div className="page page-slim">
      <h1>What is wrong with the post about {dogName(post)}?</h1>
      <p className="mt-2 mb-7">The person who wrote it is not told who reported it.</p>
      <SimpleForm
        action={reportAction.bind(null, post.id)}
        submit="Report this post"
        sending="Sending…"
        fields={[
          { name: 'reason', label: 'Reason', type: 'choices', choices: Object.entries(REPORT_REASONS) },
          { name: 'note', label: 'Anything that helps us check', type: 'long', max: 500 },
        ]}
      />
    </div>
  );
}
