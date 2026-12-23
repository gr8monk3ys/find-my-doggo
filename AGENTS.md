# find-my-doggo

A lost-and-found dog board with no accounts: Next.js 16 App Router, React 19, TypeScript, Tailwind v4, zod 4,
Leaflet, Postgres (PGlite locally, Neon online), Vercel Blob for photos, Resend for email. The app lives in
`website/`; there is no root `package.json`. npm, Node 22. Public repo: everything committed here is public.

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
  the repo in orchestrator's `repos.yml` with `allow_reviewed: true`.
- **Point of view:** `DESIGN.md` says what the UI looks like and what it
  refuses to look like; read it before styling anything.
- **Secrets:** `.claude/settings.json` denies reading `.env` files and keys
  (examples and templates stay readable). Ask for a value; never work around
  the rule with a shell command.
- **Personal notes** go in `CLAUDE.local.md` (gitignored).
- **Tests:** `./scripts/verify` is the fast gate (CI's check job minus
  `next build`: `npm ci`, lint, typecheck, depcruise, vitest; no browser). A hook runs it before a session can finish and won't let it end
  while it fails. Still run `make verify` before a PR, as "Run / test" says.
  Never skip, weaken or delete a test to get it green.

## Run / test

```bash
make verify                 # from the root: `npm run check`, then the browser tests (what CI runs)
cd website
npm ci
npm run seed                # optional: six sample dogs. Stop the site first
npm run dev                 # localhost:3000, no settings needed
npm run check               # lint, types, layering, unit tests, build
npm run test:e2e            # Playwright: seeds, builds and serves its own copy on port 3100
npm run check:env           # which settings are on; `-- --production` before a deploy
npm run smoke -- http://localhost:3000   # read-only
```

CI (`.github/workflows/ci.yml`) runs two jobs on every PR, both required on master: `Lint, typecheck, unit tests,
build` and `End-to-end tests`. The second uploads a `pictures` artifact with every page at phone and computer size.
Dependabot opens security updates only.

The browser tests reach nothing outside: `tests/e2e/support/outside-world.mjs` stands in for Resend, place search and
map pictures.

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

- `website/src/app/`: `/` , `/dogs` (the board), `/dogs/[id]` with `saw`, `message`, `report` and `poster`, `/post`,
  `/help`, and the private pages `/manage/[id]/[key]`, `/talk/...`, `/review/...`. `actions.ts` holds every write.
- `website/src/lib/`: `posts.ts` (reads and writes of posts; `toPublic` decides what a stranger sees), `threads.ts`
  (conversations and sightings), `links.ts` (signs private links), `mail.ts`, `photos.ts`, `places.ts`, `limits.ts`,
  `features.ts`, `db.ts` and `schema.ts`, `lettering.ts` (fits poster letters to a line)
- `website/scripts/`: `seed`, `smoke`, `check-env` (table in `lib/env-spec.mjs`), `icons`
- `docs/SAMPLE_PHOTOS.md` where the sample dogs' photos come from; `docs/adr/` decisions, `docs/plans/` plans, `docs/LAUNCH_CHECKLIST.md` what stands before going online

## Gotchas

- A poster's email, secret and exact spot never leave the server except to its owner. Everything public goes through
  `toPublic`; a unit test holds it. Coordinates are rounded there too.
- A private link is a login. Never log one, put one in an error, or link from a private page to another site.
- Photos are decoded and written again (`cleanPhoto`), which drops their GPS position. Don't save an upload any other way.
- Success words must be true: without email the forms say so. Ask `features()`, never the environment.
- PGlite allows one program per folder: the site and `npm run seed` can't run together.
- Leaflet touches `window` when imported, so `Map.tsx` loads `MapCanvas` in the browser only.
- Local uploads are served by `/uploads`, not from `public/`, which `next start` reads once.
- A new setting needs `.env.example` and `scripts/lib/env-spec.mjs`; a unit test fails until they agree.
- In print the tear-off tabs hold the whole address. Longer text there spills the poster onto a second sheet.

## Agent skills

### Issue tracker

GitHub Issues on `gr8monk3ys/find-my-doggo`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles, label string equal to role name. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
