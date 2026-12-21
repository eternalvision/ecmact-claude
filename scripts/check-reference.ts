/**
 * Fails when the copy of the reference differs from its pinned source or lags behind the newest release.
 */
import { readFileSync } from 'node:fs';
import { copyProblems, differences, fetchCopy, staleness } from '#server/pin/copy';
import { parseManifest } from '#server/pin/manifest';
import { parseSource } from '#server/pin/source';
import { SOURCE_FILE, containsRelease, newestRelease, openSource, readCopy } from '#scripts/io';

const source = parseSource(readFileSync(SOURCE_FILE, 'utf8'));
const copy = readCopy();
const problems = copyProblems(copy);
const expected = await fetchCopy(openSource(source));
problems.push(...differences(expected, copy));
const { version } = parseManifest(new TextDecoder().decode(expected.get('manifest.json')));
const newest = newestRelease();
const stale = staleness({
  version,
  newest,
  containsRelease: source.kind === 'npm' || (await containsRelease(source.sha, newest)),
});
if (stale) problems.push(`${stale}; run "npm run sync -- <source>" with a newer source`);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`the copy of ${version} matches its source; the newest release is ${newest}`);
