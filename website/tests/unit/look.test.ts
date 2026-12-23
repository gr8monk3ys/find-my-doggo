import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { fitLine, lineWidth, posterLines } from '@/lib/lettering';

const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/app/globals.css'), 'utf8');
const colour = (name: string) => new RegExp(`--color-${name}: (#[0-9a-f]{6})`).exec(css)?.[1] ?? '';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [light = 0, dark = 0] = [luminance(colour(a)), luminance(colour(b))].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

describe('colours', () => {
  it.each([
    ['ink', 'lost', 7],
    ['ink', 'found', 7],
    ['ink', 'pavement', 7],
    ['paper', 'wall', 7],
    ['stencil', 'wall', 3],
    ['quiet', 'paper', 7],
    ['quiet', 'pavement', 4.5],
    ['alarm', 'paper', 4.5],
    ['focus', 'paper', 3],
  ])('%s on %s is at least %d to 1', (text, ground, least) => expect(contrast(text, ground)).toBeGreaterThanOrEqual(least));
});

describe('poster lettering', () => {
  it.each(['LOST', 'FOUND', 'MY DOG', 'BISCUIT', 'MO', 'MISTER WIGGLESWORTH III', 'ZOË'])('fits %s on the board', (text) => {
    const { size, width } = fitLine(text, 34);
    expect(width).toBeGreaterThanOrEqual(50);
    expect(width).toBeLessThanOrEqual(150);
    expect(size).toBeLessThanOrEqual(34);
    expect(lineWidth(text, width) * size).toBeLessThanOrEqual(100);
  });

  it('fills the line when the letters can stretch that far', () => {
    for (const text of ['LOST', 'FOUND', 'BISCUIT']) {
      const { size, width } = fitLine(text, 34);
      expect(lineWidth(text, width) * size, text).toBeGreaterThan(92);
    }
  });

  it('letters a description on up to four lines and keeps every word', () => {
    expect(posterLines('curly dog, quite dirty')).toEqual(['curly dog', 'quite', 'dirty']);
    for (const looks of ['tan', 'small tan terrier mix with one folded ear', 'a b c d e f g h i j k l m n o p q r s t u v w x']) {
      const lines = posterLines(looks);
      expect(lines.length).toBeLessThanOrEqual(4);
      expect(lines.join(' ')).toBe(looks);
    }
  });
});
