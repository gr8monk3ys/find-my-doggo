# Postgres everywhere: PGlite locally, Neon in production

Status: accepted (2026-12-22), replaces 0002

## Context

A fresh clone must run with no setup, and production runs on servers that share no disk. Turso would be one more
company to sign up with, while the owner's other sites already use Postgres on Neon.

## Decision

`website/src/lib/db.ts` is one small seam over two drivers. With no `DATABASE_URL` it runs PGlite, which is Postgres
compiled to WebAssembly, from `data/pg`. A `postgres://` address uses `pg`. The SQL is the same. Tables are created on
the first request from `schema.ts`.

## Consequences

- No database to install for local work or tests.
- PGlite allows one program at a time, so stop the site before running `npm run seed`.
- Rate limits and mail caps live in the database, so they hold when there is more than one server.
