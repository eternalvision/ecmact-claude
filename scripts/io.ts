import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { differences, type Files } from '#server/pin/copy';
import { REPOSITORY, type Source } from '#server/pin/source';
import { bumpPatch } from '#server/pin/update';

const plugin = join(import.meta.dirname, '..', 'plugins', 'ecmact');

/** The file that pins the source of the copy. */
export const SOURCE_FILE = join(plugin, 'reference.source');

/** The manifest of the plugin, whose version installed users follow. */
const PLUGIN_FILE = join(plugin, '.claude-plugin', 'plugin.json');

/** The folder of the copy. */
export const COPY = join(plugin, 'skills', 'ecmact', 'reference');

/**
 * Reads the copy of the repository; hidden files of the system are not part of it.
 *
 * @returns Its files, empty when there is no copy yet.
 */
export const readCopy = (): Files =>
  new Map(
    existsSync(COPY)
      ? readdirSync(COPY)
          .filter((name) => !name.startsWith('.'))
          .map((name) => [name, readFileSync(join(COPY, name))])
      : [],
  );

/**
 * Replaces the copy, writes the line of the source and, when the files change, raises the version of the plugin.
 *
 * @param files - The checked files of the new copy.
 * @param line - The line of the source.
 */
export const writeCopy = (files: Files, line: string): void => {
  const current = readCopy();
  const changed = current.size > 0 && differences(files, current).length > 0;
  // everything that can fail is done before the copy is touched
  const plugged = changed ? bumpPatch(readFileSync(PLUGIN_FILE, 'utf8')) : null;
  const [next, old] = [`${COPY}.next`, `${COPY}.old`];
  for (const folder of [next, old]) rmSync(folder, { recursive: true, force: true });
  mkdirSync(next, { recursive: true });
  for (const [name, data] of files) writeFileSync(join(next, name), data);
  if (existsSync(COPY)) renameSync(COPY, old);
  renameSync(next, COPY);
  rmSync(old, { recursive: true, force: true });
  writeFileSync(SOURCE_FILE, `${line}\n`);
  if (plugged) writeFileSync(PLUGIN_FILE, plugged);
};

/**
 * Asks npm for the newest release.
 *
 * @returns Its version.
 */
export const newestRelease = (): string =>
  execFileSync('npm', ['view', 'ecmact', 'version'], { encoding: 'utf8' }).trim();

/**
 * Downloads a file of the library.
 *
 * @param url - The address.
 * @returns The content; rejects on any status but success.
 */
const download = async (url: string): Promise<Uint8Array> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
};

/** The history of the library, cloned once a run. */
let history: string | undefined;

/**
 * Clones the commits of the library, its branches and tags, without files. It has no rate limit and needs no token.
 *
 * @returns The folder of the bare clone.
 */
const cloneHistory = (): string => {
  if (history) return history;
  const folder = mkdtempSync(join(tmpdir(), 'ecmact-history-'));
  process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
  execFileSync('git', [
    'clone',
    '--bare',
    '--quiet',
    '--filter=tree:0',
    `https://github.com/${REPOSITORY}.git`,
    folder,
  ]);
  return (history = folder);
};

/**
 * Tells whether a commit of the library contains another one.
 *
 * @param base - A commit or tag.
 * @param head - The one that may contain it.
 * @returns Whether `head` is `base` or one of its descendants; throws when git cannot tell, as for an unknown name.
 */
export const contains = (base: string, head: string): boolean => {
  const { status, stderr, error } = spawnSync(
    'git',
    ['-C', cloneHistory(), 'merge-base', '--is-ancestor', base, head],
    { encoding: 'utf8' },
  );
  if (status === 0 || status === 1) return status === 0;
  throw new Error(`cannot compare ${base} with ${head}: ${error?.message ?? stderr.trim()}`);
};

/**
 * Opens a source for reading the files of its `llm/` folder. A commit must be one of `main`: GitHub also serves the
 * commits of every fork under the path of the library.
 *
 * @param source - A release or a commit.
 * @returns A reader by plain file name.
 */
export const openSource = async (
  source: Source,
): Promise<(path: string) => Promise<Uint8Array>> => {
  if (source.kind === 'github') {
    if (!contains(source.sha, 'refs/heads/main')) {
      throw new Error(`${source.sha} is not a commit of main of ${REPOSITORY}`);
    }
    const base = `https://raw.githubusercontent.com/${REPOSITORY}/${source.sha}/llm`;
    return (path) => download(`${base}/${path}`);
  }
  const folder = mkdtempSync(join(tmpdir(), 'ecmact-'));
  process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
  const tarball = execFileSync(
    'npm',
    ['pack', `ecmact@${source.version}`, '--pack-destination', folder, '--silent'],
    { encoding: 'utf8' },
  ).trim();
  execFileSync('tar', ['-xzf', join(folder, tarball), '-C', folder]);
  return async (path) => readFileSync(join(folder, 'package', 'llm', path));
};
