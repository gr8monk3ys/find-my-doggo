import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { manageAction } from '@/app/actions';
import Map from '@/components/Map';
import { boardClass, DogPhoto, headline, HomeWall, PosterGrid } from '@/components/Poster';
import { RememberLink } from '@/components/RememberedLinks';
import Share from '@/components/Share';
import type { ManageStep } from '@/lib/board';
import { absolute, paths, verify } from '@/lib/links';
import { dogName } from '@/lib/mail';
import { getOwnedPost, possibleMatches } from '@/lib/posts';
import { listSightings, listThreads } from '@/lib/threads';
import { ago, clock } from '@/lib/when';

export const metadata: Metadata = { title: 'Your post', robots: { index: false } };

export default async function Manage({ params }: { params: Promise<{ id: string; key: string }> }) {
  const { id, key } = await params;
  const post = verify('manage', id, key) ? await getOwnedPost(id) : null;
  if (!post) notFound();

  const [threads, sightings, matches] = await Promise.all([listThreads(id), listSightings(id), possibleMatches(post)]);
  const lost = post.kind === 'lost';
  const name = dogName(post);
  const expired = post.expiresAt.getTime() < Date.now();
  const live = post.confirmed && !post.hidden && !expired;
  const seen = sightings.filter((sighting) => sighting.at);
  const step = (what: ManageStep) => manageAction.bind(null, id, key, what);
  const button = (what: ManageStep, label: string, look = '') => (
    <form action={step(what)}>
      <button type="submit" className={`button w-full ${look}`}>
        {label}
      </button>
    </form>
  );

  // The poster comes down once, in front of the person who pressed the button.
  const justNow = post.homeAt !== null && Date.now() - post.homeAt.getTime() < 15_000;

  return (
    <>
      {post.home && (
        <div className="wall mb-6 pt-4">
          <HomeWall post={post} justNow={justNow}>
            <p>Its poster is off the wall. This good news stays up for two weeks, then everything is deleted.</p>
            <div className="mt-5 max-w-sm">{button('not-home', 'That was a mistake, put it back', 'button-plain')}</div>
          </HomeWall>
        </div>
      )}
      <div className="page">
        <RememberLink id={id} post={id} href={paths.manage(id)} label={`${headline(post)}: ${name}`} />
        {!post.home && (
          <div className="flex items-start gap-4">
            <div className={`${boardClass(post)} w-24 shrink-0 p-1.5 sm:w-36`}>
              <DogPhoto post={post} sizes="9rem" />
            </div>
            <div>
              <h1>Your post about {name}</h1>
              <p className="mt-1">
                {!post.confirmed
                  ? 'Not on the board yet.'
                  : post.hidden
                    ? 'Hidden for now.'
                    : expired
                      ? 'Off the board. It has been up for 60 days.'
                      : `On the board until ${clock(post.expiresAt, post.utcOffset).split(', ').slice(0, 2).join(', ')}.`}
              </p>
            </div>
          </div>
        )}

        {!post.confirmed && (
          <section className={`${boardClass(post)} mt-6 max-w-2xl p-5`}>
            <p className="mb-4 text-xl font-bold">
              Check it, then put it up. People can see it as soon as you press this.
            </p>
            {button('confirm', 'Put it on the board')}
          </section>
        )}
        {post.hidden && (
          <p className="mt-6 border-3 border-ink p-4">
            Several people reported this post, so it is hidden until a person looks at it. If that is a mistake,{' '}
            <Link href="/contact" className="link font-bold">
              tell us
            </Link>
            .
          </p>
        )}
        {expired && post.confirmed && !post.home && (
          <div className="mt-6 max-w-sm">{button('renew', 'Put it back up for 60 days')}</div>
        )}

        {live && !post.home && (
          <div className="mt-6 grid max-w-2xl gap-2 sm:grid-cols-2">
            {button('home', lost ? `${post.name ?? 'My dog'} is home` : 'The owner has the dog')}
            <Link href={`${paths.post(id)}/poster`} className="button button-plain">
              Print the poster
            </Link>
            <Link href={paths.post(id)} className="button button-plain">
              See it as others do
            </Link>
            <Share title={`${headline(post)}: ${name}`} url={absolute(paths.post(id))} />
          </div>
        )}

        <section className="mt-12" aria-labelledby="messages">
          <h2 id="messages">Messages</h2>
          {post.secret && (
            <p className="mt-2 max-w-2xl border-3 border-ink p-3">
              Before you believe anyone, ask them about what you kept to yourself: <strong>{post.secret}</strong>
            </p>
          )}
          {threads.length === 0 ? (
            <p className="mt-2">None yet. We email you when one comes.</p>
          ) : (
            <ul className="mt-3 grid max-w-2xl gap-2">
              {threads.map((thread) => (
                <li key={thread.id}>
                  <Link
                    href={paths.talk(thread.id, 'owner')}
                    className="block border-2 border-ink p-3 hover:bg-pavement"
                  >
                    <span className="font-bold">
                      {thread.visitorName}
                      {thread.unread && <span className="ml-2 bg-ink px-2 text-base text-paper">New</span>}
                    </span>
                    <span className="block truncate">{thread.lastBody}</span>
                    <span className="text-base text-quiet">{ago(thread.lastAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {lost && (
          <section className="mt-12" aria-labelledby="sightings">
            <h2 id="sightings">Sightings</h2>
            {sightings.length === 0 ? (
              <p className="mt-2">
                None yet. When somebody sees {name}, the place shows here on a map. Only you can see it.
              </p>
            ) : (
              <div className="mt-3 grid gap-5 lg:grid-cols-2">
                <ol className="grid content-start gap-3">
                  <li>
                    <strong>Lost.</strong> {clock(post.seenAt, post.utcOffset)}, {post.place}
                  </li>
                  {sightings.map((sighting, index) => (
                    <li key={sighting.id} className="flex gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full border-3 border-ink font-extrabold">
                        {index + 1}
                      </span>
                      <span>
                        <strong>{clock(sighting.seenAt, post.utcOffset)}</strong>, {sighting.place}
                        {!sighting.at && ' (not on the map)'}
                        {sighting.note && <span className="block whitespace-pre-line">{sighting.note}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
                {(seen.length > 0 || post.at) && (
                  <div className="h-96 border-3 border-ink">
                    <Map
                      pins={[
                        ...(post.at ? [{ at: post.at, look: 'lost' as const, title: `Lost at ${post.place}` }] : []),
                        ...sightings.flatMap((sighting, index) =>
                          sighting.at
                            ? [
                                {
                                  at: sighting.at,
                                  look: 'seen' as const,
                                  number: index + 1,
                                  title: `${index + 1}. ${sighting.place}`,
                                },
                              ]
                            : [],
                        ),
                      ]}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {matches.length > 0 && (
          <section className="mt-12" aria-labelledby="matches">
            <h2 id="matches">
              {lost ? 'Dogs found near there. Is one of them yours?' : 'Dogs missing near there. Is it one of these?'}
            </h2>
            <div className="mt-4">
              <PosterGrid posts={matches} />
            </div>
          </section>
        )}

        <section className="mt-12 max-w-2xl" aria-labelledby="change">
          <h2 id="change">Change or remove it</h2>
          <div className="mt-3 flex flex-wrap items-start gap-2">
            <Link href={`${paths.manage(id)}/edit`} className="button button-plain">
              Change the post
            </Link>
            <details className="w-full">
              <summary className="link inline-flex min-h-11 cursor-pointer items-center font-bold text-alarm">
                Delete everything
              </summary>
              <p className="mt-1 mb-3">The post, its photo, every message and every sighting. This cannot be undone.</p>
              {button('delete', 'Delete it for good', 'button-danger sm:w-auto')}
            </details>
          </div>
        </section>
      </div>
    </>
  );
}
