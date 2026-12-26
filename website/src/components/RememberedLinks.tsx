'use client';

import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'my-doggo-links';

interface Remembered {
  id: string;
  href: string;
  label: string;
  /** The post this is about, so deleting the post forgets it. */
  post: string;
}

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? '[]';
  } catch {
    return '[]';
  }
};

const write = (links: Remembered[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(links.slice(0, 10)));
    window.dispatchEvent(new Event(KEY));
  } catch {
    // Private windows refuse storage. The email still has the link.
  }
};

// Only our own private pages: storage is not a place to trust a URL from.
const ours = (link: Partial<Remembered> | null): link is Remembered => /^\/(manage|talk)\//.test(String(link?.href));

const parse = (raw: string): Remembered[] => {
  try {
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) ? (list as (Partial<Remembered> | null)[]).filter(ours) : [];
  } catch {
    return [];
  }
};

/** Private links opened on this phone, so they can be found again without the email. */
export function RememberLink({ id, href, label, post }: Remembered) {
  useEffect(() => {
    write([{ id, href, label, post }, ...parse(read()).filter((link) => link.id !== id)]);
  }, [id, href, label, post]);
  return null;
}

/** After a post is deleted, the links to it and its conversations lead nowhere. */
export function ForgetPost({ post }: { post: string }) {
  useEffect(() => {
    write(parse(read()).filter((link) => link.post !== post));
  }, [post]);
  return null;
}

export default function RememberedLinks() {
  const raw = useSyncExternalStore(
    (changed) => {
      window.addEventListener(KEY, changed);
      return () => window.removeEventListener(KEY, changed);
    },
    read,
    () => '[]',
  );
  const links = parse(raw);
  if (links.length === 0) return null;
  return (
    <section className="mt-10 bg-pavement p-4" aria-labelledby="yours">
      <h2 id="yours">Yours, opened on this device</h2>
      <ul className="mt-2">
        {links.map((link) => (
          <li key={link.id} className="flex flex-wrap items-center justify-between gap-x-4">
            <a href={link.href} className="link inline-flex min-h-11 items-center font-bold">
              {link.label}
            </a>
            <button
              type="button"
              className="link min-h-11 text-base"
              onClick={() => write(links.filter((other) => other.id !== link.id))}
              aria-label={`Forget ${link.label}`}
            >
              Forget
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
