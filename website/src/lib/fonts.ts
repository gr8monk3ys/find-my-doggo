import localFont from 'next/font/local';

/**
 * Both fonts are files from npm, so a build never downloads one.
 * Anybody letters the boards: its width axis (50 to 150) is what lets a name
 * fill the line. Atkinson Hyperlegible Next, drawn for low vision, is for
 * everything people read.
 */
export const poster = localFont({
  src: '../../node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2',
  weight: '100 900',
  display: 'block',
  variable: '--font-anybody',
  declarations: [{ prop: 'font-stretch', value: '50% 150%' }],
  fallback: ['Impact', 'Arial Narrow', 'sans-serif'],
  adjustFontFallback: false,
});

export const reading = localFont({
  src: '../../node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-atkinson',
  fallback: ['Verdana', 'sans-serif'],
});
