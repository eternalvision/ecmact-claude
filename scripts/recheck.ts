import { spawnSync } from 'node:child_process';

/** The result of the project's `check` in one kept sandbox. */
export interface Rechecked {
  /** The folder. */
  dir: string;
  /** Whether `npm run check` exited with 0. */
  green: boolean;
}

/**
 * Runs the project's `check` again in sandboxes that `--keep-temp` kept, because no grader reads an exit code (E02).
 *
 * @param dirs - The kept sandboxes.
 * @param run - Runs a command in a folder; the exit status.
 * @returns One result per folder.
 */
export const recheck = (
  dirs: readonly string[],
  run: (cwd: string) => number | null,
): Rechecked[] => dirs.map((dir) => ({ dir, green: run(dir) === 0 }));

/**
 * Runs `npm run check` with a minimal environment: the code in a sandbox was written by a model, so it must not see the
 * keys of the user's shell.
 *
 * @param cwd - The kept sandbox.
 * @returns The exit status.
 */
const runCheck = (cwd: string): number | null =>
  spawnSync('npm', ['run', 'check'], {
    cwd,
    stdio: 'ignore',
    env: {
      PATH: process.env['PATH'] ?? '',
      HOME: process.env['HOME'] ?? '',
      TERM: 'dumb',
      CI: '1',
    },
  }).status;

if (import.meta.main) {
  const dirs = process.argv.slice(2);
  if (dirs.length === 0) throw new Error('usage: npm run recheck -- <kept sandbox>...');
  const results = recheck(dirs, (cwd) => runCheck(cwd));
  for (const { dir, green } of results) console.log(`${green ? 'green' : 'RED  '} ${dir}`);
  process.exitCode = results.every((r) => r.green) ? 0 : 1;
}
