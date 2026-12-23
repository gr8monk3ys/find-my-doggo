import { db } from './db';
import { features } from './features';
import { roundPoint } from './place-text';
import type { Point } from './types';

export interface Place {
  label: string;
  at: Point;
}

const TIMEOUT_MS = 6000;

/**
 * Place lookup through Nominatim (OpenStreetMap). Its public server allows
 * about one request a second for the whole site and no search-as-you-type, so
 * lookups happen on a button press and answers are kept for 90 days.
 */
const baseUrl = () => (process.env.GEOCODER_URL?.trim() || 'https://nominatim.openstreetmap.org').replace(/\/(search)?$/, '');
const userAgent = () => process.env.GEOCODER_USER_AGENT?.trim() || 'find-my-doggo (https://github.com/gr8monk3ys/find-my-doggo)';

async function ask(path: string): Promise<unknown> {
  if (!features().placeLookup) return null;
  try {
    const response = await fetch(`${baseUrl()}${path}`, {
      headers: { 'User-Agent': userAgent(), Accept: 'application/json', 'Accept-Language': 'en' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

async function cached(query: string, look: () => Promise<Place[] | null>): Promise<Place[] | null> {
  const database = await db();
  const [hit] = await database.query<{ answer: string }>('SELECT answer FROM place_cache WHERE query = $1', [query]);
  if (hit) return JSON.parse(hit.answer) as Place[];
  const answer = await look();
  if (answer) {
    await database.query(
      'INSERT INTO place_cache (query, answer) VALUES ($1, $2) ON CONFLICT (query) DO UPDATE SET answer = excluded.answer, created_at = now()',
      [query, JSON.stringify(answer)],
    );
  }
  return answer;
}

/** Up to four places for what someone typed. Null means the lookup itself failed. */
export function findPlaces(text: string): Promise<Place[] | null> {
  const query = text.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
  if (!query) return Promise.resolve([]);
  return cached(query, async () => {
    const answer = await ask(`/search?format=jsonv2&limit=4&q=${encodeURIComponent(query)}`);
    return Array.isArray(answer) ? answer.flatMap(toPlace) : null;
  });
}

/** Words for a spot on the map: "Sunset Boulevard, Echo Park". */
export async function describePoint(point: Point): Promise<Place | null> {
  const { lat, lng } = roundPoint(point);
  const places = await cached(`@${lat},${lng}`, async () => {
    const answer = await ask(`/reverse?format=jsonv2&zoom=17&lat=${lat}&lon=${lng}`);
    if (!answer || typeof answer !== 'object') return null;
    const address = (answer as { address?: Record<string, string> }).address ?? {};
    const label = [
      address.park ?? address.road,
      address.neighbourhood ?? address.suburb,
      address.city ?? address.town ?? address.village,
    ]
      .filter(Boolean)
      .slice(0, 2)
      .join(', ');
    return label ? [{ label, at: { lat, lng } }] : [];
  });
  return places?.[0] ?? null;
}

function toPlace(raw: unknown): Place[] {
  const { lat, lon, display_name: name } = (raw ?? {}) as Record<string, unknown>;
  const at = { lat: Number(lat), lng: Number(lon) };
  const inRange = Math.abs(at.lat) <= 90 && Math.abs(at.lng) <= 180;
  if (!inRange || typeof name !== 'string' || !name) return [];
  return [{ label: name.split(', ').slice(0, 4).join(', '), at }];
}
