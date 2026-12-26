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
    // The number after the street.
    ['Sunset Blvd 1418', 'Sunset Blvd'],
    ['Sunset Blvd 1418, Echo Park', 'Sunset Blvd, Echo Park'],
    ['Sunset Blvd, 1418', 'Sunset Blvd'],
    ['Sunset Blvd, 12345, Los Angeles', 'Sunset Blvd, Los Angeles'],
    ['Sunset Blvd.1418', 'Sunset Blvd.'],
    ['Sunset Blvd #1418', 'Sunset Blvd'],
    ['Sunset Blvd No. 1418', 'Sunset Blvd'],
    ['Broadway 1418', 'Broadway'],
    ['near Broadway 1418', 'near Broadway'],
    ['5th Avenue 123', '5th Avenue'],
    ['42nd Street 118-12', '42nd Street'],
    ['Pacific Coast Highway 22000', 'Pacific Coast Highway'],
    ['Highway 101 1418', 'Highway 101'],
    ['Elm St 12 and 14', 'Elm St'],
    // As Europe and Latin America write it.
    ['Hauptstraße 12', 'Hauptstraße'],
    ['Hauptstr.12a, 10115 Berlin', 'Hauptstr., Berlin'],
    ['Hauptstraße 12 a', 'Hauptstraße'],
    ['Hauptstraße 12/14, 3. Stock', 'Hauptstraße'],
    ['Straße des 17. Juni 135', 'Straße des 17. Juni'],
    ['Calle Mayor 5, 2ºB', 'Calle Mayor'],
    ['Calle Mayor, nº 5, 3º izq, Madrid', 'Calle Mayor, Madrid'],
    ['Calle Mayor 5, piso 2, puerta B', 'Calle Mayor'],
    ['Avenida 9 de Julio 1418', 'Avenida 9 de Julio'],
    ['Rua 25 de Março, 300', 'Rua 25 de Março'],
    ['Rue du 8 Mai 1945', 'Rue du 8 Mai 1945'],
    ['Rue de Rivoli 12 bis', 'Rue de Rivoli'],
    ['12 bis rue de Rivoli', 'rue de Rivoli'],
    ['Via Roma, 12', 'Via Roma'],
    ['Damrak 1-III', 'Damrak'],
    // Which flat is as private as which house.
    ['1418 Sunset Blvd Apt 4B', 'Sunset Blvd'],
    ['1418 Sunset Blvd, Unit B, Echo Park', 'Sunset Blvd, Echo Park'],
    ['Apt 4, 1418 Sunset Blvd', 'Sunset Blvd'],
    ['Elm St, 3rd floor', 'Elm St'],
    ['Elm St B12', 'Elm St'],
    ['Oak12', 'Oak'],
    ['12 near Elm St', 'near Elm St'],
    ['Rua Augusta nº1418 - Consolação', 'Rua Augusta - Consolação'],
    // Other ways to give the house away.
    ['Elm St (1418½)', 'Elm St'],
    ['Elm St １４１８', 'Elm St'],
    ['12345, Ventura Boulevard', 'Ventura Boulevard'],
    ['34.07823, -118.26062', ''],
    ['1418', ''],
    ['near 1418', ''],
    // Numbers that are names.
    ['Highway 101', 'Highway 101'],
    ['near US Highway 101', 'near US Highway 101'],
    ['Route 66', 'Route 66'],
    ['Pier 39', 'Pier 39'],
    ['Pier 39, San Francisco', 'Pier 39, San Francisco'],
    ['I-5 at Exit 12B', 'I-5 at Exit 12B'],
    ['the 405 near Wilshire', 'the 405 near Wilshire'],
    ['Wilshire and 405', 'Wilshire and 405'],
    ['Avenue 26', 'Avenue 26'],
    ['Figueroa and Avenue 26', 'Figueroa and Avenue 26'],
    ['1418 Avenue 26', 'Avenue 26'],
    ['1418 Highway 101', 'Highway 101'],
    ['Calle 8, Miami', 'Calle 8, Miami'],
    ['5th Avenue', '5th Avenue'],
    ['W 3rd St & 42nd Ave', 'W 3rd St & 42nd Ave'],
    ['2 blocks from Echo Park Lake', '2 blocks from Echo Park Lake'],
    ['7-Eleven on Sunset', '7-Eleven on Sunset'],
    ['Oxford Street, London W1D 1BS', 'Oxford Street, London W1D'],
  ])('%s becomes "%s"', (typed, shown) => expect(publicPlace(typed)).toBe(shown));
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
