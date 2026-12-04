# find-my-doggo

A lost-and-found dog noticeboard with no accounts: Next.js 16 App Router, React 19, TypeScript,
Tailwind v4, zod 4, Leaflet + react-leaflet, `@libsql/client` (SQLite file locally, Turso in
production), `@vercel/blob` for photos, Resend for enquiry emails. The app lives in `website/`;
there is no root `package.json`. npm, Node 22 (`engines` + `packageManager` in
`website/package.json`; CI runs the same). Public repo: everything committed here is public.

## How we work

`.claude/settings.json` loads four plugins from the `lorenzos-claude-code`
marketplace (gr8monk3ys/skills), in every clone and every cloud session. Use
them every time, not only when one happens to trigger:

- **Matt Pocock's skills** (`mattpocock-skills`) for the engineering process:
  `grilling` before building something new, `tdd` for any behaviour change,
  `diagnosing-bugs` for bugs, `code-review` before calling work done and `pr`
  for the PR body. Prefer them over overlapping skills from other plugins.
- **Impeccable** for any UI, layout, styling or on-screen copy: run
  `/impeccable critique` or `/impeccable audit` on it before you're done.
- **Ponytail** is always on: the simplest code that works, no unrequested
  abstractions or dependencies. Run `ponytail-review` on the diff before
  opening a PR and cut what the task didn't need.
- **Plan first:** anything bigger than a quick fix starts as a one-page plan
  in `docs/plans/` (skill `plan-first`), then a fresh context builds from it.
- **Prove it:** a failing test first, `./scripts/verify` green, and the change
  seen running, with desktop and phone screenshots for UI (skill `prove-it`).
  Set up what is missing yourself; stop only for a credential, API key or device.
- **Merging:** a green PR merges itself through the merge gate once
  `./scripts/verify` is green and the Claude review passed its head. Register
  the repo in orchestrator's `repos.yml` with `allow_reviewed: true`. Never arm
  GitHub's own auto-merge.
- **Point of view:** `DESIGN.md` says what the UI looks like and what it
  refuses to look like; read it before styling anything.
- **Secrets:** `.claude/settings.json` denies reading `.env` files and keys
  (examples and templates stay readable). Ask for a value; never work around
  the rule with a shell command.
- **Personal notes** go in `CLAUDE.local.md` (gitignored).
- **Tests:** `./scripts/verify` is the fast gate (CI's check job minus
  `next build`: `npm ci`, lint, design check, typecheck, depcruise, vitest; no
  browser). A hook runs it before a session can finish and won't let it end
  while it fails. Still run `make verify` before a PR, as "Run / test" says.
  Never skip, weaken or delete a test to get it green.

## Run / test

```bash
make verify                 # from the repo root: `npm run check`, seed, e2e (what CI runs; needs `npm ci` and a Playwright browser)
cd website
npm ci                      # Node 22 + npm 10, matching CI
npm run seed                # optional: six sample listings into data/dev.db
npm run dev                 # localhost:3000; no env needed (SQLite file + disk uploads)
npm run check                 # lint + design:check + typecheck + depcruise (layering, no cycles) + tests + build
npm run lint && npm run typecheck && npm test
npm run build && npm run test:e2e   # Playwright against `next start` on a throwaway data/e2e.db
npm run check:env                   # env audit (set/unset only); `-- --production` fails on missing prod vars
npm run smoke -- http://localhost:3000   # read-only: pages + robots + sitemap + /api/health, prints feature flags
```

`DISABLE_GEOCODING=1` keeps every test run off Nominatim. `website/.env.example` lists every
variable; all of them are optional locally.

CI (`.github/workflows/ci.yml`) runs two jobs on every PR, both required by master's branch
protection: `Lint, typecheck, unit tests, build` and `End-to-end tests`. Dependabot opens
security updates only (version bumps are off, `.github/dependabot.yml`).

Playwright locally: CI downloads Chromium, but a developer machine can set
`PLAYWRIGHT_USE_SYSTEM_CHROME=1` (selects the `chrome` project, `channel: 'chrome'`) or
`PLAYWRIGHT_CHROMIUM_PATH=<exe>` instead of `playwright install`. `E2E_PORT` moves the e2e
server off 3100. Seed the e2e database first (`DATABASE_URL=file:./data/e2e.db npm run seed`):
`browse`, `smoke` and the sitemap check look for the seeded `sample-luna`. Windows only: the
file-DB unit suites report an `afterAll` EPERM on temp-dir cleanup; every test passes and CI is
clean, so leave them alone.

`.github/workflows/deploy-watchdog.yml` runs daily (and on `workflow_dispatch`): it fails when
the newest master commit older than 45 minutes has no successful Vercel Production deployment,
except that while the repo has never had a Vercel deployment at all (the only records are the
2019 Heroku ones) it warns and passes. When the repository variable `PRODUCTION_URL` is set it
also runs `scripts/smoke.mjs` against it. There is no deployment yet; `docs/LAUNCH_CHECKLIST.md`
is the ordered owner to-do list (dashboard steps, env audit, smoke, follow-ups).

## Releases

Commits follow Conventional Commits (`feat:`, `fix:`, `perf:`, `chore:`, …) and that is what cuts
releases: `release-please` (`.github/workflows/release-please.yml`, config at the repo root with
`packages.website`) keeps one release PR open against master that bumps `website/package.json`
and writes `website/CHANGELOG.md`. Merging it tags `vX.Y.Z` (no component prefix) and publishes a
GitHub Release. The release PR carries no CI run (it is opened by `GITHUB_TOKEN`), so it is merged
with `gh pr merge --admin` — only after `gh pr diff --name-only` shows exactly four files:
`website/CHANGELOG.md`, the version field in `website/package.json` and `website/package-lock.json`,
and `.release-please-manifest.json`; anything else in that diff means something is wrong, not that
the bypass should widen. A `feat` bumps minor, a `fix` bumps patch, a `!`/`BREAKING CHANGE`
bumps major; `Release-As: x.y.z` in a commit footer forces a version.

## Working conventions

- Work in a git worktree under `.worktrees/<branch-slug>` (ignored via `.git/info/exclude`), one
  per PR; never edit the main checkout except to fast-forward master.
- Open PRs with `gh pr create --base master`, watch `gh pr checks <N> --watch`, squash-merge with
  `gh pr merge <N> --squash --delete-branch`. Squash titles are the conventional commit that
  release-please reads.
- Never commit `.env*` files with values, and never paste keys into docs or issues.

## Where things live

- `website/src/app/` — routes: `/` (home), `/dogs`, `/dogs/[id]`, `/map`, `/report`, `/contact`,
  `/uploads/[filename]` (serves local disk uploads), `api/{dogs,messages,feedback,health}`
- `website/src/lib/` — `db.ts` (libSQL client; tables are created on first request by
  `ensureSchema`, there is no migrations directory), `dogs.ts` (`toPublicDog` is the PII
  chokepoint), `messages.ts`, `feedback.ts`, `notify.ts` (one `sendEmail` Resend seam behind
  `forwardEnquiry` / `forwardContact`), `features.ts` (every capability flag read from env, plus
  `supportEmail()` and the beta label — gate copy on these, never on raw env), `storage.ts`
  (disk or Blob), `geocode.ts` (Nominatim), `rate-limit.ts` (in-memory, per instance),
  `same-origin.ts` (the Origin / Sec-Fetch-Site check for mutating routes), `validation.ts`
  (zod), `site.ts`
- `website/src/components/` — navbar, footer, cards, map (`DogMap` → client-only `DogMapCanvas`),
  forms
- `website/tests/unit` (Vitest, node environment), `website/tests/e2e` (Playwright, production
  build on port 3100: `smoke.spec.ts` renders every route with a clean console, `journey.spec.ts`
  walks report → browse → map → message in order, the rest cover each step), `website/scripts/`:
  `seed.mjs`, `check-env.mjs` (table from `scripts/lib/env-spec.mjs`, unit-tested against
  `.env.example`), `smoke.mjs`, `check-design-system.mjs`, `generate-brand.mjs`
- `docs/LAUNCH_CHECKLIST.md` — what the owner must do in dashboards before a public deploy, what
  is already done, and the follow-ups (Sentry, shared rate-limit store, moderation, expiry)
- `docs/agents/` — issue tracker, triage labels and domain-doc conventions for agents

## Gotchas

- The reporter's email never leaves the server. Every read path goes through `toPublicDog`
  (`lib/dogs.ts`); enquiries go through `POST /api/messages`, which resolves the address
  server-side. A unit test asserts this — keep it that way when adding fields or routes.
- Leaflet touches `window` at import time: anything that imports it is loaded through
  `next/dynamic` with `ssr: false` from a client component (`DogMap.tsx`). Markers are CSS
  `divIcon`s, not Leaflet's PNGs, so the bundler never has to locate icon images.
- Local uploads are written under `data/uploads`, not `public/`, and served by the `/uploads`
  route handler — `next start` resolves `public/` once at boot.
- Without `BLOB_READ_WRITE_TOKEN` uploads go to the local filesystem, which does not survive a
  serverless deploy; without `RESEND_API_KEY` + `NOTIFY_FROM_EMAIL` enquiries, contact messages
  and feedback are stored but not emailed. `GET /api/health` reports every flag in
  `lib/features.ts`. Every write API returns `delivered` and the forms show "saved" rather than
  "sent" when it is false — keep success copy honest when adding a channel. Anything that emails
  the support inbox goes through `lib/support-mail.ts`, which caps each flow (`contact`,
  `feedback`) at 20 emails per rolling hour across all clients, reserving the slot atomically in
  the `email_sends` table so it holds across instances; `/api/health` shows `mail.<kind>.capped`.
  Skipped or failed sends leave `delivered = 0` on the `messages` / `feedback` row
  (`GET /api/feedback?undelivered=1` lists them). `clientKey` keys the per-client limiter on
  `x-real-ip` or the last hop of `x-forwarded-for`, never the client-supplied first hop.
- Adding an environment variable means three edits: `.env.example`, `scripts/lib/env-spec.mjs`
  (the unit test fails until the two agree) and, if copy depends on it, `lib/features.ts`.
- The app is in a private beta with no public deployment. The footer carries the one beta notice
  and `supportEmail()` (default `support@lscaturchio.xyz`; an invalid `SUPPORT_EMAIL` throws on
  first render on purpose). `GET /api/feedback` is a 404 unless `FEEDBACK_REVIEW_TOKEN` is set;
  the e2e web server sets a throwaway token in `playwright.config.ts`.
- Next 16 writes `AGENTS.md`/`CLAUDE.md` into `website/` on dev start unless `agentRules: false`
  (already set in `next.config.ts`).
- Zod v4: `z.email()` is a top-level schema, not `z.string().email()`.

## Agent skills

### Issue tracker

GitHub Issues on `gr8monk3ys/find-my-doggo`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles, label string equal to role name. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
