---
name: verify
description: Runs Find My Doggo from website/ on the built-in database with sample dogs, and opens every public page plus /api/health.
---

```sh
cd website
npm ci          # Node 22, as in CI
npm run seed    # "Put 6 sample dogs on the local board." Stop the site first: the local database allows one program.
npm run dev     # localhost:3000, no settings needed
npm run smoke -- http://localhost:3000   # ends in PASS
```

The smoke script only reads. Posting, confirming, messaging and closing are covered by `npm run test:e2e`, which also
puts pictures of every page in `test-results/pictures` (the `pictures` artifact in CI).

`rm -rf website/data` empties the local board.
