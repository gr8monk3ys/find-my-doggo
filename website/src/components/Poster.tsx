/// <reference types="react/canary" />
import Image from 'next/image';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, ViewTransition } from 'react';
import Lettering from '@/components/Lettering';
import { paths } from '@/lib/links';
import type { NearbyPost, PublicPost } from '@/lib/types';
import { ago, miles } from '@/lib/when';

export const boardClass = (post: Pick<PublicPost, 'kind'>) => `board board-${post.kind}`;

export const headline = (post: Pick<PublicPost, 'kind' | 'home'>) =>
  post.home ? 'Home' : post.kind === 'lost' ? 'Lost' : 'Found';

/** How crooked a poster hangs. Its id decides, so it hangs the same way every time. */
function tilt(id: string): string {
  const sum = [...id].reduce((total, letter) => total + letter.charCodeAt(0) * 7, 0);
  return `${((sum % 9) - 4) * 0.4}deg`;
}

/** Staples a sheet to the wall. The child is the `.board`. */
export function Pinned({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <div className={`pinned ${className}`} style={{ '--tilt': tilt(id) } as CSSProperties}>
      {children}
    </div>
  );
}

export function DogPhoto({ post, sizes, priority }: { post: PublicPost; sizes: string; priority?: boolean }) {
  if (!post.photoUrl) {
    return (
      <div className="grid aspect-square w-full place-items-center border-3 border-ink bg-paper p-4 text-center font-semibold text-ink">
        No photo yet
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
    <span className={`board-${post.kind}`} aria-hidden="true">
      <span className="scrap scrap-tl" />
      <span className="scrap scrap-tr" />
      <span className="scrap scrap-br" />
    </span>
  );
}

/** One post on the wall. The whole sheet is the link. */
export default function Poster({ post }: { post: NearbyPost | PublicPost }) {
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
          <DogPhoto post={post} sizes="(max-width: 48rem) 50vw, 22rem" />
        </div>
        <p className="mt-3 leading-tight font-bold first-letter:uppercase">{post.looks}</p>
        <p className="mt-1 text-base leading-snug">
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

export function PosterGrid({ posts }: { posts: (NearbyPost | PublicPost)[] }) {
  return (
    <ul className="grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:gap-x-8 sm:gap-y-10 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.id} className={post.home ? 'self-stretch' : ''}>
          <Poster post={post} />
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
    <div className={`${boardClass(post)} h-full p-6`}>
      <Lettering text={post.kind} tallest={44} />
      <Lettering text={post.name ?? 'dog'} tallest={34} />
    </div>
  );
  return (
    <section className="bare px-6 pt-16 pb-14 sm:px-12">
      <Scraps post={post} />
      <div className="grid items-center gap-10 lg:grid-cols-[3fr_2fr]">
        <div className="fit min-w-0">
          <h1 className="font-normal">
            <Lettering text={post.name ?? 'This dog'} tallest={46} /> <Lettering text="is home" tallest={46} />
          </h1>
          <div className="mt-6 text-xl">{children}</div>
        </div>
        {post.photoUrl && (
          <div className="mx-auto w-full max-w-xs rotate-2 bg-paper p-3 pb-12 shadow-[6px_8px_0_rgb(0_0_0/.3)]">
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
