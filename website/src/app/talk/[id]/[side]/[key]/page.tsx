import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { endThreadAction, replyAction } from '@/app/actions';
import { RememberLink } from '@/components/RememberedLinks';
import SimpleForm from '@/components/SimpleForm';
import { openThread, type Side } from '@/lib/board';
import { paths } from '@/lib/links';
import { dogName } from '@/lib/mail';
import { listMessages, markSeenByOwner } from '@/lib/threads';
import { ago } from '@/lib/when';

export const metadata: Metadata = { title: 'Conversation', robots: { index: false } };

export default async function Talk({ params }: { params: Promise<{ id: string; side: string; key: string }> }) {
  const { id, side: rawSide, key } = await params;
  if (rawSide !== 'owner' && rawSide !== 'visitor') notFound();
  const side: Side = rawSide;
  const opened = await openThread(id, side, key);
  if (!opened) notFound();
  const { thread, post } = opened;
  const messages = await listMessages(id);
  const mine = side === 'owner';
  if (mine) await markSeenByOwner(id);
  const name = dogName(post);
  const them = mine ? thread.visitorName : post.kind === 'lost' ? 'The owner' : 'The finder';

  return (
    <div className="page page-slim">
      <RememberLink id={id} post={post.id} href={paths.talk(id, side)} label={`Conversation about ${name}`} />
      <h1>{mine ? `${thread.visitorName}, about ${name}` : `About ${name}`}</h1>
      <p className="mt-2">
        <Link
          href={mine ? paths.manage(post.id) : paths.post(post.id)}
          className="link inline-flex min-h-11 items-center font-bold"
        >
          {mine ? 'Back to your post' : 'See the post'}
        </Link>
      </p>
      {!mine && (
        <p className="mt-2 max-w-2xl bg-pavement p-3">
          {thread.visitorEmail
            ? 'We email you when they answer. This page is private: do not share its link.'
            : 'You gave no email, so keep this page. It is the only way back to this conversation.'}
        </p>
      )}

      <ol className="mt-6 grid max-w-2xl gap-3">
        {messages.map((message) => {
          const ours = message.fromOwner === mine;
          return (
            <li
              key={message.id}
              className={`max-w-[85%] p-3 ${ours ? 'justify-self-end bg-ink text-paper' : 'justify-self-start bg-pavement'}`}
            >
              <p className="text-base font-bold">
                {ours ? 'You' : them}, {ago(message.createdAt)}
              </p>
              <p className="break-words whitespace-pre-line">{message.body}</p>
            </li>
          );
        })}
      </ol>

      {thread.closed ? (
        <p className="mt-6 font-bold">This conversation is closed.</p>
      ) : (
        <div className="mt-6">
          <SimpleForm
            action={replyAction.bind(null, id, side, key)}
            fields={[{ name: 'body', label: 'Your answer', type: 'long', max: 2000 }]}
            submit="Send"
            sending="Sending…"
          />
        </div>
      )}

      <aside className="mt-10 max-w-2xl border-3 border-ink p-4" aria-labelledby="careful">
        <h2 id="careful">Be careful</h2>
        <ul className="mt-2 grid list-disc gap-2 pl-5">
          <li>Never pay before you have seen the dog. People who do not have it often ask for money first.</li>
          <li>Never read out a code that was texted to you.</li>
          <li>Ask for a photo taken today.</li>
          {mine && post.secret && (
            <li>
              Ask about what you kept to yourself: <strong>{post.secret}</strong>
            </li>
          )}
          <li>Meet somewhere public, like a vet or a shelter, and bring someone.</li>
        </ul>
      </aside>

      {mine && !thread.closed && (
        <form action={endThreadAction.bind(null, id, key)} className="mt-6">
          <button type="submit" className="link min-h-11 font-bold text-alarm">
            Stop messages from {thread.visitorName}
          </button>
        </form>
      )}
    </div>
  );
}
