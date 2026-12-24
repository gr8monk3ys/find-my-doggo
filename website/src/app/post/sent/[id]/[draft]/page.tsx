import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { resendAction } from '@/app/actions';
import { PosterGrid } from '@/components/Poster';
import SimpleForm from '@/components/SimpleForm';
import { paths, verify } from '@/lib/links';
import { getOwnedPost, possibleMatches } from '@/lib/posts';

export const metadata: Metadata = { title: 'One step left', robots: { index: false } };

export default async function Sent({ params }: { params: Promise<{ id: string; draft: string }> }) {
  const { id, draft } = await params;
  const post = verify('draft', id, draft) ? await getOwnedPost(id) : null;
  if (!post) notFound();
  if (post.confirmed) redirect(paths.post(id));
  const matches = await possibleMatches(post);

  return (
    <div className="page page-slim">
      <h1>One step left: check your email</h1>
      <p className="mt-3 text-xl">
        We sent a link to <strong className="break-all">{post.email}</strong>. Open it and press the button, and your
        post goes up. Look in spam if it is not there in a minute.
      </p>

      <section className="mt-8 max-w-2xl bg-pavement p-4" aria-labelledby="fix">
        <h2 id="fix">Wrong address, or nothing came?</h2>
        <div className="mt-3">
          <SimpleForm
            action={resendAction.bind(null, id, draft)}
            fields={[{ name: 'email', label: 'Your email', type: 'email', value: post.email }]}
            submit="Send it again"
            sending="Sending…"
          />
        </div>
      </section>

      {matches.length > 0 && (
        <section className="mt-12" aria-labelledby="matches">
          <h2 id="matches">
            {post.kind === 'lost'
              ? 'Dogs found near there. Is one of them yours?'
              : 'Dogs missing near there. Is it one of these?'}
          </h2>
          <div className="mt-4">
            <PosterGrid posts={matches} />
          </div>
        </section>
      )}
    </div>
  );
}
