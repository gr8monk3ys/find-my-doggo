'use client';

import { useState } from 'react';

/** The phone's own share sheet, or copy the link where there is none. Says whether the link was copied. */
async function share(title: string, url: string): Promise<boolean> {
  if (navigator.share) {
    await navigator.share({ title, url }).catch(() => {});
    return false;
  }
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    window.prompt('Copy this link', url);
    return false;
  }
}

export default function Share({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="button button-plain" onClick={async () => setCopied(await share(title, url))}>
      <span role="status">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  );
}

const TABS = 6;

/** The fringe of tear-off tabs on a paper poster, doing what it does on paper: one comes away with the address on it. */
export function TearOffTabs({ title, name, url }: { title: string; name: string; url: string }) {
  const [torn, setTorn] = useState(0);
  const [copied, setCopied] = useState(false);
  const short = url.replace(/^https?:\/\//, '');
  return (
    <>
      <button
        type="button"
        className="tabs"
        onClick={async () => {
          // When the last one is gone, a new row is cut.
          setTorn(torn === TABS ? 1 : torn + 1);
          setCopied(await share(title, url));
        }}
      >
        <span className="sr-only">Tear off a tab to share this dog</span>
        {Array.from({ length: TABS }, (_, tab) => (
          // The second from the right goes first: on a real pole nobody starts at the edge.
          <span key={tab} className={`tab ${(tab * 5 + 2) % TABS < torn ? 'tab-torn' : ''}`} aria-hidden="true">
            <span>
              {name}
              <br />
              {short.slice(short.indexOf('/'))}
            </span>
          </span>
        ))}
      </button>
      <p role="status" className="pt-2 text-center text-base font-semibold text-paper">
        {copied ? 'Link copied. Paste it anywhere.' : 'Tear one off to share this dog'}
      </p>
    </>
  );
}
