import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page pt-6">
      <h1>This page is not here</h1>
      <p className="mt-2 mb-5">The dog may be home and its post deleted, or the link may be missing a piece. Copy the whole link from your email.</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/dogs" className="button">
          Dogs on the board
        </Link>
        <Link href="/manage" className="button button-plain">
          Find my post again
        </Link>
      </div>
    </div>
  );
}
