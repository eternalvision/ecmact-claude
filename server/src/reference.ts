import { readFileSync, realpathSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { MANIFEST, MAX_BYTES, SKIPPED, fileProblem, parseManifest } from '#server/pin/manifest';
import { parseSource } from '#server/pin/source';

/** The files of a reference that the server cannot answer without. */
const REQUIRED = ['api.md', 'types.md', 'examples.md'];

/** The reason of a package that has no reference at all, which is not a fault. */
export const NO_REFERENCE = 'the package has no llm/';

/** A reference that was read and checked. */
export interface Reference {
  /** The version of `ecmact` the reference was generated from. */
  version: string;
  /** What an answer names as the reference: the version, or `<version>+main.<sha>` for a commit pin. */
  label: string;
  /** Where it was read: the project's package or the plugin's own copy. */
  origin: 'installed' | 'plugin';
  /** The text of every file by its plain name. */
  texts: Map<string, string>;
}

/** What reading a directory gave: a reference, or the reason it was not used. */
export type Loaded = { reference: Reference } | { problem: string };

/**
 * Reads one file only if it is a plain file whose real path stays inside a directory and that is not too big.
 *
 * @param root - The real directory the file must stay in.
 * @param path - The path of the file.
 * @returns The bytes.
 */
const readInside = (root: string, path: string): Buffer => {
  const real = realpathSync(path);
  if (!real.startsWith(root + sep)) throw new Error(`${path} leaves ${root}`);
  const stat = statSync(real);
  if (!stat.isFile() || stat.size > MAX_BYTES)
    throw new Error(`${path} is not a file of at most ${MAX_BYTES} bytes`);
  return readFileSync(real);
};

/**
 * Reads the reference in a directory and checks every file against its manifest: the name, the place, the
 * size and the hash. The first thing wrong stops the read.
 *
 * @param directory - The directory with `manifest.json`.
 * @param root - The real directory every file must stay in.
 * @param origin - Where the directory is.
 * @param label - What to call the version of the reference in answers, when it is not the plain version.
 * @returns The reference, or the reason it was refused.
 */
export const readReference = (
  directory: string,
  root: string,
  origin: Reference['origin'],
  label?: (version: string) => string,
): Loaded => {
  try {
    const manifest = parseManifest(readInside(root, join(directory, MANIFEST)).toString('utf8'));
    const texts = new Map<string, string>();
    for (const file of manifest.files.filter(({ path }) => path !== SKIPPED)) {
      const data = readInside(root, join(directory, file.path));
      const problem = fileProblem(file, data);
      if (problem) throw new Error(problem);
      texts.set(file.path, data.toString('utf8'));
    }
    const missing = REQUIRED.find((name) => !texts.has(name));
    if (missing) throw new Error(`the manifest lists no ${missing}`);
    return {
      reference: {
        version: manifest.version,
        label: label ? label(manifest.version) : manifest.version,
        origin,
        texts,
      },
    };
  } catch (error) {
    return { problem: (error as Error).message };
  }
};

/**
 * Reads the reference of the installed package: `llm/` of its real directory.
 *
 * @param packageDirectory - The real directory of `node_modules/ecmact`.
 * @returns The reference, or the reason it was refused.
 */
export const readInstalledReference = (packageDirectory: string): Loaded => {
  try {
    const llm = realpathSync(join(packageDirectory, 'llm'));
    if (!llm.startsWith(packageDirectory + sep)) return { problem: 'llm/ leaves the package' };
    return readReference(llm, packageDirectory, 'installed');
  } catch {
    return { problem: NO_REFERENCE };
  }
};

/**
 * Reads the plugin's own copy of the reference. A copy taken from a commit is labelled
 * `<version>+main.<seven characters of the sha>` (PL19), so an answer never presents unreleased guides as
 * those of a release.
 *
 * @param pluginRoot - The directory of the plugin.
 * @returns The reference; throws when the copy of the plugin is wrong, which is a bug of the plugin.
 */
export const readPluginReference = (pluginRoot: string): Reference => {
  const root = realpathSync(pluginRoot);
  const source = parseSource(readFileSync(join(root, 'reference.source'), 'utf8'));
  const loaded = readReference(
    join(root, 'skills', 'ecmact', 'reference'),
    root,
    'plugin',
    (version) => (source.kind === 'github' ? `${version}+main.${source.sha.slice(0, 7)}` : version),
  );
  if ('problem' in loaded)
    throw new Error(`the reference of the plugin is wrong: ${loaded.problem}`);
  return loaded.reference;
};
