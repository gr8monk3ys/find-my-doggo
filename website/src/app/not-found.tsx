import Link from 'next/link';
import Lettering from '@/components/Lettering';
import { Pinned } from '@/components/Poster';

export default function NotFound() {
  return (
    <div className="wall">
      <div className="mx-auto max-w-lg pt-4">
        <Pinned id="lost">
          <div className="board board-lost p-5 sm:p-7">
            <h1 className="fit mr-5 font-normal">
              <Lettering text="Lost" tallest={60} /> <Lettering text="this page" tallest={30} />
            </h1>
            <p className="mt-4">
              The dog may be home and its post deleted, or the link may be missing a piece. Copy the whole link from
              your email.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/dogs" className="button">
                Dogs on the board
              </Link>
              <Link href="/manage" className="button button-plain">
                Find my post again
              </Link>
            </div>
          </div>
        </Pinned>
      </div>
    </div>
  );
}
