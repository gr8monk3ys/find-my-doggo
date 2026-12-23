import Link from 'next/link';
import Lettering from '@/components/Lettering';
import NearForm from '@/components/NearForm';
import { PosterGrid } from '@/components/Poster';
import RememberedLinks from '@/components/RememberedLinks';
import { searchBoard } from '@/lib/posts';

export const dynamic = 'force-dynamic';

function StartBoard({ kind, lines, text }: { kind: 'lost' | 'found'; lines: [string, string]; text: string }) {
  return (
    <Link href={`/post?kind=${kind}`} className={`board board-${kind} group flex flex-col justify-between p-4 sm:p-6`}>
      <span aria-hidden="true">
        <Lettering text={lines[0]} tallest={40} />
        <Lettering text={lines[1]} tallest={30} />
      </span>
      <span className="sr-only">{lines.join(' ')}. </span>
      <span className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="max-w-[15rem] leading-snug font-semibold">{text}</span>
        <span className="button group-hover:bg-paper group-hover:text-ink">Post it</span>
      </span>
    </Link>
  );
}

export default async function Home() {
  const latest = await searchBoard({ limit: 6 });
  return (
    <>
      <h1 className="sr-only">Find My Doggo, a board for lost and found dogs</h1>
      <div className="grid lg:grid-cols-2">
        <StartBoard kind="lost" lines={['Lost', 'my dog']} text="Two minutes. You get a post, a poster to print and a private inbox." />
        <StartBoard kind="found" lines={['Found', 'a dog']} text="See who is looking for one near you, and let its owner reach you." />
      </div>

      <div className="page">
        <RememberedLinks />

        <section className="mt-14" aria-labelledby="near">
          <h2 id="near">Seen a dog on its own?</h2>
          <p className="mt-2 mb-4">Check who is missing one around there. Telling the owner where you saw it takes a minute.</p>
          <NearForm kind="lost" />
        </section>

        {latest.length > 0 && (
          <section className="mt-16" aria-labelledby="latest">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id="latest">Newest on the board</h2>
              <Link href="/dogs" className="link inline-flex min-h-11 items-center font-semibold">
                All dogs
              </Link>
            </div>
            <PosterGrid posts={latest} />
          </section>
        )}

        <section className="mt-16" aria-labelledby="first">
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
    </>
  );
}
