# Find My Doggo

A board for lost and found dogs. Post a dog from your phone, print its poster, and hear from people nearby.
Free, with no account.

The board is a painted street wall covered in neon posters: yellow for lost, pink for found. When a dog gets home,
its poster comes down.

Made by [Lorenzo Scaturchio](https://lscaturchio.xyz). It began in 2019 as a dog-photo classifier at HackMerced;
none of that is left.

## What it does

- **Lost your dog:** a photo, what it looks like, where and when. Confirm your email and it is up. You get a private
  page with messages, sightings on a map, a poster to print, and buttons to change, close or delete the post.
- **Found a dog:** the same form with a finder's questions, then the missing dogs near there.
- **Saw a dog:** tell the owner where and when. Only the owner sees it.
- **Looking:** search near a place, by words, on a wall or a map.

Nobody's email address is shown to anyone. Messages pass through the site, and private links stand in for logins
([why](docs/adr/0004-private-links-instead-of-accounts.md)). Photos lose their hidden location before they are
saved, and maps show the area rather than the exact spot.

## Run it

Needs Node.js 22.

```bash
cd website
npm ci
npm run seed   # optional: six sample dogs
npm run dev    # http://localhost:3000
```

There is nothing to set up. The database is Postgres inside Node (PGlite) in `website/data/pg`, photos go to
`website/data/uploads`, and emails are printed in the terminal.

## Check it

From `website/`:

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, types, layering, unit tests, build |
| `npm run test:e2e` | Every journey in a real browser at phone and computer size, with accessibility checks and pictures |
| `npm run check:env` | Which settings are on and what is missing without them. `-- --production` before a deploy |
| `npm run smoke -- <url>` | Opens every public page of a running site and reads its health |

`make verify` from the root runs the first two, as CI does.

## Put it online

It is not online yet. [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) is the list, in order.

| | On your computer | Online |
| --- | --- | --- |
| Database | PGlite in a folder | Neon, `DATABASE_URL` |
| Photos | A folder | Vercel Blob, `BLOB_READ_WRITE_TOKEN` |
| Email | Printed in the terminal | Resend, `RESEND_API_KEY` and `MAIL_FROM` |
| Place search and map | OpenStreetMap | The same, or another source |

`website/scripts/lib/env-spec.mjs` lists every setting and what breaks without it.

## Limits

- Matches between lost and found posts use distance, date and size. Nothing looks at the photos.
- OpenStreetMap's free place search allows about one lookup a second. A busy site needs a paid one.
- Three reports hide a post until support looks at it. Nobody reads posts before they go up.

## Licence

GPL-3.0. See [LICENSE](LICENSE).
