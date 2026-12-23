/** Draws the site's icons from its mark: a yellow poster with the corner turned down. `npm run icons`. */
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const mark = (inset, ground = 'none') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-inset} ${-inset} ${32 + 2 * inset} ${32 + 2 * inset}">
  <rect x="${-inset}" y="${-inset}" width="100%" height="100%" fill="${ground}"/>
  <path d="M2 2h18l10 10v18H2z" fill="#fff01f" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
  <path d="M20 2v10h10z" fill="#ff8acb" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
</svg>
`;
const png = (svg, size) => sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).png().toBuffer();

await writeFile('src/app/icon.svg', mark(0));
await writeFile('src/app/apple-icon.png', await png(mark(6, '#fff'), 180));
await writeFile('public/icon-192.png', await png(mark(0), 192));
await writeFile('public/icon-512.png', await png(mark(0), 512));
// Launchers crop a maskable icon to a circle, so the mark sits well inside it.
await writeFile('public/icon-maskable.png', await png(mark(12, '#fff'), 512));

// An .ico is a 22-byte header around a PNG: one image, 48 by 48, 32 bits.
const small = await png(mark(0), 48);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(48, 6);
header.writeUInt8(48, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(small.length, 14);
header.writeUInt32LE(22, 18);
await writeFile('src/app/favicon.ico', Buffer.concat([header, small]));
