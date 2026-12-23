'use client';

import { useState } from 'react';
import type { FormState } from '@/app/actions';
import { invalid, Label, Problem } from '@/components/Form';
import Map from '@/components/Map';
import type { Kind, Point } from '@/lib/types';

interface Found {
  label: string;
  at: Point;
}

async function lookUp(query: string): Promise<{ places: Found[]; problem?: string }> {
  try {
    const response = await fetch(`/api/places?${query}`);
    const answer = (await response.json()) as { places?: Found[]; error?: string };
    return { places: answer.places ?? [], problem: answer.error };
  } catch {
    return { places: [], problem: 'Place search is not answering. Tap the map instead.' };
  }
}

/** Where: words people know the place by, and a pin so it can be found by distance. */
export default function PlaceField({
  state,
  label,
  look,
  start,
  onChange,
}: {
  state: FormState;
  label: string;
  look: Kind | 'seen';
  start?: { place: string; at: Point | null };
  onChange?: (place: string) => void;
}) {
  const [place, setPlace] = useState(start?.place ?? '');
  const [at, setAt] = useState<Point | null>(start?.at ?? null);
  const [options, setOptions] = useState<Found[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const name = (text: string) => {
    setPlace(text);
    onChange?.(text);
  };

  async function find() {
    if (!place.trim()) return setNote('Type a street, park or town first.');
    setBusy(true);
    const { places, problem } = await lookUp(`q=${encodeURIComponent(place)}`);
    setBusy(false);
    const [first] = places;
    if (!first) return setNote(problem ?? 'No place by that name. Add the town, or tap the map.');
    setAt(first.at);
    setOptions(places.length > 1 ? places : []);
    setNote(places.length > 1 ? 'Pick the right one, or move the pin.' : 'Move the pin if it is not quite right.');
  }

  function here() {
    if (!('geolocation' in navigator)) return setNote('This browser cannot share where you are. Tap the map instead.');
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const spot = { lat: coords.latitude, lng: coords.longitude };
        setAt(spot);
        setOptions([]);
        const { places } = await lookUp(`lat=${spot.lat}&lng=${spot.lng}`);
        setBusy(false);
        if (!place.trim() && places[0]) name(places[0].label);
        setNote('Move the pin if it is not quite right.');
      },
      () => {
        setBusy(false);
        setNote('Your phone did not share where you are. Type the place, or tap the map.');
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div>
      <Label htmlFor="place" hint="A street, park or town. We leave out house numbers and show the area, not the exact spot.">
        {label}
      </Label>
      <input
        id="place"
        name="place"
        className="field"
        value={place}
        maxLength={120}
        onChange={(event) => name(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          void find();
        }}
        {...invalid(state, 'place')}
      />
      <Problem state={state} name="place" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="button button-plain" onClick={find} disabled={busy}>
          Find on map
        </button>
        <button type="button" className="button button-plain" onClick={here} disabled={busy}>
          I am there now
        </button>
      </div>
      <p role="status" className="mt-2 min-h-7 text-base">
        {busy ? 'Looking…' : note}
      </p>
      {options.length > 0 && (
        <ul className="mb-2 grid gap-2">
          {options.map((option) => (
            <li key={option.label} className="max-w-none">
              <button
                type="button"
                className="field text-left"
                onClick={() => {
                  setAt(option.at);
                  setOptions([]);
                  setNote('Move the pin if it is not quite right.');
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="h-64 border-2 border-ink">
        <Map
          pins={at ? [{ at, look, title: 'The pin. Drag it to move it.' }] : []}
          onPick={(spot) => {
            setAt(spot);
            setNote('Pin moved.');
          }}
          picking="Map. Tap to place the pin."
        />
      </div>
      {at && (
        <>
          <input type="hidden" name="lat" value={at.lat} />
          <input type="hidden" name="lng" value={at.lng} />
        </>
      )}
    </div>
  );
}
