'use client';

import { useState } from 'react';

/** The phone's own share sheet, or copy the link where there is none. */
export default function Share({ title, url }: { title: string; url: string }) {
  const [label, setLabel] = useState('Share');

  async function share() {
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setLabel('Link copied');
    } catch {
      window.prompt('Copy this link', url);
    }
  }

  return (
    <button type="button" className="button button-plain" onClick={share}>
      <span role="status">{label}</span>
    </button>
  );
}
