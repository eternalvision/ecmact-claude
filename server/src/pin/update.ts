import { compareVersions } from '#server/semver';

/**
 * Reads the status of a comparison of GitHub, `compare/<base>...<head>`.
 *
 * @param status - The status the API answers.
 * @returns Whether the head contains the base.
 */
export const holds = (status: string): boolean => status === 'ahead' || status === 'identical';

/**
 * Tells whether a release must not replace the copy, so that a sync never moves back.
 *
 * @param copied - The version of the manifest of the copy.
 * @param release - The newest release.
 * @returns Whether the release is older than the copy.
 */
export const keepsPinned = (copied: string, release: string): boolean =>
  compareVersions(release, copied) < 0;

/**
 * Raises the patch of the version of `plugin.json`; installed users get a change only with a new version.
 *
 * @param text - The content of the file.
 * @returns The content with the next patch version.
 */
export const bumpPatch = (text: string): string => {
  const pattern = /("version": "\d+\.\d+\.)(\d+)(")/;
  if (!pattern.test(text)) throw new Error('plugin.json has no version to raise');
  return text.replace(
    pattern,
    (_line, start: string, patch: string, end: string) => `${start}${Number(patch) + 1}${end}`,
  );
};
