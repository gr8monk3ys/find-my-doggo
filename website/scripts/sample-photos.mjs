/** Draws the pictures of the sample dogs into public/samples. Run it after changing a drawing. */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { dogPicture } from './lib/dog-picture.mjs';

const ART = {
  sample22: { coat: '#c98f4e', ears: 'folded', ear: '#a86f33', muzzle: '#ecd3ae', collar: '#c8102e', wall: '#8fb6c9' },
  sample33: { coat: '#2b2a2c', ears: 'floppy', ear: '#1c1b1d', muzzle: '#a9a7a4', wall: '#b9c79a' },
  sample44: {
    coat: '#f3ece2',
    patch: '#7b4a2a',
    ears: 'floppy',
    ear: '#7b4a2a',
    muzzle: '#fffaf2',
    collar: '#1f5fbf',
    wall: '#d9b48f',
  },
  sample55: { coat: '#f7f5f0', ears: 'folded', ear: '#e2ddd2', muzzle: '#ffffff', collar: '#2e7d4f', wall: '#7f93b8' },
  sample66: { coat: '#8d949b', ears: 'pointed', ear: '#6c737a', muzzle: '#f1f2f3', eye: '#6fb7dd', wall: '#c9a7a0' },
  sample77: { coat: '#d6a868', ears: 'pointed', ear: '#3a2c22', muzzle: '#3a2c22', collar: '#111111', wall: '#9fc4b5' },
};

await mkdir('public/samples', { recursive: true });
for (const [id, art] of Object.entries(ART)) {
  await sharp(Buffer.from(dogPicture(art)))
    .jpeg({ quality: 85 })
    .toFile(`public/samples/${id}.jpg`);
}
