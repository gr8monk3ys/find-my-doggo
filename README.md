# Find My Doggo

A board for lost and found dogs. Post a dog from your phone, print its poster, and hear from people nearby.
Free, with no account.

**[find-my-doggo-nine.vercel.app](https://find-my-doggo-nine.vercel.app)** · [Design notes](DESIGN.md) · [Decisions](docs/adr)

[![The front page: a yellow poster reading "Lost my dog" and a pink one reading "Found a dog", stapled to a blue painted wall](docs/images/home.webp)](https://find-my-doggo-nine.vercel.app)

The board is a painted street wall covered in neon posters: yellow for lost, pink for found. When a dog gets home,
its poster comes down.

## What it does

- **Lost your dog:** a photo, what it looks like, where and when. Confirm your email and it is up. You get a private
  page with messages, sightings on a map, a poster to print, and buttons to change, close or delete the post.
- **Found a dog:** the same form with a finder's questions, then the missing dogs near there.
- **Saw a dog:** tell the owner where and when. Only the owner sees it.
- **Looking:** search near a place, by words, on a wall or a map.

The printed poster has a QR code and tear-off tabs. Print it in colour, or plain for neon paper.

## No accounts

Someone who has just lost a dog will not make an account. So there are none. Each post and each conversation has a
signed private link, sent by email, and [whoever holds the link can act on it](docs/adr/0004-private-links-instead-of-accounts.md).

That puts the work of privacy on the site:

- Nobody's email address is shown to anyone. Messages pass through the site.
- Photos are decoded and written again, which drops the location hidden in them.
- Public maps show the area, never the exact spot.
- A post leaves the board after 60 days unless its owner keeps it up, and is deleted 30 days later.

## Limits

- It went online in December 2026. The board near you may be empty.
- Matches between lost and found posts use distance, date and size. Nothing looks at the photos.
- OpenStreetMap's free place search allows about one lookup a second. A busy site needs a paid one.
- Three reports hide a post until support looks at it. Nobody reads posts before they go up.

## Run it

Needs Node.js 22. There is nothing to set up.

```bash
git clone https://github.com/gr8monk3ys/find-my-doggo
cd find-my-doggo/website
npm ci
npm run seed   # optional: six sample dogs
npm run dev    # http://localhost:3000
```

The database is Postgres inside Node (PGlite) in `website/data/pg`, photos go to `website/data/uploads`, and emails
are printed in the terminal.

To host your own copy, follow [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) in order. Three things change:

| | On your computer | Online |
| --- | --- | --- |
| Database | PGlite in a folder | Neon, `DATABASE_URL` |
| Photos | A folder | Vercel Blob, `BLOB_READ_WRITE_TOKEN` |
| Email | Printed in the terminal | Resend, `RESEND_API_KEY` and `MAIL_FROM` |

`website/scripts/lib/env-spec.mjs` lists every setting and what breaks without it.

## Check it

From `website/`:

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, types, layering, unit tests, build |
| `npm run test:e2e` | Every journey in a real browser at phone and computer size, with accessibility checks and pictures |
| `npm run check:env` | Which settings are on and what is missing without them. `-- --production` before a deploy |
| `npm run smoke -- <url>` | Opens every public page of a running site and reads its health |

`make verify` from the root runs the first two, as CI does.

## Licence

GPL-3.0. See [LICENSE](LICENSE). The sample dogs' photos are public domain or CC0, and
[credited anyway](docs/SAMPLE_PHOTOS.md).

Made by [Lorenzo Scaturchio](https://lscaturchio.xyz). It began in 2019 as a dog-photo classifier at HackMerced;
none of that is left.
