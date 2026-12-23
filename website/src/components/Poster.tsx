import Image from 'next/image';
import Link from 'next/link';
import Lettering from '@/components/Lettering';
import { paths } from '@/lib/links';
import type { NearbyPost, PublicPost } from '@/lib/types';
import { ago, miles } from '@/lib/when';

export const boardClass = (post: Pick<PublicPost, 'kind' | 'home'>) =>
  `board ${post.home ? 'board-home' : post.kind === 'lost' ? 'board-lost' : 'board-found'}`;

export const headline = (post: Pick<PublicPost, 'kind' | 'home'>) => (post.home ? 'Home' : post.kind === 'lost' ? 'Lost' : 'Found');

export function DogPhoto({ post, sizes, priority }: { post: PublicPost; sizes: string; priority?: boolean }) {
  if (!post.photoUrl) {
    return (
      <div className="grid aspect-square w-full place-items-center border-3 border-ink bg-paper p-4 text-center font-semibold">
        No photo yet
      </div>
    );
  }
  return (
    <div className="relative aspect-square w-full bg-ink">
      <Image src={post.photoUrl} alt={`Photo of ${post.looks}`} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}

/** One post as a small poster on the board. The whole sheet is the link. */
export default function Poster({ post }: { post: NearbyPost | PublicPost }) {
  const distance = 'miles' in post && post.miles !== null ? miles(post.miles) : null;
  return (
    <article className={`${boardClass(post)} relative p-3 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-focus sm:p-4`}>
      <h3 className="font-normal">
        <Link href={paths.post(post.id)} className="outline-none after:absolute after:inset-0">
          <span className="sr-only">{headline(post)}: </span>
          <Lettering text={post.name ?? headline(post)} tallest={22} />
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
      {post.sample && <p className="mt-2 inline-block bg-ink px-2 text-base font-bold text-paper">Sample, not a real dog</p>}
    </article>
  );
}

export function PosterGrid({ posts }: { posts: (NearbyPost | PublicPost)[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.id}>
          <Poster post={post} />
        </li>
      ))}
    </ul>
  );
}
