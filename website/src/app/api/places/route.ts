import { NextResponse } from 'next/server';
import { allow, visitor } from '@/lib/limits';
import { describePoint, findPlaces } from '@/lib/places';

export const dynamic = 'force-dynamic';

/** `?q=echo park` finds places; `?lat=..&lng=..` names a spot. */
export async function GET(request: Request) {
  if (!(await allow('place', visitor(request.headers)))) {
    return NextResponse.json({ error: 'Too many lookups. Tap the map instead.' }, { status: 429 });
  }
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  if (params.has('lat') && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    const place = await describePoint({ lat, lng });
    return NextResponse.json({ places: place ? [place] : [] });
  }
  const places = await findPlaces(params.get('q') ?? '');
  if (places === null) {
    return NextResponse.json({ error: 'Place search is not answering. Tap the map instead.' }, { status: 502 });
  }
  return NextResponse.json({ places });
}
