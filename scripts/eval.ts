import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { evalArgs, FIXTURE_NAMES, parseCli } from '#scripts/eval-args';
import { FIXTURES_DIR } from '#scripts/fixtures';

/**
 * Runs the eval suite. Every run is a paid model call under the credentials of the user's own shell; this script
 * reads and prints no key. It refuses to start without a cost ceiling and without the built fixtures.
 *
 * @returns The exit code.
 */
const main = (): number => {
  const options = parseCli(process.argv.slice(2));
  const missing = FIXTURE_NAMES.filter((name) => !existsSync(join(FIXTURES_DIR, name)));
  const bare = ['app', 'widget'].filter(
    (name) => !existsSync(join(FIXTURES_DIR, name, 'node_modules', 'ecmact')),
  );
  if (missing.length > 0) {
    console.error(`missing fixtures: ${missing.join(', ')}. Run: npm run fixtures`);
    return 1;
  }
  if (bare.length > 0) {
    console.error(
      `fixtures without installed dependencies: ${bare.join(', ')}. Run: npm run fixtures`,
    );
    return 1;
  }
  return spawnSync('claude', evalArgs(options), { stdio: 'inherit' }).status ?? 1;
};

if (import.meta.main) process.exitCode = main();
