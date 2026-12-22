import { realIo } from '#scripts/fixtures';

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

if (import.meta.main) {
  const dirs = process.argv.slice(2);
  if (dirs.length === 0) throw new Error('usage: npm run recheck -- <kept sandbox>...');
  const results = recheck(dirs, (cwd) => realIo.run('npm', ['run', 'check'], cwd).status);
  for (const { dir, green } of results) console.log(`${green ? 'green' : 'RED  '} ${dir}`);
  process.exitCode = results.every((r) => r.green) ? 0 : 1;
}
