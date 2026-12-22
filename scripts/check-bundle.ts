import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository root. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The directory that holds the committed bundle. */
export const BUNDLE_DIR = join(ROOT, 'plugins', 'ecmact', 'mcp');

/** The files the build writes. */
export const BUNDLE_FILES = ['server.mjs', 'NOTICES.md'];

/**
 * Builds the server into a fresh directory and compares it with the committed files.
 *
 * @returns What differs, one line per file; empty when a fresh build equals the committed one.
 */
export const bundleProblems = (): string[] => {
  const out = mkdtempSync(join(tmpdir(), 'ecmact-bundle-'));
  try {
    const build = spawnSync(
      process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'error'],
      { cwd: ROOT, env: { ...process.env, SERVER_OUT_DIR: out }, encoding: 'utf8' },
    );
    if (build.status !== 0) return [`the build failed: ${build.stderr || build.stdout}`];
    return BUNDLE_FILES.filter(
      (name) => !readFileSync(join(out, name)).equals(readFileSync(join(BUNDLE_DIR, name))),
    ).map((name) => `${name} differs from a fresh build; run "npm run build" and commit it`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = bundleProblems();
  for (const line of problems) console.error(line);
  process.exitCode = problems.length ? 1 : 0;
}
