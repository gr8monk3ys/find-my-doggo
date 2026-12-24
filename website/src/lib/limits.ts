import { createHash } from 'node:crypto';
import { db } from './db';

const HOUR = 60;
const DAY = 24 * HOUR;

/** How many of each thing one visitor (or one post) may do, and per how many minutes. */
export const LIMITS = {
  post: { max: 5, minutes: HOUR },
  message: { max: 20, minutes: HOUR },
  sighting: { max: 10, minutes: HOUR },
  report: { max: 10, minutes: HOUR },
  contact: { max: 5, minutes: HOUR },
  links: { max: 5, minutes: HOUR },
  place: { max: 60, minutes: HOUR },
  // Mail caps are per recipient, so nobody can use the board to flood an inbox.
  'mail-post': { max: 30, minutes: DAY },
  'mail-address': { max: 10, minutes: DAY },
  'mail-support': { max: 20, minutes: HOUR },
} as const;

/**
 * Counts one use and says whether it was allowed. Held in the database so the
 * count is shared by every server. The key is hashed: we need to recognise a
 * visitor for an hour, not to keep a list of addresses.
 */
export async function allow(action: keyof typeof LIMITS, who: string): Promise<boolean> {
  const { max, minutes } = LIMITS[action];
  const key = createHash('sha256').update(`${action}:${who}`).digest('base64url');
  const [row] = await (await db()).query<{ hits: number }>(
    `INSERT INTO limits (key, hits, reset_at) VALUES ($1, 1, now() + make_interval(mins => $2))
     ON CONFLICT (key) DO UPDATE SET
       hits     = CASE WHEN limits.reset_at <= now() THEN 1 ELSE limits.hits + 1 END,
       reset_at = CASE WHEN limits.reset_at <= now() THEN excluded.reset_at ELSE limits.reset_at END
     RETURNING hits`,
    [key, minutes],
  );
  return (row?.hits ?? 1) <= max;
}

/**
 * Who is asking. `x-real-ip` first: the platform sets it from the connection.
 * Otherwise the last hop of `x-forwarded-for`, which our proxy wrote; the first
 * hop is whatever the client claimed.
 */
export function visitor(headers: Headers): string {
  const real = headers.get('x-real-ip')?.trim();
  if (real) return real;
  const hops = (headers.get('x-forwarded-for') ?? '').split(',').map((hop) => hop.trim()).filter(Boolean);
  return hops.at(-1) ?? 'unknown';
}
