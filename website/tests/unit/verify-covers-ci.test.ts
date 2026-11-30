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

/** True only when every command on a `run:` line is an npm script that `reached` covers. */
function isCovered(step: string, reached: Set<string>): boolean {
  return step.split(/&&|\|\||;/).every((segment) => {
    const command = /^npm (?:(test)|run ([\w:-]+))$/.exec(segment.trim());
    return command !== null && reached.has(command[1] ?? command[2] ?? '');
  });
}

describe('make verify', () => {
  it('runs every check CI runs', () => {
    const ci = readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
    const steps = [...ci.matchAll(/^\s*(?:- )?run: (.+)$/gm)].map(([, run = '']) => run.trim());
    const recipe = execFileSync('make', ['--dry-run', '--no-print-directory', 'verify'], { cwd: root, encoding: 'utf8' });
    const reached = new Set(npmScripts(recipe));
    const missing = steps.filter((step) => !SETUP.includes(step) && !isCovered(step, reached));

    expect(steps.length).toBeGreaterThan(0);
    expect(missing, 'CI runs steps that `make verify` does not: add them to the verify target in Makefile').toEqual([]);
  });

  it.each([
    'npm run lint && npx knip',
    'npm run build && node scripts/smoke.mjs http://127.0.0.1:3100',
    'npm run lint -- --max-warnings=0',
  ])('reports a step that does more than run reached scripts: %s', (step) => {
    expect(isCovered(step, new Set(['lint', 'build']))).toBe(false);
  });

  it('accepts a step made only of reached scripts', () => {
    expect(isCovered('npm run lint && npm test; npm run build', new Set(['lint', 'test', 'build']))).toBe(true);
  });
});
