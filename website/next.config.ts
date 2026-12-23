import type { NextConfig } from 'next';

/** Map pictures come from OpenStreetMap unless NEXT_PUBLIC_TILE_URL names another source. */
const TILES = new URL(process.env.NEXT_PUBLIC_TILE_URL || 'https://tile.openstreetmap.org/').origin;
const PHOTOS = '*.public.blob.vercel-storage.com';

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  `img-src 'self' data: blob: ${TILES} https://${PHOTOS}`,
  // Next's streaming runtime and Leaflet both write inline styles.
  "style-src 'self' 'unsafe-inline'",
  // Next's App Router bootstraps hydration from inline scripts; its dev server also evaluates them.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "connect-src 'self'",
].join('; ');

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  // Private links must not leak: nothing past the origin is sent to another site.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
];

const nextConfig: NextConfig = {
  images: {
    // Photos uploaded once Vercel Blob is set up.
    remotePatterns: [{ protocol: 'https', hostname: PHOTOS, pathname: '/**' }],
  },
  // A photo is shrunk on the phone first; this leaves room for one that could not be.
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
  // PGlite finds its WebAssembly next to its own files, which bundling would move.
  serverExternalPackages: ['@electric-sql/pglite'],
  outputFileTracingIncludes: {
    '/**/opengraph-image*': ['node_modules/@fontsource/anybody/files/anybody-latin-900-normal.woff', 'public/samples/*.jpg'],
  },
  // Next 16 otherwise writes AGENTS.md/CLAUDE.md into website/ on every dev start.
  agentRules: false,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  async redirects() {
    // The old site's addresses.
    return [
      { source: '/report', destination: '/post', permanent: true },
      { source: '/map', destination: '/dogs', permanent: true },
    ];
  },
};

export default nextConfig;
