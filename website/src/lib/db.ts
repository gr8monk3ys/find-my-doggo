import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fillWithSamples } from './samples';
import { SCHEMA } from './schema';

/**
 * One small seam over two Postgres drivers. With no DATABASE_URL the app runs
 * PGlite (Postgres compiled to WebAssembly) from a folder under `data/`, so a
 * fresh clone needs no database. A `postgres://` URL uses `pg`. The SQL is the
 * same either way. `memory://` is a throwaway PGlite for tests.
 */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

const LOCAL_FOLDER = './data/pg';

export function isHostedDatabase(url = process.env.DATABASE_URL ?? ''): boolean {
  return /^postgres(ql)?:\/\//.test(url);
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL?.trim() || (process.env.SAMPLE_BOARD === '1' ? 'memory://' : LOCAL_FOLDER);

  if (isHostedDatabase(url)) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
    return {
      query: async (sql, params) => (await pool.query(sql, params)).rows as never,
      exec: async (sql) => void (await pool.query(sql)),
      close: () => pool.end(),
    };
  }

  const { PGlite } = await import('@electric-sql/pglite');
  if (!url.startsWith('memory://')) mkdirSync(path.dirname(url), { recursive: true });
  const lite = await PGlite.create(url);
  return {
    query: async (sql, params) => (await lite.query(sql, params)).rows as never,
    exec: async (sql) => void (await lite.exec(sql)),
    close: () => lite.close(),
  };
}

// On `globalThis` because PGlite allows one connection per folder and Next's
// dev server re-evaluates modules on every edit.
const store = globalThis as typeof globalThis & { __findMyDoggoDb?: Promise<Db> };

/** A private preview: a board of sample dogs in memory, which forgets everything when the server stops. */
export const isSampleBoard = () => process.env.SAMPLE_BOARD === '1' && !isHostedDatabase();

/** The database, with its tables in place. */
export function db(): Promise<Db> {
  store.__findMyDoggoDb ??= connect()
    .then(async (client) => {
      await client.exec(SCHEMA);
      if (isSampleBoard()) await fillWithSamples(client);
      return client;
    })
    .catch((error) => {
      // Let the next request retry instead of caching a failed connection.
      store.__findMyDoggoDb = undefined;
      throw error;
    });
  return store.__findMyDoggoDb;
}

export async function resetDbForTests(): Promise<void> {
  const open = store.__findMyDoggoDb;
  store.__findMyDoggoDb = undefined;
  await (await open)?.close();
}
