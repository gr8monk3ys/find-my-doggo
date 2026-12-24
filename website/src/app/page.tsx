import Link from 'next/link';
import type { CSSProperties } from 'react';
import Lettering from '@/components/Lettering';
import NearForm from '@/components/NearForm';
import { PosterGrid } from '@/components/Poster';
import RememberedLinks from '@/components/RememberedLinks';
import { searchBoard } from '@/lib/posts';

export const dynamic = 'force-dynamic';

/** The two reasons anyone comes here, each a poster as big as the screen allows. */
function StartPoster({
  kind,
  lines: [first, second],
  tallest,
  text,
  style,
}: {
  kind: 'lost' | 'found';
  lines: [string, string];
  tallest: number;
  text: string;
  style: CSSProperties;
}) {
  return (
    <div className="pinned pinned-link slap [--staple:2.1rem]" style={style}>
      <div className={`board board-${kind} h-full p-4 sm:p-6`}>
        <Link
          href={`/post?kind=${kind}`}
          className="flex h-full flex-col justify-between outline-none after:absolute after:inset-0"
        >
          <span className="sr-only">
            {first} {second}.{' '}
          </span>
          <span className="fit mr-5 block" aria-hidden="true">
            <Lettering text={first} tallest={76} narrowest={50} />
            <Lettering text={second} tallest={tallest} />
          </span>
          <span className="mt-3 flex items-center justify-between gap-3">
            <span className="max-w-[17rem] text-base leading-snug font-semibold sm:text-lg">{text}</span>
            <span className="button shrink-0">Post it</span>
          </span>
        </Link>
      </div>
    </div>
  );
}

export default async function Home() {
  const latest = await searchBoard({ limit: 9, withHome: true });
  return (
    <div className="wall">
      <h1 className="sr-only">Find My Doggo, a board for lost and found dogs</h1>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-8 lg:pt-3">
        <StartPoster
          kind="lost"
          lines={['Lost', 'my dog']}
          tallest={30}
          text="Get a post, a poster to print and a private inbox."
          style={{ '--tilt': '-0.8deg', '--from': '-4deg' } as CSSProperties}
        />
        <StartPoster
          kind="found"
          lines={['Found', 'a dog']}
          tallest={48}
          text="See who is looking near you, and let the owner reach you."
          style={{ '--tilt': '0.7deg', '--from': '4deg', '--wait': '70ms' } as CSSProperties}
        />
      </div>

      <div className="mt-10 grid items-start gap-8 lg:mt-14 lg:grid-cols-[3fr_2fr]">
        <section className="page max-w-none sm:p-8 md:m-0" aria-labelledby="near">
          <h2 id="near">Seen a dog on its own?</h2>
          <p className="mt-2 mb-4">Check who is missing one around there, and tell the owner where you saw it.</p>
          <NearForm kind="lost" />
          <RememberedLinks />
        </section>
        <section aria-labelledby="first" className="lg:pt-6">
          <h2 id="first">Lost it in the last hour?</h2>
          <p className="mt-2">
            Go back to where you last saw your dog and leave something you have worn there. If you spot it, do not run
            after it or shout. Sit down, look away, and let it come to you.
          </p>
          <Link href="/help" className="link mt-3 inline-flex min-h-11 items-center font-bold">
            The rest of what to do, in order
          </Link>
        </section>
      </div>

      {latest.length > 0 && (
        <section className="mt-16 lg:mt-24" aria-labelledby="latest">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 id="latest" className="text-3xl sm:text-4xl">
              On the wall now
            </h2>
            <Link href="/dogs" className="link inline-flex min-h-11 items-center font-semibold">
              All dogs
            </Link>
          </div>
          <PosterGrid posts={latest} lead />
        </section>
      )}
    </div>
  );
}
