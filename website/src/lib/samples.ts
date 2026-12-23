import type { Db } from './db';

/**
 * Sample dogs, so a fresh checkout or a private preview has a board to look
 * at. Every one says on its page that it is not a real dog, and `db.ts` and
 * the seed script both refuse to put them in a hosted database. Where each
 * photo comes from is in docs/SAMPLE_PHOTOS.md.
 */
const DOGS = [
  {
    id: 'sample22',
    kind: 'lost',
    name: 'Biscuit',
    looks: 'small white terrier with a tan face',
    size: 'small',
    wearing: 'Black collar with a brass tag',
    details: 'Slipped out of the gate when the mail came. Knows the lake path well.',
    approach: 'shy',
    secret: 'What is written on his tag',
    place: 'Echo Park Lake, Los Angeles',
    lat: 34.073,
    lng: -118.26,
    hours: 3,
  },
  {
    id: 'sample33',
    kind: 'lost',
    name: 'Oso',
    looks: 'big black dog with a shiny coat',
    size: 'large',
    wearing: 'Green collar, white tag',
    details: 'He goes to anybody with food. He will look up at you and wait.',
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
    looks: 'dark brindle dog with a white face',
    size: 'medium',
    wearing: 'No collar',
    details: 'In our yard and eating well. We will ask you about one of the ears.',
    approach: 'friendly',
    secret: 'A nick in one ear',
    place: 'Silver Lake Meadow, Los Angeles',
    lat: 34.101,
    lng: -118.264,
    hours: 7,
  },
  {
    id: 'sample55',
    kind: 'lost',
    name: 'Miss Pickles',
    looks: 'little scruffy terrier, one ear up',
    size: 'small',
    wearing: 'Nothing',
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
    looks: 'black and white husky with blue eyes',
    size: 'large',
    wearing: 'Dark leather collar, no tag',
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
    looks: 'tan boxer with a white stripe',
    size: 'medium',
    wearing: 'Thin black collar',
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
