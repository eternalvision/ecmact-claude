import { execFileSync } from 'node:child_process';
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
import { bumpPatch, holds } from '#server/pin/update';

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
  // written beside the copy first, so that a failure leaves the old copy whole
  const next = `${COPY}.next`;
  rmSync(next, { recursive: true, force: true });
  mkdirSync(next, { recursive: true });
  for (const [name, data] of files) writeFileSync(join(next, name), data);
  rmSync(COPY, { recursive: true, force: true });
  renameSync(next, COPY);
  writeFileSync(SOURCE_FILE, `${line}\n`);
  if (changed) writeFileSync(PLUGIN_FILE, bumpPatch(readFileSync(PLUGIN_FILE, 'utf8')));
};

/**
 * Asks npm for the newest release.
 *
 * @returns Its version.
 */
export const newestRelease = (): string =>
  execFileSync('npm', ['view', 'ecmact', 'version'], { encoding: 'utf8' }).trim();

/**
 * Downloads an address.
 *
 * @param url - The address.
 * @returns The body; rejects on any status but success.
 */
const download = async (url: string): Promise<Response> => {
  const token = process.env['GITHUB_TOKEN'];
  const headers: Record<string, string> =
    token && url.startsWith('https://api.github.com/') ? { authorization: `Bearer ${token}` } : {};
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
};

/**
 * Tells whether a commit of the library contains another one.
 *
 * @param base - A commit, tag or branch.
 * @param head - The one that may contain it.
 * @returns Whether `head` is `base` or one of its descendants.
 */
export const contains = async (base: string, head: string): Promise<boolean> => {
  const url = `https://api.github.com/repos/${REPOSITORY}/compare/${base}...${head}?per_page=1`;
  const { status } = (await (await download(url)).json()) as { status: string };
  return holds(status);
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
    if (!(await contains(source.sha, 'main'))) {
      throw new Error(`${source.sha} is not a commit of main of ${REPOSITORY}`);
    }
    const base = `https://raw.githubusercontent.com/${REPOSITORY}/${source.sha}/llm`;
    return async (path) => new Uint8Array(await (await download(`${base}/${path}`)).arrayBuffer());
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
