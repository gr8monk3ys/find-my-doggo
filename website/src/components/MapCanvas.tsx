'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { Point } from '@/lib/types';

export interface Pin {
  at: Point;
  look: 'lost' | 'found' | 'seen';
  /** Shown in the pin: the order dogs were seen in. */
  number?: number;
  title: string;
  href?: string;
}

const TILES = process.env.NEXT_PUBLIC_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function icon({ look, number }: Pick<Pin, 'look' | 'number'>): L.DivIcon {
  const mark = document.createElement('span');
  mark.textContent = number === undefined ? '' : String(number);
  return L.divIcon({ className: `pin pin-${look}`, html: mark, iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -14] });
}

/** Leaflet needs `window`, so this file is only ever loaded in the browser (see Map.tsx). */
export default function MapCanvas({
  pins,
  onPick,
  picking,
}: {
  pins: Pin[];
  /** Given on forms: tapping the map or dragging the pin chooses a spot. */
  onPick?: (at: Point) => void;
  picking?: string;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef<L.LayerGroup>(null);
  const pick = useRef(onPick);
  const frame = useRef<() => void>(() => {});

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!holder.current) return;
    const created = L.map(holder.current, { scrollWheelZoom: false, center: [39.5, -98.35], zoom: 3 });
    L.tileLayer(TILES, {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created);
    created.attributionControl.setPrefix(false);
    created.on('click', (event) => pick.current?.({ lat: event.latlng.lat, lng: event.latlng.lng }));
    map.current = created;
    layer.current = L.layerGroup().addTo(created);
    // A map drawn inside something closed has no size until it is opened.
    const resized = new ResizeObserver(() => {
      created.invalidateSize();
      frame.current();
    });
    resized.observe(holder.current);
    return () => {
      resized.disconnect();
      created.remove();
      map.current = null;
    };
  }, []);

  // A string, so an identical list on the next render does not move the map.
  const drawn = JSON.stringify(pins);
  useEffect(() => {
    const list = JSON.parse(drawn) as Pin[];
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    for (const pin of list) {
      const marker = L.marker(pin.at, { icon: icon(pin), title: pin.title, alt: pin.title, draggable: Boolean(pick.current) });
      if (pick.current) {
        marker.on('dragend', () => {
          const { lat, lng } = marker.getLatLng();
          pick.current?.({ lat, lng });
        });
      } else {
        const popup = document.createElement(pin.href ? 'a' : 'span');
        popup.textContent = pin.title;
        if (pin.href) popup.setAttribute('href', pin.href);
        marker.bindPopup(popup);
      }
      marker.addTo(layer.current);
    }
    frame.current = () => {
      const [only] = list;
      if (list.length === 1 && only) map.current?.setView(only.at, Math.max(map.current.getZoom(), 14));
      else if (list.length > 1) {
        map.current?.fitBounds(L.latLngBounds(list.map((pin) => pin.at)), { padding: [40, 40], maxZoom: 15 });
      }
    };
    frame.current();
  }, [drawn]);

  return <div ref={holder} className="h-full w-full" role="region" aria-label={picking ?? 'Map'} />;
}
