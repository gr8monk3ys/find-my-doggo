/**
 * How wide Anybody Black's capitals are, in ems, at the ends and the middle of
 * its width axis. Between those points the font is linear, so a line can be
 * fitted on the server, with no measuring in the browser. Read from the font's
 * own metrics.
 */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,-'&!?";
const ADVANCE = {
  50: [0.38, 0.372, 0.37, 0.37, 0.251, 0.25, 0.372, 0.371, 0.187, 0.368, 0.383, 0.254, 0.605, 0.48, 0.368, 0.372, 0.368, 0.376, 0.375, 0.31, 0.372, 0.386, 0.609, 0.404, 0.399, 0.255, 0.372, 0.328, 0.371, 0.366, 0.402, 0.366, 0.365, 0.322, 0.366, 0.365, 0.1, 0.19, 0.206, 0.235, 0.146, 0.483, 0.221, 0.391],
  100: [0.787, 0.734, 0.727, 0.728, 0.607, 0.564, 0.753, 0.75, 0.35, 0.728, 0.704, 0.553, 1.006, 0.869, 0.749, 0.703, 0.749, 0.725, 0.737, 0.69, 0.754, 0.751, 1.109, 0.753, 0.77, 0.626, 0.671, 0.634, 0.688, 0.683, 0.678, 0.677, 0.684, 0.613, 0.675, 0.687, 0.263, 0.281, 0.35, 0.494, 0.212, 0.879, 0.307, 0.7],
  150: [1.195, 1.097, 1.084, 1.085, 0.962, 0.877, 1.134, 1.128, 0.513, 1.087, 1.025, 0.853, 1.408, 1.258, 1.13, 1.033, 1.13, 1.073, 1.1, 1.069, 1.137, 1.116, 1.61, 1.102, 1.143, 0.998, 0.971, 0.941, 1.005, 1.001, 0.955, 0.989, 1.003, 0.903, 0.984, 1.009, 0.425, 0.371, 0.494, 0.754, 0.278, 1.275, 0.394, 1.009],
};

/** Squeezed further than this, the holes in the letters close and a word turns into a bar. */
const NARROWEST = 58;
const WIDEST = 150;
/** Hundredths of the board's width left over for kerning, which the table leaves out. */
const SLACK = 3;

/** The width of a line in ems, at a `font-stretch` between 50 and 150. */
export function lineWidth(text: string, width: number): number {
  const [from, to] = width <= 100 ? ([50, 100] as const) : ([100, 150] as const);
  const mix = (width - from) / 50;
  // The page capitalises names, and an accent doesn't change a letter's width.
  const letters = [...text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()];
  return letters.reduce((sum, letter) => {
    const at = LETTERS.indexOf(LETTERS.includes(letter) ? letter : 'W');
    return sum + (ADVANCE[from][at] ?? 0) * (1 - mix) + (ADVANCE[to][at] ?? 0) * mix;
  }, 0);
}

/**
 * Fills a board's width with one line: as tall as allowed, stretched to reach
 * both edges, and made smaller only when even the narrowest letters are too
 * wide. `size` is in hundredths of the board's width, `width` in per cent.
 */
export function fitLine(text: string, tallest: number, narrowest = NARROWEST): { size: number; width: number } {
  const room = 100 - SLACK;
  const narrow = lineWidth(text, narrowest);
  if (narrow * tallest >= room) return { size: Math.floor((room / narrow) * 100) / 100, width: narrowest };
  let width = WIDEST;
  while (lineWidth(text, width) * tallest > room) width -= 1;
  return { size: tallest, width };
}

/**
 * Breaks a description into at most four lines of poster lettering, for a dog
 * with no photo: "curly dog, quite dirty" is CURLY DOG / QUITE / DIRTY.
 */
export function posterLines(text: string): string[] {
  const words = text.replace(/[^\p{L}\p{N}'’ -]/gu, ' ').split(/\s+/).filter(Boolean);
  for (let longest = 9; ; longest += 2) {
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last !== undefined && last.length + 1 + word.length <= longest) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    if (lines.length <= 4) return lines;
  }
}
