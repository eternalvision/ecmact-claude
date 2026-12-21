/**
 * Writes the copy of the reference: `npm run sync [-- <source line>]`. Without a line it moves to the newest release
 * when that release carries the reference, and keeps the pinned source otherwise. Nothing is written on an error.
 */
import { readFileSync } from 'node:fs';
import { fetchCopy } from '#server/pin/copy';
import { formatSource, parseSource, type Source } from '#server/pin/source';
import { SOURCE_FILE, newestRelease, openSource, writeCopy } from '#scripts/io';

/**
 * Chooses the source when the command names none.
 *
 * @returns The newest release when its package carries a manifest, else the pinned source.
 */
const newestSource = async (): Promise<Source> => {
  const release: Source = { kind: 'npm', version: newestRelease() };
  try {
    await openSource(release)('manifest.json');
    return release;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    console.log(`ecmact ${release.version} carries no reference, the pinned source stays`);
    return parseSource(readFileSync(SOURCE_FILE, 'utf8'));
  }
};

const [line] = process.argv.slice(2);
const source = line ? parseSource(line) : await newestSource();
const copy = await fetchCopy(openSource(source));
writeCopy(copy, formatSource(source));
console.log(`copied ${copy.size} files from ${formatSource(source)}`);
