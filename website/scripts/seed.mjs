/**
 * Fills the local board with sample dogs so a fresh checkout has something to
 * look at. Every one is marked as a sample on the page, drawn rather than
 * photographed, and kept out of a hosted database. Run it with the site
 * stopped: the local database allows one program at a time.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import sharp from 'sharp';
import { SCHEMA } from '../src/lib/schema.ts';
import { dogPicture } from './lib/dog-picture.mjs';

const folder = process.env.DATABASE_URL?.trim() || './data/pg';
if (/^postgres(ql)?:/.test(folder)) {
  console.error('DATABASE_URL is a hosted database. Sample dogs only go on a local one.');
  process.exit(1);
}

const HOUR = 3_600_000;
const DOGS = [
  {
    id: 'sample22', kind: 'lost', name: 'Biscuit', looks: 'small tan terrier mix with one folded ear', size: 'small',
    wearing: 'Red collar, no tag', details: 'Slipped out of the gate when the mail came. Knows the lake path well.',
    approach: 'shy', secret: 'A white patch under his chin', place: 'Echo Park Lake, Los Angeles', lat: 34.073, lng: -118.26,
    hours: 3, art: { coat: '#c98f4e', ears: 'folded', ear: '#a86f33', muzzle: '#ecd3ae', collar: '#c8102e', wall: '#8fb6c9' },
  },
  {
    id: 'sample33', kind: 'lost', name: 'Oso', looks: 'big black dog with a grey muzzle', size: 'large',
    wearing: 'Nothing', details: 'He is old and slow and a little deaf. He may be lying under something.',
    approach: 'friendly', secret: null, place: 'Elysian Park, Los Angeles', lat: 34.082, lng: -118.241,
    hours: 26, art: { coat: '#2b2a2c', ears: 'floppy', ear: '#1c1b1d', muzzle: '#a9a7a4', wall: '#b9c79a' },
  },
  {
    id: 'sample44', kind: 'found', name: null, looks: 'brown and white spotted dog, short hair', size: 'medium',
    wearing: 'Blue harness', details: 'In our yard and eating well. We will ask you to describe the harness.',
    approach: 'friendly', secret: 'What is written inside the harness', place: 'Silver Lake Meadow, Los Angeles', lat: 34.101, lng: -118.264,
    hours: 7, art: { coat: '#f3ece2', patch: '#7b4a2a', ears: 'floppy', ear: '#7b4a2a', muzzle: '#fffaf2', collar: '#1f5fbf', wall: '#d9b48f' },
  },
  {
    id: 'sample55', kind: 'lost', name: 'Miss Pickles', looks: 'white fluffy dog, just groomed', size: 'small',
    wearing: 'Green bandana', details: null, approach: 'shy', secret: null, place: 'Los Feliz Blvd, Los Angeles', lat: 34.109, lng: -118.287,
    hours: 50, art: { coat: '#f7f5f0', ears: 'folded', ear: '#e2ddd2', muzzle: '#ffffff', collar: '#2e7d4f', wall: '#7f93b8' },
  },
  {
    id: 'sample66', kind: 'found', name: null, looks: 'grey dog with pointed ears and blue eyes', size: 'large',
    wearing: 'No collar', details: 'Seen walking along the river path for two days before we could catch her.',
    approach: 'shy', secret: 'Something about one of her paws', place: 'Glendale Blvd, Los Angeles', lat: 34.117, lng: -118.262,
    hours: 30, art: { coat: '#8d949b', ears: 'pointed', ear: '#6c737a', muzzle: '#f1f2f3', eye: '#6fb7dd', wall: '#c9a7a0' },
  },
  {
    id: 'sample77', kind: 'lost', name: 'Tuco', looks: 'tan dog with a black mask', size: 'medium',
    wearing: 'Black collar with a bell', details: 'Ran from the fireworks.', approach: 'friendly', secret: null,
    place: 'Highland Park, Los Angeles', lat: 34.111, lng: -118.192, hours: 100, home: true,
    art: { coat: '#d6a868', ears: 'pointed', ear: '#3a2c22', muzzle: '#3a2c22', collar: '#111111', wall: '#9fc4b5' },
  },
];

const uploads = path.resolve(process.env.UPLOADS_DIR ?? './data/uploads');
await mkdir(uploads, { recursive: true });
await mkdir(path.dirname(path.resolve(folder)), { recursive: true });

const db = await PGlite.create(folder);
await db.exec(SCHEMA);
await db.query('DELETE FROM posts WHERE sample');

for (const [index, dog] of DOGS.entries()) {
  const photo = `00000000-0000-4000-8000-00000000000${index + 1}.jpg`;
  await writeFile(path.join(uploads, photo), await sharp(Buffer.from(dogPicture(dog.art))).jpeg({ quality: 85 }).toBuffer());
  const seen = new Date(Date.now() - dog.hours * HOUR);
  await db.query(
    `INSERT INTO posts (id, kind, name, looks, size, wearing, details, approach, secret, place, lat, lng, seen_at, utc_offset,
                        photo_url, email, sample, created_at, confirmed_at, home_at, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,-480,$14,'sample@example.com',true,$13,$13,$15, now() + interval '60 days')`,
    [dog.id, dog.kind, dog.name, dog.looks, dog.size, dog.wearing, dog.details, dog.approach, dog.secret, dog.place, dog.lat, dog.lng,
      seen, `/uploads/${photo}`, dog.home ? new Date() : null],
  );
}
await db.close();
console.log(`Put ${DOGS.length} sample dogs on the local board.`);
