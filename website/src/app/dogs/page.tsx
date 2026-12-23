import type { Metadata } from 'next';
import Link from 'next/link';
import Lettering from '@/components/Lettering';
import Map from '@/components/Map';
import NearForm from '@/components/NearForm';
import { headline, PosterGrid } from '@/components/Poster';
import { paths } from '@/lib/links';
import { findPlaces } from '@/lib/places';
import { searchBoard } from '@/lib/posts';
import type { Kind, Point } from '@/lib/types';

export const metadata: Metadata = { title: 'Lost and found dogs' };

type Search = Record<'kind' | 'near' | 'lat' | 'lng' | 'miles' | 'q', string | undefined>;

function readPoint(search: Search): Point | null {
  const [lat, lng] = [Number(search.lat), Number(search.lng)];
  return search.lat && search.lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export default async function Board({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const kind = (['lost', 'found'] as Kind[]).find((option) => option === search.kind);
  const typed = typeof search.near === 'string' ? search.near.trim() : '';
  const places = typed ? await findPlaces(typed) : [];
  const near = readPoint(search) ?? places?.[0]?.at;
  const miles = Math.min(Math.max(Number(search.miles) || 25, 1), 200);
  const words = typeof search.q === 'string' ? search.q : '';
  const posts = await searchBoard({ kind, words, near, miles });
  const pinned = posts.filter((post) => post.at);

  const tab = (value: Kind | undefined, label: string) => {
    const query = new URLSearchParams(
      Object.entries({ ...search, kind: value }).filter((pair): pair is [string, string] => Boolean(pair[1])),
    );
    return (
      <Link
        href={`/dogs?${query}`}
        aria-current={kind === value ? 'page' : undefined}
        className={`choice ${kind === value ? 'bg-ink text-paper' : value === 'lost' ? 'bg-lost' : value === 'found' ? 'bg-found' : ''}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="wall">
      <h1 className="fit pt-2 font-normal">
        <Lettering text={kind ? `${kind} dogs` : 'Lost and found'} tallest={24} />
      </h1>

      <nav className="mt-5 grid max-w-md grid-cols-3 gap-2" aria-label="Kind of post">
        {tab(undefined, 'All')}
        {tab('lost', 'Lost')}
        {tab('found', 'Found')}
      </nav>

      <div className="page mt-4 max-w-none p-4 md:p-6">
        <NearForm full kind={kind} near={typed} words={words} distance={String(miles)} key={JSON.stringify(search)} />
      </div>

      <p role="status" className="mt-6 font-bold">
        {typed && !near
          ? places === null
            ? 'Place search is not answering, so these are not sorted by distance.'
            : `We could not find “${typed}”, so these are not sorted by distance. Try adding the town.`
          : `${posts.length} ${posts.length === 1 ? 'dog' : 'dogs'}${near ? ` within ${miles} miles, nearest first` : ', newest first'}`}
      </p>

      {pinned.length > 0 && (
        <details className="mt-4">
          <summary className="link inline-flex min-h-11 cursor-pointer items-center font-bold">
            Show them on a map
          </summary>
          <div className="mt-2 h-[60vh] border-3 border-ink text-ink">
            <Map
              pins={pinned.map((post) => ({
                at: post.at as Point,
                look: post.kind,
                title: `${headline(post)}: ${post.name ? `${post.name}, ` : ''}${post.looks}`,
                href: paths.post(post.id),
              }))}
            />
          </div>
        </details>
      )}

      {posts.length > 0 ? (
        <div className="mt-6">
          <h2 className="sr-only">Posts</h2>
          <PosterGrid posts={posts} />
        </div>
      ) : (
        <div className="mt-6 max-w-2xl">
          <p>
            {near || words || kind
              ? 'Nothing here matches. Look further away, or use fewer words: people describe the same dog differently.'
              : 'Nobody has posted yet.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/post?kind=lost" className="button">
              I lost my dog
            </Link>
            <Link href="/post?kind=found" className="button button-plain">
              I found a dog
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
