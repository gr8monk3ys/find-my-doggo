---
name: verify
description: Boots the find-my-doggo Next.js app from website/ on a local SQLite file and runs its read-only smoke script against every page, robots, sitemap and /api/health.
---

## Install and seed (from `website/`; there is no root `package.json`)

```sh
cd website
npm ci          # Node 22 + npm 10, as in CI
npm run seed    # "Seeded 6 sample listings." into data/dev.db
```

No env file is needed: without one the app uses the SQLite file, disk uploads
and stores messages without emailing them.

## Boot

```sh
npm run dev     # localhost:3000
```

## Check

```sh
npm run smoke -- http://localhost:3000
```

Expected: `ok 200` for `/`, `/dogs`, `/map`, `/report`, `/contact`,
`/robots.txt`, `/sitemap.xml` and `/api/health`, then
`health: status=ok ... database=reachable`, the feature flags (all `off`
locally except `geocoding`), and `PASS: 8 requests, all 2xx, health ok.`

The script only sends GETs. For the write paths (report, message, feedback) run
the Playwright journey instead: `make verify` from the repo root.

## Stop

Ctrl-C the dev server. `rm -rf website/data` resets the local database and uploads.
