import { afterEach, describe, expect, it } from 'vitest';
import { sign, verify } from '@/lib/links';
import { visitor } from '@/lib/limits';
import { publicPlace, roundPoint } from '@/lib/place-text';
import { ago, clock, localInput, miles } from '@/lib/when';

describe('publicPlace', () => {
  it.each([
    ['1418 Sunset Blvd, Echo Park', 'Sunset Blvd, Echo Park'],
    ['near 1418 Sunset Blvd', 'near Sunset Blvd'],
    ['123 5th Avenue', '5th Avenue'],
    ['12B Elm St', 'Elm St'],
    ['1418 Broadway', 'Broadway'],
    // How OpenStreetMap writes an address, which people copy from a map.
    ['1418, Sunset Boulevard, Echo Park, Los Angeles', 'Sunset Boulevard, Echo Park, Los Angeles'],
    ['near 1418, Sunset Boulevard', 'near Sunset Boulevard'],
    ['1418, Broadway', 'Broadway'],
    ['near 1418 Broadway', 'near Broadway'],
    ['near 101 Freeway', 'near 101 Freeway'],
    ['at 5th and Main', 'at 5th and Main'],
    ['90026, Los Angeles', '90026, Los Angeles'],
    ['5th and Main', '5th and Main'],
    ['42nd Street', '42nd Street'],
    ['405 and Wilshire', '405 and Wilshire'],
    ['101 Freeway at Vine', '101 Freeway at Vine'],
    ['Echo Park Lake', 'Echo Park Lake'],
    ['90026', '90026'],
  ])('%s becomes %s', (typed, shown) => expect(publicPlace(typed)).toBe(shown));
});

it('rounds a pin to about 100 metres', () => {
  expect(roundPoint({ lat: 34.07823456, lng: -118.26062345 })).toEqual({ lat: 34.078, lng: -118.261 });
});

describe('time', () => {
  const now = new Date('2026-12-22T22:14:00Z');
  it.each([
    ['2026-12-22T22:13:30Z', 'just now'],
    ['2026-12-22T21:29:00Z', '45 minutes ago'],
    ['2026-12-22T21:00:00Z', '1 hour ago'],
    ['2026-12-20T20:00:00Z', '2 days ago'],
  ])('%s was %s', (then, words) => expect(ago(new Date(then), now)).toBe(words));

  it('reads on the clock of whoever wrote it', () => {
    expect(clock(now, -480)).toBe('Tue, Dec 22, 2:14 PM');
    expect(localInput(now, -480)).toBe('2026-12-22T14:14');
  });

  it('says distances the way people do', () => {
    expect([0.02, 0.84, 12.4].map(miles)).toEqual(['right here', '0.8 mi away', '12 mi away']);
  });
});

describe('private links', () => {
  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.LINK_SECRET;
  });

  it('open one thing, one way', () => {
    const key = sign('manage', 'abc');
    expect(verify('manage', 'abc', key)).toBe(true);
    expect(verify('manage', 'abd', key)).toBe(false);
    expect(verify('review', 'abc', key)).toBe(false);
    expect(verify('manage', 'abc', '')).toBe(false);
  });

  it('refuse to be made with a guessable secret on a real database', () => {
    process.env.DATABASE_URL = 'postgres://somewhere/db';
    expect(() => sign('manage', 'abc')).toThrow('LINK_SECRET');
    process.env.LINK_SECRET = 'x'.repeat(32);
    expect(sign('manage', 'abc')).toHaveLength(32);
  });
});

it('trusts the address our own proxy wrote, not the one the visitor claims', () => {
  expect(visitor(new Headers({ 'x-forwarded-for': '1.1.1.1, 9.9.9.9' }))).toBe('9.9.9.9');
  expect(visitor(new Headers({ 'x-real-ip': '8.8.8.8', 'x-forwarded-for': '1.1.1.1' }))).toBe('8.8.8.8');
});
