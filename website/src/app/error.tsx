'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[app] page failed', error);
  }, [error]);
  return (
    <div className="page page-slim">
      <h1>This page did not load</h1>
      <p className="mt-2 mb-5">Something broke on our side. Nothing you posted is lost.</p>
      <button type="button" className="button" onClick={reset}>
        Try again
      </button>
      {error.digest && (
        <p className="mt-6 text-base text-quiet">If you write to us, give this number: {error.digest}</p>
      )}
    </div>
  );
}
