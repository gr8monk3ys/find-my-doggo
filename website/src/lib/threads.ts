import { db } from './db';
import { newId } from './links';
import type { Message, Sighting, Thread, ThreadSummary } from './types';
import type { SightingInput } from './validation';

type Row = Record<string, unknown>;

const toThread = (row: Row): Thread => ({
  id: row.id as string,
  postId: row.post_id as string,
  visitorName: row.visitor_name as string,
  visitorEmail: row.visitor_email as string | null,
  closed: row.closed_at !== null,
});

export async function startThread(
  postId: string,
  from: { name: string; email: string | null; body: string },
): Promise<Thread> {
  const database = await db();
  const [row] = await database.query<Row>(
    'INSERT INTO threads (id, post_id, visitor_name, visitor_email) VALUES ($1, $2, $3, $4) RETURNING *',
    [newId(16), postId, from.name, from.email],
  );
  const thread = toThread(row as Row);
  await addMessage(thread.id, false, from.body);
  return thread;
}

export async function getThread(id: string): Promise<Thread | null> {
  const [row] = await (await db()).query<Row>('SELECT * FROM threads WHERE id = $1', [id]);
  return row ? toThread(row) : null;
}

export async function addMessage(threadId: string, fromOwner: boolean, body: string): Promise<void> {
  await (await db()).query('INSERT INTO messages (thread_id, from_owner, body) VALUES ($1, $2, $3)', [
    threadId,
    fromOwner,
    body,
  ]);
}

export async function listMessages(threadId: string): Promise<Message[]> {
  const rows = await (await db()).query<Row>('SELECT * FROM messages WHERE thread_id = $1 ORDER BY id', [threadId]);
  return rows.map((row) => ({
    id: String(row.id),
    fromOwner: row.from_owner as boolean,
    body: row.body as string,
    createdAt: row.created_at as Date,
  }));
}

export async function markSeenByOwner(threadId: string): Promise<void> {
  await (await db()).query('UPDATE threads SET owner_seen_at = now() WHERE id = $1', [threadId]);
}

/** The owner has had enough of this person: nothing more can be written, by either side. */
export async function closeThread(threadId: string): Promise<void> {
  await (await db()).query('UPDATE threads SET closed_at = now() WHERE id = $1', [threadId]);
}

export async function listThreads(postId: string): Promise<ThreadSummary[]> {
  const rows = await (await db()).query<Row>(
    `SELECT t.*, last.body AS last_body, last.created_at AS last_at,
            NOT last.from_owner AND (t.owner_seen_at IS NULL OR t.owner_seen_at < last.created_at) AS unread
     FROM threads t
     JOIN LATERAL (SELECT * FROM messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) last ON true
     WHERE t.post_id = $1 ORDER BY last.created_at DESC`,
    [postId],
  );
  return rows.map((row) => ({
    ...toThread(row),
    lastBody: row.last_body as string,
    lastAt: row.last_at as Date,
    unread: row.unread as boolean,
  }));
}

export async function addSighting(postId: string, input: SightingInput): Promise<void> {
  await (await db()).query(
    'INSERT INTO sightings (id, post_id, place, lat, lng, seen_at, note) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [newId(), postId, input.place, input.at?.lat ?? null, input.at?.lng ?? null, input.seenAt, input.note],
  );
}

/** Oldest first, so the owner can read them as the way the dog went. */
export async function listSightings(postId: string): Promise<Sighting[]> {
  const rows = await (await db()).query<Row>('SELECT * FROM sightings WHERE post_id = $1 ORDER BY seen_at, created_at', [
    postId,
  ]);
  return rows.map((row) => ({
    id: row.id as string,
    place: row.place as string,
    at: typeof row.lat === 'number' && typeof row.lng === 'number' ? { lat: row.lat, lng: row.lng } : null,
    seenAt: row.seen_at as Date,
    note: row.note as string | null,
  }));
}
