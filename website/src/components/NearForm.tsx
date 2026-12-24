'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Kind } from '@/lib/types';

/** Search by place. Works as a plain form; the location button needs the browser's help. */
export default function NearForm({
  kind,
  near = '',
  words,
  distance = '25',
  full = false,
}: {
  kind?: Kind;
  near?: string;
  words?: string;
  distance?: string;
  /** Show the word search and distance too. */
  full?: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState('');

  function here(form: HTMLFormElement | null) {
    if (!('geolocation' in navigator)) return setNote('This browser cannot share where you are. Type a place instead.');
    setNote('Finding you…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const query = new URLSearchParams([...new FormData(form ?? undefined)].map(([k, v]) => [k, String(v)]));
        query.delete('near');
        // About 100 metres: enough to search by, and no more than that in the address bar.
        query.set('lat', coords.latitude.toFixed(3));
        query.set('lng', coords.longitude.toFixed(3));
        setNote('');
        router.push(`/dogs?${query}`);
      },
      () => setNote('Your phone did not share where you are. Type a place instead.'),
      { timeout: 10_000 },
    );
  }

  return (
    <form action="/dogs" className="grid gap-3">
      {kind && <input type="hidden" name="kind" value={kind} />}
      <div className={full ? 'grid grid-cols-[2fr_3fr] gap-3 md:grid-cols-[2fr_1fr_2fr]' : ''}>
        <div className="max-md:col-span-2">
          <label htmlFor="near-place" className="mb-1 block font-bold">
            Near
          </label>
          <input id="near-place" name="near" className="field" defaultValue={near} placeholder="Street, park or town" />
        </div>
        {full && (
          <>
            <div>
              <label htmlFor="miles" className="mb-1 block font-bold">
                Within
              </label>
              <select id="miles" name="miles" className="field" defaultValue={distance}>
                {['2', '5', '10', '25', '50', '100'].map((option) => (
                  <option key={option} value={option}>
                    {option} miles
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="q" className="mb-1 block font-bold">
                Looks like
              </label>
              <input id="q" name="q" className="field" defaultValue={words} placeholder="Brown terrier" />
            </div>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="button">
          Show dogs
        </button>
        <button type="button" className="button button-plain" onClick={(event) => here(event.currentTarget.form)}>
          Use where I am
        </button>
      </div>
      <p role="status" className="text-base empty:hidden">
        {note}
      </p>
    </form>
  );
}
