'use client';

import dynamic from 'next/dynamic';

const Map = dynamic(() => import('./MapCanvas'), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center">Loading the map…</p>,
});

export default Map;
