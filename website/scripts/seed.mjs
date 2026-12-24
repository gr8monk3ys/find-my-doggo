/**
 * Puts the sample dogs on the local board. Run it with the site stopped: the
 * local database allows one program at a time.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { fillWithSamples } from '../src/lib/samples.ts';
import { SCHEMA } from '../src/lib/schema.ts';

const folder = process.env.DATABASE_URL?.trim() || './data/pg';
if (/^postgres(ql)?:/.test(folder)) {
  console.error('DATABASE_URL is a hosted database. Sample dogs only go on a local one.');
  process.exit(1);
}
await mkdir(path.dirname(path.resolve(folder)), { recursive: true });
const db = await PGlite.create(folder);
await db.exec(SCHEMA);
const count = await fillWithSamples({ query: async (sql, params) => (await db.query(sql, params)).rows });
await db.close();
console.log(`Put ${count} sample dogs on the local board.`);
