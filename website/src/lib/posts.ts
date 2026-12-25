import { db } from './db';
import { newId } from './links';
import { publicPlace } from './place-text';
import type { Kind, NearbyPost, OwnedPost, Point, PublicPost } from './types';
import type { PostInput } from './validation';

export const DAYS_ON_BOARD = 60;
/** A post marked home stays readable this long, so a shared link ends in good news. */
export const DAYS_HOME = 14;
export const MATCH_MILES = 10;

type Row = Record<string, unknown>;

const PUBLIC_COLUMNS = `p.id, p.kind, p.name, p.looks, p.size, p.wearing, p.details, p.approach, p.place, p.lat, p.lng,
  p.seen_at, p.utc_offset, p.photo_url, p.sample, p.created_at, p.home_at`;

/** Confirmed, not hidden, not stale. The one definition of "anyone may see this". */
const VISIBLE = `p.confirmed_at IS NOT NULL AND p.hidden_at IS NULL
  AND (p.home_at IS NULL OR p.home_at > now() - interval '${DAYS_HOME} days')
  AND p.expires_at > now()`;
const ON_BOARD = `${VISIBLE} AND p.home_at IS NULL`;

/** Great-circle miles from ($lat, $lng); null when the post has no pin. */
const milesFrom = (lat: string, lng: string) => `
  3958.8 * 2 * asin(least(1, sqrt(
    power(sin(radians(p.lat - ${lat}) / 2), 2) +
    cos(radians(${lat})) * cos(radians(p.lat)) * power(sin(radians(p.lng - ${lng}) / 2), 2))))`;

const point = (lat: unknown, lng: unknown): Point | null =>
  typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : null;

function toPublic(row: Row): PublicPost {
  return {
    id: row.id as string,
    kind: row.kind as Kind,
    name: row.name as string | null,
    looks: row.looks as string,
    size: row.size as PublicPost['size'],
    wearing: row.wearing as string | null,
    details: row.details as string | null,
    approach: row.approach as PublicPost['approach'],
    // Cleaned when saved too; this covers posts saved when fewer ways to write a number were known.
    place: publicPlace(row.place as string),
    at: point(row.lat, row.lng),
    seenAt: row.seen_at as Date,
    utcOffset: row.utc_offset as number,
    photoUrl: row.photo_url as string | null,
    sample: row.sample as boolean,
    createdAt: row.created_at as Date,
    home: row.home_at !== null,
  };
}

function toOwned(row: Row): OwnedPost {
  return {
    ...toPublic(row),
    email: row.email as string,
    secret: row.secret as string | null,
    confirmed: row.confirmed_at !== null,
    hidden: row.hidden_at !== null,
    expiresAt: row.expires_at as Date,
    homeAt: row.home_at as Date | null,
  };
}

export async function createPost(
  input: PostInput & { photoUrl: string | null },
  options: { confirmed: boolean },
): Promise<OwnedPost> {
  const [row] = await (await db()).query<Row>(
    `INSERT INTO posts (id, kind, name, looks, size, wearing, details, approach, secret, place, lat, lng, seen_at,
                        utc_offset, photo_url, email, confirmed_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
             CASE WHEN $17::boolean THEN now() END, now() + interval '${DAYS_ON_BOARD} days')
     RETURNING *`,
    [
      newId(),
      input.kind,
      input.name,
      input.looks,
      input.size,
      input.wearing,
      input.details,
      input.approach,
      input.secret,
      input.place,
      input.at?.lat ?? null,
      input.at?.lng ?? null,
      input.seenAt,
      input.utcOffset,
      input.photoUrl,
      input.email,
      options.confirmed,
    ],
  );
  return toOwned(row as Row);
}

export interface BoardSearch {
  kind?: Kind;
  words?: string;
  near?: Point;
  miles?: number;
  limit?: number;
  withHome?: boolean;
}

/** The board: nearest first when a place is given, newest first otherwise. */
export async function searchBoard(search: BoardSearch = {}): Promise<NearbyPost[]> {
  const params: unknown[] = [];
  const bind = (value: unknown) => `$${params.push(value)}`;
  // A dog that got home keeps its place on the front page for two weeks, as good news.
  const where = [search.withHome ? VISIBLE : ON_BOARD];
  let miles = 'NULL::double precision';

  if (search.kind) where.push(`p.kind = ${bind(search.kind)}`);

  for (const word of (search.words ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 6)) {
    const pattern = bind(`%${word.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where.push(`concat_ws(' ', p.name, p.looks, p.size, p.wearing, p.details, p.place) ILIKE ${pattern}`);
  }

  if (search.near) {
    miles = milesFrom(`${bind(search.near.lat)}::double precision`, `${bind(search.near.lng)}::double precision`);
    where.push(`p.lat IS NOT NULL`, `${miles} <= ${bind(search.miles ?? 25)}::double precision`);
  }

  const rows = await (await db()).query<Row>(
    `SELECT ${PUBLIC_COLUMNS}, ${miles} AS miles FROM posts p
     WHERE ${where.join(' AND ')}
     ORDER BY miles ASC NULLS LAST, p.seen_at DESC
     LIMIT ${bind(Math.min(search.limit ?? 60, 200))}`,
    params,
  );
  return rows.map((row) => ({ ...toPublic(row), miles: row.miles as number | null }));
}

/** Posts of the other kind near this one: a found dog may be somebody's lost dog. */
export async function possibleMatches(post: PublicPost, limit = 6): Promise<NearbyPost[]> {
  if (!post.at || post.home) return [];
  const nearby = await searchBoard({ kind: otherKind(post.kind), near: post.at, miles: MATCH_MILES, limit: 50 });
  const compatible = nearby.filter((other) => {
    if (post.size && other.size && post.size !== other.size) return false;
    // A dog cannot have been found before it was lost; allow a day of confusion.
    const [lost, found] = post.kind === 'lost' ? [post, other] : [other, post];
    return found.seenAt.getTime() > lost.seenAt.getTime() - 24 * 60 * 60 * 1000;
  });
  return compatible.slice(0, limit);
}

export const otherKind = (kind: Kind): Kind => (kind === 'lost' ? 'found' : 'lost');

export async function getPublicPost(id: string): Promise<PublicPost | null> {
  const [row] = await (await db()).query<Row>(`SELECT ${PUBLIC_COLUMNS} FROM posts p WHERE p.id = $1 AND ${VISIBLE}`, [id]);
  return row ? toPublic(row) : null;
}

export async function getOwnedPost(id: string): Promise<OwnedPost | null> {
  const [row] = await (await db()).query<Row>('SELECT * FROM posts p WHERE p.id = $1', [id]);
  return row ? toOwned(row) : null;
}

/** Puts a post on the board. True only the first time, so its emails go out once. */
export async function confirmPost(id: string): Promise<boolean> {
  const rows = await (await db()).query(
    `UPDATE posts SET confirmed_at = now(), expires_at = now() + interval '${DAYS_ON_BOARD} days'
     WHERE id = $1 AND confirmed_at IS NULL RETURNING id`,
    [id],
  );
  return rows.length === 1;
}

export async function changeUnconfirmedEmail(id: string, email: string): Promise<boolean> {
  const rows = await (await db()).query(
    'UPDATE posts SET email = $2 WHERE id = $1 AND confirmed_at IS NULL RETURNING id',
    [id, email],
  );
  return rows.length === 1;
}

/** `photoUrl` undefined keeps the current photo. */
export async function updatePost(id: string, input: Omit<PostInput, 'email' | 'kind'>, photoUrl?: string): Promise<void> {
  await (await db()).query(
    `UPDATE posts SET name = $2, looks = $3, size = $4, wearing = $5, details = $6, approach = $7, secret = $8,
                      place = $9, lat = $10, lng = $11, seen_at = $12, utc_offset = $13,
                      photo_url = coalesce($14, photo_url)
     WHERE id = $1`,
    [
      id,
      input.name,
      input.looks,
      input.size,
      input.wearing,
      input.details,
      input.approach,
      input.secret,
      input.place,
      input.at?.lat ?? null,
      input.at?.lng ?? null,
      input.seenAt,
      input.utcOffset,
      photoUrl ?? null,
    ],
  );
}

export async function setHome(id: string, home: boolean): Promise<void> {
  await (await db()).query(`UPDATE posts SET home_at = CASE WHEN $2::boolean THEN now() END WHERE id = $1`, [id, home]);
}

export async function renewPost(id: string): Promise<void> {
  await (await db()).query(
    `UPDATE posts SET expires_at = now() + interval '${DAYS_ON_BOARD} days', reminded_at = NULL WHERE id = $1`,
    [id],
  );
}

/** Deletes a post with its conversations and sightings; returns its photo to delete too. */
export async function deletePost(id: string): Promise<{ photoUrl: string | null } | null> {
  const [row] = await (await db()).query<Row>('DELETE FROM posts WHERE id = $1 RETURNING photo_url', [id]);
  return row ? { photoUrl: row.photo_url as string | null } : null;
}

/** Posts an address can still open, for "send me my link again". */
export async function postsByEmail(email: string): Promise<OwnedPost[]> {
  const rows = await (await db()).query<Row>('SELECT * FROM posts p WHERE p.email = $1 ORDER BY p.created_at DESC LIMIT 10', [
    email,
  ]);
  return rows.map(toOwned);
}

/** Reports from different people that hide a post until someone reviews it. */
export const REPORTS_TO_HIDE = 3;

/**
 * Records one person's report. Three different people hide the post until it is
 * reviewed; once reviewed and kept, reports still arrive but no longer hide it.
 */
export async function reportPost(
  id: string,
  report: { reporter: string; reason: string; note: string | null },
): Promise<{ total: number; hidden: boolean }> {
  const database = await db();
  await database.query(
    'INSERT INTO reports (post_id, reporter, reason, note) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
    [id, report.reporter, report.reason, report.note],
  );
  const [count] = await database.query<{ n: number }>('SELECT count(*)::int AS n FROM reports WHERE post_id = $1', [id]);
  const total = count?.n ?? 0;
  if (total >= REPORTS_TO_HIDE) {
    await database.query('UPDATE posts SET hidden_at = now() WHERE id = $1 AND hidden_at IS NULL AND reviewed_at IS NULL', [id]);
  }
  const post = await getOwnedPost(id);
  return { total, hidden: post?.hidden ?? false };
}

export async function listReports(id: string): Promise<{ reason: string; note: string | null; createdAt: Date }[]> {
  const rows = await (await db()).query<Row>(
    'SELECT reason, note, created_at FROM reports WHERE post_id = $1 ORDER BY created_at',
    [id],
  );
  return rows.map((row) => ({
    reason: row.reason as string,
    note: row.note as string | null,
    createdAt: row.created_at as Date,
  }));
}

export async function keepPost(id: string): Promise<void> {
  await (await db()).query('UPDATE posts SET hidden_at = NULL, reviewed_at = now() WHERE id = $1', [id]);
}

/** Every page a search engine may list. Sample posts never are. */
export async function listForSitemap(): Promise<{ id: string; createdAt: Date }[]> {
  const rows = await (await db()).query<Row>(
    `SELECT p.id, p.created_at FROM posts p WHERE ${ON_BOARD} AND NOT p.sample ORDER BY p.created_at DESC LIMIT 5000`,
  );
  return rows.map((row) => ({ id: row.id as string, createdAt: row.created_at as Date }));
}

export interface DailyWork {
  toRemind: OwnedPost[];
  photosToDelete: string[];
  deleted: number;
}

/**
 * Once a day: find posts about to leave the board, and delete what we no
 * longer need. Unconfirmed after 2 days, home after 14, or 30 days off the board.
 */
export async function dailyWork(): Promise<DailyWork> {
  const database = await db();
  const remind = await database.query<Row>(
    `UPDATE posts p SET reminded_at = now()
     WHERE ${ON_BOARD} AND p.reminded_at IS NULL AND p.expires_at < now() + interval '7 days' AND NOT p.sample
     RETURNING *`,
  );
  const deleted = await database.query<Row>(
    `DELETE FROM posts p WHERE
       (p.confirmed_at IS NULL AND p.created_at < now() - interval '2 days')
       OR p.home_at < now() - interval '${DAYS_HOME} days'
       OR p.expires_at < now() - interval '30 days'
     RETURNING photo_url`,
  );
  await database.query('DELETE FROM limits WHERE reset_at < now()');
  await database.query(`DELETE FROM place_cache WHERE created_at < now() - interval '90 days'`);
  await database.query(`DELETE FROM contacts WHERE created_at < now() - interval '180 days'`);
  return {
    toRemind: remind.map(toOwned),
    photosToDelete: deleted.map((row) => row.photo_url).filter((url): url is string => typeof url === 'string'),
    deleted: deleted.length,
  };
}
