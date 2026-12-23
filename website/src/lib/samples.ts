import type { Db } from './db';

/**
 * Sample dogs, so a fresh checkout or a private preview has a board to look
 * at. Every one says on its page that it is not a real dog, and `db.ts` and
 * the seed script both refuse to put them in a hosted database. The pictures
 * are drawn by `scripts/sample-photos.mjs`.
 */
const DOGS = [
  {
    id: 'sample22',
    kind: 'lost',
    name: 'Biscuit',
    looks: 'small tan terrier mix with one folded ear',
    size: 'small',
    wearing: 'Red collar, no tag',
    details: 'Slipped out of the gate when the mail came. Knows the lake path well.',
    approach: 'shy',
    secret: 'A white patch under his chin',
    place: 'Echo Park Lake, Los Angeles',
    lat: 34.073,
    lng: -118.26,
    hours: 3,
  },
  {
    id: 'sample33',
    kind: 'lost',
    name: 'Oso',
    looks: 'big black dog with a grey muzzle',
    size: 'large',
    wearing: 'Nothing',
    details: 'He is old and slow and a little deaf. He may be lying under something.',
    approach: 'friendly',
    secret: null,
    place: 'Elysian Park, Los Angeles',
    lat: 34.082,
    lng: -118.241,
    hours: 26,
  },
  {
    id: 'sample44',
    kind: 'found',
    name: null,
    looks: 'brown and white spotted dog, short hair',
    size: 'medium',
    wearing: 'Blue harness',
    details: 'In our yard and eating well. We will ask you to describe the harness.',
    approach: 'friendly',
    secret: 'What is written inside the harness',
    place: 'Silver Lake Meadow, Los Angeles',
    lat: 34.101,
    lng: -118.264,
    hours: 7,
  },
  {
    id: 'sample55',
    kind: 'lost',
    name: 'Miss Pickles',
    looks: 'white fluffy dog, just groomed',
    size: 'small',
    wearing: 'Green bandana',
    details: null,
    approach: 'shy',
    secret: null,
    place: 'Los Feliz Blvd, Los Angeles',
    lat: 34.109,
    lng: -118.287,
    hours: 50,
  },
  {
    id: 'sample66',
    kind: 'found',
    name: null,
    looks: 'grey dog with pointed ears and blue eyes',
    size: 'large',
    wearing: 'No collar',
    details: 'Seen walking along the river path for two days before we could catch her.',
    approach: 'shy',
    secret: 'Something about one of her paws',
    place: 'Glendale Blvd, Los Angeles',
    lat: 34.117,
    lng: -118.262,
    hours: 30,
  },
  {
    id: 'sample77',
    kind: 'lost',
    name: 'Tuco',
    looks: 'tan dog with a black mask',
    size: 'medium',
    wearing: 'Black collar with a bell',
    details: 'Ran from the fireworks.',
    approach: 'friendly',
    secret: null,
    place: 'Highland Park, Los Angeles',
    lat: 34.111,
    lng: -118.192,
    hours: 100,
    home: true,
  },
];

const HOUR = 3_600_000;

export async function fillWithSamples(db: Pick<Db, 'query'>): Promise<number> {
  await db.query('DELETE FROM posts WHERE sample');
  for (const dog of DOGS) {
    await db.query(
      `INSERT INTO posts (id, kind, name, looks, size, wearing, details, approach, secret, place, lat, lng, seen_at, utc_offset,
                          photo_url, email, sample, created_at, confirmed_at, home_at, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,-480,$14,'sample@example.com',true,$13,$13,$15, now() + interval '60 days')`,
      [
        dog.id,
        dog.kind,
        dog.name,
        dog.looks,
        dog.size,
        dog.wearing,
        dog.details,
        dog.approach,
        dog.secret,
        dog.place,
        dog.lat,
        dog.lng,
        new Date(Date.now() - dog.hours * HOUR),
        `/samples/${dog.id}.jpg`,
        dog.home ? new Date() : null,
      ],
    );
  }
  return DOGS.length;
}
