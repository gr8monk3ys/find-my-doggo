import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** CI steps that prepare a fresh runner rather than check the code. */
const SETUP = ['npm ci', 'npx playwright install --with-deps chromium'];

/** The npm scripts a shell line runs, following scripts that run other scripts. */
function npmScripts(line: string): string[] {
  return [...line.matchAll(/\bnpm(?: --prefix \S+)? (?:run )?([\w:-]+)/g)].flatMap(([, name = '']) => [
    name,
    ...npmScripts((pkg.scripts as Record<string, string>)[name] ?? ''),
  ]);
}

describe('make verify', () => {
  it('runs every check CI runs', () => {
    const ci = readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
    const steps = [...ci.matchAll(/^\s*(?:- )?run: (.+)$/gm)].map(([, run = '']) => run.trim());
    const recipe = execFileSync('make', ['--dry-run', '--no-print-directory', 'verify'], { cwd: root, encoding: 'utf8' });
    const reached = new Set(npmScripts(recipe));
    const missing = steps.filter((step) => {
      if (SETUP.includes(step)) return false;
      const wanted = npmScripts(step);
      return wanted.length === 0 || !wanted.every((name) => reached.has(name));
    });

    expect(steps.length).toBeGreaterThan(0);
    expect(missing, 'CI runs steps that `make verify` does not: add them to the verify target in Makefile').toEqual([]);
  });
});
