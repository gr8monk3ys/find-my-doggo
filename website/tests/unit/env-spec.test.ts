import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { classify, ENV_VARS, mergeEnv, parseDotenv } from '../../scripts/lib/env-spec.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const names = ENV_VARS.map((spec) => spec.name).sort();

/** Set by the platform, not by us. */
const PLATFORM = ['VERCEL_PROJECT_PRODUCTION_URL', 'NODE_ENV'];

const PRODUCTION = {
  DATABASE_URL: 'postgresql://user@host.example/db',
  LINK_SECRET: 'x'.repeat(64),
  BLOB_READ_WRITE_TOKEN: 'placeholder',
  RESEND_API_KEY: 'placeholder',
  MAIL_FROM: 'Find My Doggo <dogs@example.com>',
  CRON_SECRET: 'x'.repeat(64),
  GEOCODER_USER_AGENT: 'find-my-doggo (ops@example.com)',
};

describe('the environment table', () => {
  it('lists what .env.example lists', () => {
    expect(names).toEqual(Object.keys(parseDotenv(readFileSync(path.join(ROOT, '.env.example'), 'utf8'))).sort());
  });

  it('lists every variable the app reads, and none it does not', () => {
    const source = readdirSync(path.join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => readFileSync(path.join(ROOT, 'src', file), 'utf8'))
      .join('\n');
    const read = new Set([...source.matchAll(/process\.env\.([A-Z_]+)/g)].map(([, name = '']) => name));
    expect([...read].filter((name) => !PLATFORM.includes(name)).sort()).toEqual(names);
  });
});

describe('classify', () => {
  it('asks for nothing on a laptop', () => expect(classify({}, 'local').ok).toBe(true));

  it('fails a bare production environment on exactly what it needs', () => {
    const missing = classify({}, 'production').rows.filter((row) => row.verdict === 'missing');
    expect(missing.map((row) => row.name).sort()).toEqual(Object.keys(PRODUCTION).sort());
  });

  it('passes a complete one', () => expect(classify(PRODUCTION, 'production').failures).toEqual([]));

  it('never repeats a value it was given', () => {
    const bad = Object.fromEntries(names.map((name) => [name, 'hunter2']));
    expect(JSON.stringify(classify(bad, 'production'))).not.toContain('hunter2');
  });
});

it('reads dotenv files the way Next does: later files win, the real environment wins over both', () => {
  const merged = mergeEnv(
    [
      { name: '.env', text: 'A=1\nB="two words" # note\nC=3' },
      { name: '.env.local', text: 'export C=4' },
    ],
    { A: '9' },
  );
  expect(merged).toEqual({ A: '9', B: 'two words', C: '4' });
});
