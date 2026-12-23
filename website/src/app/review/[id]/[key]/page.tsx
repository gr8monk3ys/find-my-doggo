import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { reviewAction } from '@/app/actions';
import Poster from '@/components/Poster';
import { verify } from '@/lib/links';
import { getOwnedPost, listReports } from '@/lib/posts';
import { ago } from '@/lib/when';
import { REPORT_REASONS } from '@/lib/validation';

export const metadata: Metadata = { title: 'Review a post', robots: { index: false } };

/** Opened from the email a report sends to the support address. */
export default async function Review({ params }: { params: Promise<{ id: string; key: string }> }) {
  const { id, key } = await params;
  if (!verify('review', id, key)) notFound();
  const post = await getOwnedPost(id);
  if (!post) {
    return (
      <div className="page">
        <h1>This post is gone</h1>
        <p className="mt-2">It was taken down or deleted, with its photo and messages.</p>
      </div>
    );
  }
  const reports = await listReports(id);
  return (
    <div className="page">
      <h1>Keep this post?</h1>
      <p className="mt-2">{post.hidden ? 'It is hidden until you decide.' : 'It is on the board now.'}</p>
      <div className="mt-6 grid gap-8 md:grid-cols-[20rem_1fr]">
        <div>
          <h2 className="sr-only">The post</h2>
          <Poster post={post} />
        </div>
        <div>
          {post.details && <p className="mb-6 whitespace-pre-line">{post.details}</p>}
          <h2>Reports</h2>
          <ul className="mt-2 grid gap-3">
            {reports.map((report, index) => (
              <li key={index}>
                <strong>{REPORT_REASONS[report.reason as keyof typeof REPORT_REASONS]}</strong>, {ago(report.createdAt)}
                {report.note && <span className="block">{report.note}</span>}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-2">
            <form action={reviewAction.bind(null, id, key, 'keep')}>
              <button type="submit" className="button">
                Keep it on the board
              </button>
            </form>
            <form action={reviewAction.bind(null, id, key, 'remove')}>
              <button type="submit" className="button button-danger">
                Take it down for good
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
