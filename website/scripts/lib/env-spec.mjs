/**
 * env-spec.mjs — every environment variable the app reads, in one table:
 * what it is for, which environments need it, and what breaks without it.
 *
 * `scripts/check-env.mjs` renders this table and exits non-zero when a value
 * the target environment needs is missing or malformed. The unit test in
 * tests/unit/env-spec.test.ts fails when this table, .env.example and the
 * variables src/ really reads stop matching.
 *
 * Nothing here ever returns or formats a value. The checker reports set /
 * unset and whether a set value has the right shape, and every message below
 * is written so it can be printed without echoing what was set.
 */

/** @typedef {'local' | 'preview' | 'production'} Environment */

/** @type {Environment[]} */
export const ENVIRONMENTS = ['local', 'preview', 'production'];

/**
 * @typedef {object} EnvVar
 * @property {string} name
 * @property {Environment[]} requiredIn   Environments where an unset value fails the check.
 * @property {string} purpose             One line: what the value is.
 * @property {string} without             What breaks, or what the app falls back to, when unset.
 * @property {(value: string, target: Environment) => string | null} [validate]
 *   Shape check for a set value. Returns a problem (fatal in every environment) or null.
 * @property {(value: string | undefined, target: Environment) => string | null} [advise]
 *   Non-fatal note for the target environment, or null.
 */

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
/** `Name <address@example.com>` or a bare address, the two shapes Resend accepts. */
const FROM_ADDRESS = /^(?:[^<>]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/;
const HTTP_URL = /^https?:\/\/[^\s/]+(?:\/.*)?$/;

/** @type {EnvVar[]} */
export const ENV_VARS = [
  {
    name: 'DATABASE_URL',
    requiredIn: ['preview', 'production'],
    purpose: 'Postgres connection string (Neon, the pooled one).',
    without: 'Posts go to a folder on this computer (data/pg). A deployment loses it on every cold start.',
    validate: (value, target) => {
      if (/^postgres(ql)?:\/\//.test(value)) return null;
      return target === 'local' ? null : 'is not a postgres:// URL; a deployment needs a hosted database';
    },
  },
  {
    name: 'LINK_SECRET',
    requiredIn: ['preview', 'production'],
    purpose: 'Signs the private links in emails. Changing it breaks every link already sent.',
    without: 'With a hosted database the site refuses to make private links, so nobody can post.',
    validate: (value) => (value.trim().length >= 32 ? null : 'is shorter than 32 characters; use `openssl rand -hex 32`'),
  },
  {
    name: 'BLOB_READ_WRITE_TOKEN',
    requiredIn: ['preview', 'production'],
    purpose: 'Vercel Blob store for photos.',
    without: 'Photos go to data/uploads on this computer, which a deployment loses.',
  },
  {
    name: 'RESEND_API_KEY',
    requiredIn: ['production'],
    purpose: 'Resend key for every email the site sends.',
    without: 'Nobody is emailed. Posts go up without confirming the address, and owners must keep their link.',
  },
  {
    name: 'MAIL_FROM',
    requiredIn: ['production'],
    purpose: 'The From address, on a domain verified in Resend.',
    without: 'The same as no RESEND_API_KEY: email needs both.',
    validate: (value) => (FROM_ADDRESS.test(value.trim()) ? null : 'is not an email address or "Name <address>"'),
  },
  {
    name: 'CRON_SECRET',
    requiredIn: ['production'],
    purpose: 'Lets Vercel Cron run the daily job at /api/cron/daily.',
    without: 'Old posts leave the board but are never deleted, and nobody is reminded.',
    validate: (value) => (value.trim().length >= 32 ? null : 'is shorter than 32 characters; use `openssl rand -hex 32`'),
  },
  {
    name: 'GEOCODER_USER_AGENT',
    requiredIn: ['production'],
    purpose: 'Names this site, with a contact address, to OpenStreetMap. Its rules require that.',
    without: 'Lookups are sent under the repository URL, which is not enough for a public site.',
    validate: (value) =>
      value.includes('@') || /https?:\/\//.test(value) ? null : 'should include a contact address (an email or a URL)',
  },
  {
    name: 'GEOCODER_URL',
    requiredIn: [],
    purpose: 'Another Nominatim server for place search.',
    without: 'OpenStreetMap’s public server is used, at about one lookup a second for the whole site.',
    validate: (value) => (HTTP_URL.test(value) ? null : 'is not an http(s) URL'),
  },
  {
    name: 'DISABLE_GEOCODING',
    requiredIn: [],
    purpose: 'Set to 1 to turn place search off.',
    without: 'Place search is on, which is normal.',
    advise: (value, target) =>
      value === '1' && target !== 'local' ? 'is 1: people can only place a dog by tapping the map.' : null,
  },
  {
    name: 'NEXT_PUBLIC_TILE_URL',
    requiredIn: [],
    purpose: 'Another source of map pictures, as https://host/{z}/{x}/{y}.png. Allow its host in next.config.ts too.',
    without: 'OpenStreetMap’s own map pictures are used.',
    validate: (value) => (HTTP_URL.test(value) && value.includes('{z}') ? null : 'is not a tile address with {z}, {x} and {y}'),
  },
  {
    name: 'SAMPLE_BOARD',
    requiredIn: [],
    purpose: 'Set to 1 for a private preview: a board of sample dogs in memory, hidden from search engines.',
    without: 'The board shows only what people posted. Ignored with a hosted database.',
    advise: (value, target) => (value === '1' && target === 'production' ? 'does nothing once DATABASE_URL is a hosted database' : null),
  },
  {
    name: 'NEXT_PUBLIC_SITE_URL',
    requiredIn: [],
    purpose: 'The site’s own address, used in emails, posters and shared links.',
    without: 'Vercel’s address for the project, or http://localhost:3000.',
    validate: (value) => (HTTP_URL.test(value) ? null : 'is not an http(s) origin'),
    advise: (value, target) =>
      target === 'production' && !value ? 'unset: set it once a custom domain is attached, or posters print the vercel.app address.' : null,
  },
  {
    name: 'SUPPORT_EMAIL',
    requiredIn: [],
    purpose: 'Where the contact page and reports of bad posts go.',
    without: 'support@lscaturchio.xyz. A value that is not an address throws.',
    validate: (value) => (EMAIL.test(value.trim()) ? null : 'is not an email address'),
  },
  {
    name: 'RESEND_URL',
    requiredIn: [],
    purpose: 'Stand-in for Resend’s API in the end-to-end tests.',
    without: 'Resend itself is used.',
    validate: (value, target) => (target === 'local' ? null : HTTP_URL.test(value) ? null : 'is not an http(s) URL'),
    advise: (value, target) => (value && target !== 'local' ? 'is set: email goes there and not to Resend. Unset it.' : null),
  },
  {
    name: 'UPLOADS_DIR',
    requiredIn: [],
    purpose: 'Folder for photos when there is no Blob store.',
    without: 'data/uploads.',
  },
];

/**
 * @typedef {'ok' | 'missing' | 'invalid' | 'optional'} Verdict
 *   ok       set, and the shape check (if any) passed
 *   missing  unset, and the target environment requires it   (fatal)
 *   invalid  set, but the shape check failed                  (fatal)
 *   optional unset, and the target environment does not need it
 */

/**
 * @typedef {object} Row
 * @property {string} name
 * @property {boolean} set
 * @property {Environment[]} requiredIn
 * @property {Verdict} verdict
 * @property {string} detail   Why the verdict, or what the app does without the value. Never the value.
 * @property {string | null} note   Non-fatal advice for this target, or null.
 */

/**
 * A variable counts as set only when it has a non-blank value, so a
 * `.env.local` copied from `.env.example` (all `KEY=`) reads as nothing set.
 * @param {string | undefined} value
 */
export function isSet(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/**
 * Classify every known variable against a target environment.
 * @param {Record<string, string | undefined>} values
 * @param {Environment} target
 * @returns {{ target: Environment, rows: Row[], failures: string[], ok: boolean }}
 */
export function classify(values, target) {
  if (!ENVIRONMENTS.includes(target)) {
    throw new Error(`unknown environment "${target}"; expected one of ${ENVIRONMENTS.join(', ')}`);
  }

  const rows = ENV_VARS.map((spec) => {
    const raw = values[spec.name];
    const set = isSet(raw);
    const required = spec.requiredIn.includes(target);
    const note = spec.advise ? spec.advise(set ? /** @type {string} */ (raw) : undefined, target) : null;

    if (!set) {
      return {
        name: spec.name,
        set,
        requiredIn: spec.requiredIn,
        verdict: /** @type {Verdict} */ (required ? 'missing' : 'optional'),
        detail: spec.without,
        note,
      };
    }

    const problem = spec.validate ? spec.validate(/** @type {string} */ (raw), target) : null;
    return {
      name: spec.name,
      set,
      requiredIn: spec.requiredIn,
      verdict: /** @type {Verdict} */ (problem ? 'invalid' : 'ok'),
      detail: problem ? `${spec.name} ${problem}` : spec.purpose,
      note,
    };
  });

  const failures = rows
    .filter((row) => row.verdict === 'missing' || row.verdict === 'invalid')
    .map((row) => (row.verdict === 'missing' ? `${row.name} is not set (required in ${target})` : row.detail));

  return { target, rows, failures, ok: failures.length === 0 };
}

/**
 * The subset of a dotenv file this project needs: `KEY=value`, optional
 * `export`, single or double quotes, `#` comments, blank lines. No variable
 * expansion, no multi-line values. Later lines win over earlier ones.
 * @param {string} text
 * @returns {Record<string, string>}
 */
export function parseDotenv(text) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, key, rest] = match;
    const quoted = /^(['"])(.*?)\1\s*(?:#.*)?$/.exec(rest);
    out[key] = quoted ? quoted[2] : rest.replace(/\s+#.*$/, '').trim();
  }
  return out;
}

/**
 * Merge dotenv files the way Next does for a production start: `.env`, then
 * `.env.local` on top, then the real process environment on top of both.
 * @param {Array<{ name: string, text: string }>} files   In precedence order, lowest first.
 * @param {Record<string, string | undefined>} processEnv
 */
export function mergeEnv(files, processEnv) {
  /** @type {Record<string, string | undefined>} */
  const merged = {};
  for (const file of files) Object.assign(merged, parseDotenv(file.text));
  for (const [key, value] of Object.entries(processEnv)) {
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}
