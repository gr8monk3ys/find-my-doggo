import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import Lettering from '@/components/Lettering';
import { isSampleBoard } from '@/lib/db';
import { poster, reading } from '@/lib/fonts';
import { siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Find My Doggo: lost and found dogs near you', template: '%s | Find My Doggo' },
  description: 'Post a lost or found dog, print a poster, and hear from people nearby. Free, with no account.',
  // A preview full of sample dogs has no business in a search result.
  robots: isSampleBoard() ? { index: false, follow: false } : undefined,
  openGraph: { type: 'website', siteName: 'Find My Doggo' },
};

export const viewport: Viewport = { themeColor: '#fff01f' };

/** A yellow poster with its corner turned down: a dog-ear. */
function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
      <path d="M2 2h18l10 10v18H2z" fill="#fff01f" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
      <path d="M20 2v10h10z" fill="#ff8acb" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${poster.variable} ${reading.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="button sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[1100]"
        >
          Skip to the page
        </a>
        <header className="no-print">
          <nav className="wall flex min-h-16 items-center justify-between gap-4" aria-label="Main">
            <Link href="/" className="flex min-h-11 items-center gap-2 font-extrabold whitespace-nowrap">
              <Mark />
              Find My Doggo
            </Link>
            <span className="flex gap-1 sm:gap-4">
              <Link href="/dogs" className="link inline-flex min-h-11 items-center px-2 font-semibold">
                Dogs
              </Link>
              <Link href="/help" className="link inline-flex min-h-11 items-center px-2 font-semibold">
                What to do
              </Link>
            </span>
          </nav>
        </header>
        <main id="main" className="grow overflow-x-clip">
          {children}
        </main>
        <footer className="no-print wall mt-16 pb-10 text-base">
          {/* Every painted hoarding says it. */}
          <div className="fit text-stencil" aria-hidden="true">
            <Lettering text="Post no bills" tallest={16} />
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
            {[
              ['/manage', 'Find my post again'],
              ['/contact', 'Contact'],
              ['/privacy', 'Privacy'],
              ['https://github.com/gr8monk3ys/find-my-doggo', 'Source code'],
            ].map(([href, label]) => (
              <Link key={href} href={href as string} className="link inline-flex min-h-11 items-center">
                {label}
              </Link>
            ))}
            <p className="w-full pt-2">
              Dogs only. Free to use. Made by{' '}
              <a href="https://lscaturchio.xyz" className="link">
                Lorenzo Scaturchio
              </a>
              . Maps and place names © OpenStreetMap contributors.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
