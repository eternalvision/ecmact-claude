import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Files } from '#server/pin/copy';
import { REPOSITORY, type Source } from '#server/pin/source';

const plugin = join(import.meta.dirname, '..', 'plugins', 'ecmact');

/** The file that pins the source of the copy. */
export const SOURCE_FILE = join(plugin, 'reference.source');

/** The folder of the copy. */
export const COPY = join(plugin, 'skills', 'ecmact', 'reference');

/**
 * Reads the copy of the repository.
 *
 * @returns Its files, empty when there is no copy yet.
 */
export const readCopy = (): Files =>
  new Map(
    existsSync(COPY) ? readdirSync(COPY).map((name) => [name, readFileSync(join(COPY, name))]) : [],
  );

/**
 * Replaces the copy and writes the line of the source.
 *
 * @param files - The checked files of the new copy.
 * @param line - The line of the source.
 */
export const writeCopy = (files: Files, line: string): void => {
  rmSync(COPY, { recursive: true, force: true });
  mkdirSync(COPY, { recursive: true });
  for (const [name, data] of files) writeFileSync(join(COPY, name), data);
  writeFileSync(SOURCE_FILE, `${line}\n`);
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
 * Opens a source for reading the files of its `llm/` folder.
 *
 * @param source - A release or a commit.
 * @returns A reader by plain file name.
 */
export const openSource = (source: Source): ((path: string) => Promise<Uint8Array>) => {
  if (source.kind === 'github') {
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

/**
 * Tells whether a commit holds the tag of a release.
 *
 * @param sha - The commit.
 * @param version - The release.
 * @returns Whether the tag is the commit or one of its ancestors.
 */
export const containsRelease = async (sha: string, version: string): Promise<boolean> => {
  const url = `https://api.github.com/repos/${REPOSITORY}/compare/v${version}...${sha}?per_page=1`;
  const { status } = (await (await download(url)).json()) as { status: string };
  return status === 'ahead' || status === 'identical';
};
