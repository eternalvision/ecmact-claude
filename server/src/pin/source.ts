/** Where the copy of the reference comes from: a release on npm, or a commit until one ships it. */
export type Source =
  | {
      /** A release on npm. */
      kind: 'npm';
      /** The exact version of the release. */
      version: string;
    }
  | {
      /** A commit of the repository of the library. */
      kind: 'github';
      /** The full hash of the commit. */
      sha: string;
    };

/** The repository of the library. */
export const REPOSITORY = 'eternalvision/ecmact';

/**
 * Reads the line of `plugins/ecmact/reference.source`.
 *
 * @param text - The content of the file.
 * @returns The source it names.
 */
export const parseSource = (text: string): Source => {
  const line = text.trim();
  const release = /^npm:ecmact@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(line)?.[1];
  if (release) return { kind: 'npm', version: release };
  const sha = /^github:eternalvision\/ecmact#([0-9a-f]{40})$/.exec(line)?.[1];
  if (sha) return { kind: 'github', sha };
  throw new Error(
    `reference.source is "${line}", not "npm:ecmact@<version>" or "github:${REPOSITORY}#<full sha>"`,
  );
};

/**
 * Writes a source as the line of `reference.source`.
 *
 * @param source - The source.
 * @returns The line without a line break.
 */
export const formatSource = (source: Source): string =>
  source.kind === 'npm' ? `npm:ecmact@${source.version}` : `github:${REPOSITORY}#${source.sha}`;
