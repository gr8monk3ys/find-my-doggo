/// <reference types="react/canary" />
import Image from 'next/image';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, ViewTransition } from 'react';
import Lettering from '@/components/Lettering';
import { posterLines } from '@/lib/lettering';
import { paths } from '@/lib/links';
import type { NearbyPost, PublicPost } from '@/lib/types';
import { ago, miles } from '@/lib/when';

export const boardClass = (post: Pick<PublicPost, 'kind'>) => `board board-${post.kind}`;

export const headline = (post: Pick<PublicPost, 'kind' | 'home'>) =>
  post.home ? 'Home' : post.kind === 'lost' ? 'Lost' : 'Found';

/** How crooked a poster hangs, and how far off the row. Its id decides, so it hangs the same way every time. */
function hang(id: string): CSSProperties {
  const sum = [...id].reduce((total, letter, at) => total + letter.charCodeAt(0) * (at + 7), 0);
  return { '--tilt': `${((sum % 9) - 4) * 0.45}deg`, '--drop': `${(sum % 4) * 0.55}rem` } as CSSProperties;
}

/** Staples a sheet to the wall. The child is the `.board`. */
export function Pinned({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <div className={`pinned ${className}`} style={hang(id)}>
      {children}
    </div>
  );
}

export function DogPhoto({ post, sizes, priority }: { post: PublicPost; sizes: string; priority?: boolean }) {
  if (!post.photoUrl) {
    // No photo: the words are the picture. The same words follow as text.
    const lines = posterLines(post.looks);
    return (
      <div className={`no-photo board-${post.kind}`} aria-hidden="true">
        {lines.map((line, index) => (
          <Lettering key={index} text={line} tallest={Math.min(84 / lines.length, 40)} />
        ))}
      </div>
    );
  }
  return (
    <ViewTransition name={`photo-${post.id}`} share="photo" default="none">
      <div className="relative aspect-square w-full bg-ink">
        <Image
          src={post.photoUrl}
          alt={`Photo of ${post.looks}`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      </div>
    </ViewTransition>
  );
}

/** What stays under the staples when a poster is pulled down. */
function Scraps({ post }: { post: Pick<PublicPost, 'kind'> }) {
  return (
    <span className={`scraps board-${post.kind}`} aria-hidden="true">
      <span className="scrap scrap-tl" />
      <span className="scrap scrap-tr" />
      <span className="scrap scrap-br" />
    </span>
  );
}

/** One post on the wall. The whole sheet is the link. */
export default function Poster({ post, lead }: { post: NearbyPost | PublicPost; lead?: boolean }) {
  const distance = 'miles' in post && post.miles !== null ? miles(post.miles) : null;
  if (post.home) {
    return (
      <article className="bare grid h-full content-center px-4 py-14">
        <Scraps post={post} />
        <h3 className="font-normal">
          <Link href={paths.post(post.id)} className="after:absolute after:inset-0">
            <Lettering text={post.name ?? 'This dog'} tallest={30} /> <Lettering text="is home" tallest={30} />
          </Link>
        </h3>
      </article>
    );
  }
  return (
    <Pinned id={post.id} className="pinned-link">
      <article className={`${boardClass(post)} p-3 sm:p-4`}>
        <h3 className="fit mr-6 font-normal">
          <Link href={paths.post(post.id)} className="outline-none after:absolute after:inset-0">
            <span className="sr-only">{headline(post)}: </span>
            <Lettering text={post.name ?? headline(post)} tallest={26} />
          </Link>
        </h3>
        <div className="mt-2">
          <DogPhoto post={post} sizes={lead ? '(max-width: 48rem) 100vw, 46rem' : '(max-width: 48rem) 50vw, 22rem'} />
        </div>
        <p
          className={
            // Without a photo the same words are already lettered above.
            post.photoUrl
              ? `mt-3 leading-tight font-bold first-letter:uppercase ${lead ? 'text-2xl sm:text-3xl' : ''}`
              : 'sr-only'
          }
        >
          {post.looks}
        </p>
        <p className={`leading-snug ${post.photoUrl ? 'mt-1' : 'mt-3'} ${lead ? '' : 'text-base'}`}>
          {post.kind === 'lost' ? 'Last seen' : 'Found'} {ago(post.seenAt)}, {post.place}
        </p>
        {distance && <p className="mt-1 text-base font-bold">{distance}</p>}
        {post.sample && (
          <p className="mt-2 inline-block bg-ink px-2 text-base font-bold text-paper">Sample, not a real dog</p>
        )}
      </article>
    </Pinned>
  );
}

/** Posters on the wall. With `lead`, the first (the nearest, or the newest) hangs twice the size of the rest. */
export function PosterGrid({ posts, lead = false }: { posts: (NearbyPost | PublicPost)[]; lead?: boolean }) {
  const big = lead && posts.length > 2 && !posts[0]?.home;
  return (
    <ul className="grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:gap-x-8 sm:gap-y-10 lg:grid-cols-3">
      {posts.map((post, index) => (
        <li
          key={post.id}
          className={`${post.home ? 'self-stretch' : 'hung'} ${big && index === 0 ? 'col-span-2 lg:row-span-2' : ''}`}
        >
          <Poster post={post} lead={big && index === 0} />
        </li>
      ))}
    </ul>
  );
}

/**
 * A dog that got home: its poster is off the wall and the news is written
 * where it hung. `justNow` shows the poster coming down, once.
 */
export function HomeWall({
  post,
  justNow = false,
  children,
}: {
  post: PublicPost;
  justNow?: boolean;
  children?: ReactNode;
}) {
  const sheet = (
    <div className={`${boardClass(post)} h-full overflow-hidden p-6`}>
      <Lettering text={post.kind} tallest={32} narrowest={50} />
      <Lettering text={post.name ?? 'dog'} tallest={26} />
      <p className="mt-[2cqi] text-[5cqi] leading-none font-extrabold first-letter:uppercase">{post.looks}</p>
      {post.photoUrl && (
        <div className="relative mt-[4cqi] aspect-square w-full sm:w-2/5">
          <Image src={post.photoUrl} alt="" fill sizes="(max-width: 40rem) 100vw, 30rem" className="object-cover" />
        </div>
      )}
    </div>
  );
  return (
    <section className="bare px-5 pt-14 pb-12 sm:px-12 sm:pt-16">
      <Scraps post={post} />
      <div className="fit">
        <h1 className="font-normal">
          <Lettering text={post.name ?? 'This dog'} tallest={27} /> <Lettering text="is home" tallest={27} />
        </h1>
      </div>
      <div className="mt-6 flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl text-xl">{children}</div>
        {post.photoUrl && (
          <div className="snapshot">
            <DogPhoto post={post} sizes="20rem" />
          </div>
        )}
      </div>
      {justNow && (
        <div className="ripping" aria-hidden="true">
          <div>{sheet}</div>
          <div>{sheet}</div>
        </div>
      )}
    </section>
  );
}
