import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import Lettering from '@/components/Lettering';
import { DogPhoto, headline } from '@/components/Poster';
import PrintButton from '@/components/PrintButton';
import { absolute, paths } from '@/lib/links';
import { getPublicPost } from '@/lib/posts';
import { clock } from '@/lib/when';

export const metadata: Metadata = { title: 'Print the poster', robots: { index: false } };

export default async function PosterPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paper?: string }>;
}) {
  const post = await getPublicPost((await params).id);
  if (!post || post.home) notFound();
  const white = (await searchParams).paper === 'white';
  const url = absolute(paths.post(post.id));
  const short = url.replace(/^https?:\/\//, '');
  const code = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
  const colour = post.kind === 'lost' ? 'yellow' : 'pink';

  return (
    <div className="page print:m-0 print:max-w-none print:p-0 print:shadow-none">
      <div className="no-print">
        <h1>Print the poster</h1>
        <p className="mt-2">
          Bright paper is what people notice from a car. Print the plain one on neon {colour} paper if you can, and put
          it at the busiest corners near where the dog was {post.kind === 'lost' ? 'last seen' : 'found'}. Ask before
          you put one on private property.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <PrintButton />
          <Link href={white ? paths.post(post.id) + '/poster' : '?paper=white'} className="button button-plain">
            {white ? `Show it in ${colour}` : `Plain, for ${colour} paper`}
          </Link>
        </div>
      </div>

      <div
        className={`board mx-auto mt-6 max-w-[7.7in] p-[4cqi] print:mt-0 print:flex print:h-[10.15in] print:max-w-none print:flex-col print:p-3 ${white ? 'border-4 border-ink [--board:var(--color-paper)]' : `board-${post.kind}`}`}
      >
        <Lettering text={`${headline(post)} dog`} tallest={34} />
        {/* On paper the photo takes whatever height the words leave, so it is always one sheet. */}
        <div className="mx-auto mt-3 w-[62cqi] print:flex print:min-h-0 print:w-full print:flex-1 print:justify-center print:[&>div]:h-full print:[&>div]:w-auto">
          <DogPhoto post={post} sizes="7in" priority />
        </div>
        <div className="mt-3">{post.name && <Lettering text={post.name} tallest={17} />}</div>
        <p className="mt-2 text-[5.2cqi] leading-tight font-extrabold first-letter:uppercase">{post.looks}</p>
        <div className="mt-2 flex items-end justify-between gap-4">
          <div>
            <p className="text-[3.2cqi] leading-snug font-semibold">
              {post.kind === 'lost' ? 'Last seen' : 'Found'} {clock(post.seenAt, post.utcOffset)}, {post.place}
            </p>
            {post.kind === 'lost' && post.approach !== 'friendly' && (
              <p className="mt-1 inline-block bg-ink px-2 text-[5cqi] leading-snug font-extrabold text-paper">
                Do not chase
              </p>
            )}
            <p className="mt-1 text-[3.2cqi] leading-snug font-extrabold break-all">{short}</p>
          </div>
          {/* The library draws this from our own URL; no visitor text goes into it. */}
          <div
            className="w-[17cqi] shrink-0 bg-paper p-1.5"
            role="img"
            aria-label="Code that opens this post"
            dangerouslySetInnerHTML={{ __html: code }}
          />
        </div>
        <div className="mt-3 grid grid-cols-8 border-t-2 border-dashed border-ink" aria-hidden="true">
          {Array.from({ length: 8 }, (_, tab) => (
            <span
              key={tab}
              className="flex h-[20cqi] items-center justify-center border-r-2 border-dashed border-ink py-1 text-[1.65cqi] leading-tight font-bold last:border-r-0 [writing-mode:vertical-rl]"
            >
              {/* The address breaks after the site's name, so none of it runs off the tab. */}
              <span className="max-h-full overflow-hidden wrap-anywhere">
                {headline(post)}: {post.name ?? 'dog'}
                <br />
                {short.slice(0, short.indexOf('/'))}
                <br />
                {short.slice(short.indexOf('/'))}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
