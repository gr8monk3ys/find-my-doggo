import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import Lettering from '@/components/Lettering';
import Map from '@/components/Map';
import { boardClass, DogPhoto, headline, HomeWall, Pinned, PosterGrid } from '@/components/Poster';
import Share, { TearOffTabs } from '@/components/Share';
import { absolute, paths } from '@/lib/links';
import { dogName } from '@/lib/mail';
import { getPublicPost, possibleMatches } from '@/lib/posts';
import { ago, clock } from '@/lib/when';

const find = cache(getPublicPost);
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await find((await params).id);
  if (!post) return { title: 'Post not found' };
  const title = `${headline(post)}: ${post.name ? `${post.name}, ` : ''}${post.looks}`;
  return {
    title,
    description: `${post.kind === 'lost' ? 'Last seen' : 'Found'} ${clock(post.seenAt, post.utcOffset)}, ${post.place}.`,
    robots: post.sample || post.home ? { index: false } : undefined,
  };
}

export default async function Dog({ params }: Props) {
  const post = await find((await params).id);
  if (!post) notFound();
  const lost = post.kind === 'lost';
  const matches = await possibleMatches(post);

  const facts: [string, string | null][] = [
    [lost ? 'Last seen' : 'Found', `${clock(post.seenAt, post.utcOffset)}, ${post.place}`],
    ['Size', post.size && post.size.charAt(0).toUpperCase() + post.size.slice(1)],
    ['Wearing', post.wearing],
  ];

  const matchList = matches.length > 0 && (
    <section className="mt-16" aria-labelledby="matches">
      <h2 id="matches" className="text-3xl">
        {lost ? 'Found near there' : 'Missing near there'}
      </h2>
      <p className="mt-1 mb-6">Matched by distance, date and size only. Compare the photos.</p>
      <PosterGrid posts={matches} />
    </section>
  );

  if (post.home) {
    return (
      <div className="wall pt-4">
        <HomeWall post={post}>
          <p>Thank you to everyone who looked.</p>
          {post.sample && <p className="mt-4 font-bold">This is a sample, not a real dog.</p>}
        </HomeWall>
      </div>
    );
  }

  const url = absolute(paths.post(post.id));
  const title = `${headline(post)}: ${dogName(post)}`;
  const act = (
    <>
      {lost && (
        <Link href={`${paths.post(post.id)}/saw`} className="button">
          I saw this dog
        </Link>
      )}
      <Link href={`${paths.post(post.id)}/message`} className={`button ${lost ? 'button-plain' : ''}`}>
        {lost ? 'I have this dog' : 'This is my dog'}
      </Link>
    </>
  );

  return (
    <div className="wall">
      <div className="lg:grid lg:grid-cols-[minmax(0,32rem)_1fr] lg:items-start lg:gap-14 lg:pt-3">
        <div>
          <Pinned id={post.id}>
            <div className={`${boardClass(post)} p-4 pb-5 sm:p-6`}>
              <div className="fit mr-5">
                <Lettering text={headline(post)} tallest={52} />
              </div>
              <div className="mt-2">
                <DogPhoto post={post} sizes="(max-width: 64rem) 100vw, 32rem" priority />
              </div>
              <h1 className="fit mt-3 text-[1rem]">
                {post.name && <Lettering text={post.name} tallest={34} />}{' '}
                <span className="mt-2 block font-sans text-2xl leading-tight first-letter:uppercase">{post.looks}</span>
              </h1>
            </div>
            <div className={`board-${post.kind}`}>
              <TearOffTabs title={title} name={`${headline(post)}: ${post.name ?? 'dog'}`} url={url} />
            </div>
          </Pinned>
        </div>

        <div className="page mt-6 max-w-none lg:mt-2">
          <p className="text-3xl leading-tight font-extrabold">
            {lost ? 'Last seen' : 'Found'} {ago(post.seenAt)}.
          </p>
          {post.approach === 'shy' && (
            <p className="mt-3 bg-ink p-3 text-xl font-bold text-paper">Do not chase or call. This dog will run.</p>
          )}
          {post.approach === 'friendly' && <p className="mt-2">Comes to people. You can call it over.</p>}
          {/* On a phone these two stay under the thumb; a sighting can't wait for scrolling. */}
          <div className="actions">{act}</div>

          {post.sample && <p className="mt-5 bg-ink p-3 font-bold text-paper">This is a sample, not a real dog.</p>}

          <dl className="mt-8 grid gap-4">
            {facts.map(
              ([label, value]) =>
                value && (
                  <div key={label}>
                    <dt className="font-bold">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
            )}
          </dl>
          {post.details && <p className="mt-4 whitespace-pre-line">{post.details}</p>}

          {post.at && (
            <div className="mt-6">
              <div className="h-72 border-3 border-ink">
                <Map pins={[{ at: post.at, look: post.kind, title: `${lost ? 'Last seen' : 'Found'} around here` }]} />
              </div>
              <p className="mt-1 text-base text-quiet">The pin shows the area, not the exact spot.</p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-2">
            <Share title={title} url={url} />
            <Link href={`${paths.post(post.id)}/poster`} className="button button-plain">
              Print the poster
            </Link>
          </div>

          <p className="mt-8 text-base">
            <Link href={`${paths.post(post.id)}/report`} className="link inline-flex min-h-11 items-center">
              Something wrong with this post?
            </Link>
          </p>
        </div>
      </div>
      {matchList}
    </div>
  );
}
