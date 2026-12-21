import { MANIFEST, SKIPPED, fileProblem, parseManifest } from '#server/pin/manifest';
import { compareVersions } from '#server/semver';

/** The files of a reference by name. */
export type Files = Map<string, Uint8Array>;

/**
 * Reads the reference of a source and checks every file against the manifest.
 *
 * @param read - Returns the content of a file of the source by its plain name.
 * @returns The files of the copy; rejects, with nothing to write, when one is wrong.
 */
export const fetchCopy = async (read: (path: string) => Promise<Uint8Array>): Promise<Files> => {
  const manifest = await read(MANIFEST);
  const copy: Files = new Map([[MANIFEST, manifest]]);
  for (const file of parseManifest(new TextDecoder().decode(manifest)).files) {
    if (file.path === SKIPPED) continue;
    const data = await read(file.path);
    const problem = fileProblem(file, data);
    if (problem) throw new Error(problem);
    copy.set(file.path, data);
  }
  return copy;
};

/**
 * Compares a copy with its own manifest.
 *
 * @param copy - The files of the copy.
 * @returns What is wrong, one line per file.
 */
export const copyProblems = (copy: Files): string[] => {
  const manifest = copy.get(MANIFEST);
  if (!manifest) return [`${MANIFEST} is missing`];
  const files = parseManifest(new TextDecoder().decode(manifest)).files.filter(
    (file) => file.path !== SKIPPED,
  );
  const listed = new Set([MANIFEST, ...files.map((file) => file.path)]);
  return [
    ...files.map((file) => fileProblem(file, copy.get(file.path))).filter((line) => line !== null),
    ...[...copy.keys()]
      .filter((path) => !listed.has(path))
      .map((path) => `${path} is not in the manifest`),
  ];
};

/**
 * Compares the copy with the files of its source.
 *
 * @param source - The files of the source.
 * @param copy - The files of the copy.
 * @returns What differs, one line per file.
 */
export const differences = (source: Files, copy: Files): string[] =>
  [...new Set([...source.keys(), ...copy.keys()])].sort().flatMap((path) => {
    const [from, to] = [source.get(path), copy.get(path)];
    if (!from) return [`${path} is not in the source`];
    if (!to) return [`${path} is missing from the copy`];
    return Buffer.from(from).equals(Buffer.from(to)) ? [] : [`${path} differs from the source`];
  });

/**
 * Tells whether a copy lags behind the newest release, so that it may not know a released export.
 *
 * @param state - The versions to compare.
 * @param state.version - The version of the manifest of the copy.
 * @param state.newest - The newest release of `ecmact`.
 * @param state.containsRelease - For a commit source, whether the commit holds the tag of that release.
 * @returns What is wrong, or `null`.
 */
export const staleness = ({
  version,
  newest,
  containsRelease = true,
}: {
  version: string;
  newest: string;
  containsRelease?: boolean;
}): string | null => {
  if (compareVersions(version, newest) < 0) {
    return `the copy is of ${version}, older than the newest release ${newest}`;
  }
  return containsRelease
    ? null
    : `the pinned commit does not contain v${newest}, the newest release`;
};
