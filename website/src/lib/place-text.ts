import type { Point } from './types';

const STREET = '(?:st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|ln|lane|ct|court|way|pl|place|ter|terrace|cir|circle|pkwy|parkway)';

/** "1418 Sunset Blvd", anywhere in the text. */
const NUMBER_BEFORE_STREET = new RegExp(
  `(?<![\\p{L}\\d-])\\d+[a-z]?(?:-\\d+)?\\s+(?=(?:[\\p{L}\\d.'’]+\\s+){1,4}?${STREET}\\b)`,
  'giu',
);

/** "1418 Broadway": a number first, unless it is a road's own name ("405 and Wilshire", "101 Freeway"). */
const LEADING_NUMBER = /^\s*\d+[a-z]?(?:-\d+)?\s+(?!(?:and|at|on|near|by|freeway|fwy|highway|hwy|miles?|blocks?)\b)(?=[\p{L}\d])/iu;

/**
 * What the public sees of a location. People lose dogs from their own yard, so
 * house numbers are dropped and pins are rounded to about 100 metres.
 */
export function publicPlace(text: string): string {
  const cleaned = text.replace(NUMBER_BEFORE_STREET, '').replace(LEADING_NUMBER, '').replace(/\s+/g, ' ').trim();
  return cleaned || text.trim();
}

export function roundPoint({ lat, lng }: Point): Point {
  return { lat: Math.round(lat * 1000) / 1000, lng: Math.round(lng * 1000) / 1000 };
}
