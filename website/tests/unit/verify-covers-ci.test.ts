import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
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

/** True only when every command in a `run:` step is an npm script that `reached` covers. */
function isCovered(step: string, reached: Set<string>): boolean {
  const segments = step.split(/&&|\|\||;|\n/).filter((segment) => segment.trim() !== '');
  return segments.every((segment) => {
    const command = /^npm (?:(test)|run ([\w:-]+))$/.exec(segment.trim());
    return command !== null && reached.has(command[1] ?? command[2] ?? '');
  });
}

type Defaults = { run?: { 'working-directory'?: string } };
type Step = { run?: string; 'working-directory'?: string };
type Workflow = { defaults?: Defaults; jobs: Record<string, { defaults?: Defaults; steps?: Step[] }> };

/** Every `run:` step of a workflow, with the directory GitHub would run it in. */
function runSteps(source: string): { run: string; directory: string | undefined }[] {
  const workflow: Workflow = parse(source);
  return Object.values(workflow.jobs).flatMap((job) =>
    (job.steps ?? []).flatMap((step) => {
      if (step.run === undefined) return [];
      const directory =
        step['working-directory'] ??
        job.defaults?.run?.['working-directory'] ??
        workflow.defaults?.run?.['working-directory'];
      return [{ run: step.run.trim(), directory }];
    }),
  );
}

/** The `run:` steps of a workflow that `make verify` does not cover. */
function uncoveredSteps(source: string, reached: Set<string>): string[] {
  return runSteps(source).flatMap(({ run, directory }) => {
    if (directory !== 'website') return [`${run} (working-directory: ${directory ?? 'repo root'})`];
    return SETUP.includes(run) || isCovered(run, reached) ? [] : [run];
  });
}

/** A workflow shaped like ci.yml, with one job holding the given step. */
function workflowWith(step: string): string {
  return `defaults:
  run:
    working-directory: website
jobs:
  check:
    steps:
${step.replace(/^/gm, '      ')}
`;
}

describe('make verify', () => {
  it('runs every check CI runs', () => {
    const ci = readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
    const recipe = execFileSync('make', ['--dry-run', '--no-print-directory', 'verify'], { cwd: root, encoding: 'utf8' });
    const reached = new Set(npmScripts(recipe));

    expect(runSteps(ci).length).toBeGreaterThan(0);
    expect(
      uncoveredSteps(ci, reached),
      'CI runs steps that `make verify` does not: add them to the verify target in Makefile as npm scripts, and drop any `working-directory` other than website',
    ).toEqual([]);
  });

  it.each([
    'npm run lint && npx knip',
    'npm run build && node scripts/smoke.mjs http://127.0.0.1:3100',
    'npm run lint -- --max-warnings=0',
  ])('reports a step that does more than run reached scripts: %s', (step) => {
    expect(isCovered(step, new Set(['lint', 'build']))).toBe(false);
  });

  it.each([
    ['a plain scalar continued on the next line', '- run: npm run lint\n    && npx knip'],
    ['a command on the line after `run:`', '- run:\n    npx knip'],
    ['a flow mapping', '- { run: npx knip }'],
    ['a later line of a block scalar', '- run: |\n    npm run lint\n    npx knip'],
  ])('reads the whole command from %s', (_form, step) => {
    expect(uncoveredSteps(workflowWith(step), new Set(['lint']))).toEqual([expect.stringContaining('npx knip')]);
  });

  it.each([
    ['a step', workflowWith('- run: npm test\n  working-directory: tools/')],
    ['job defaults', 'jobs:\n  check:\n    defaults:\n      run:\n        working-directory: tools/\n    steps:\n      - run: npm test\n'],
  ])('reports a working-directory other than website set by %s', (_where, workflow) => {
    expect(uncoveredSteps(workflow, new Set(['test']))).toEqual([expect.stringContaining('tools/')]);
  });

  it('accepts a step made only of reached scripts', () => {
    expect(isCovered('npm run lint && npm test; npm run build', new Set(['lint', 'test', 'build']))).toBe(true);
  });
});
