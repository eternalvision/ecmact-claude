/** Major, minor and patch of a version. */
export type Version = [number, number, number];

/**
 * Reads a version; a pre-release or build part is left out.
 *
 * @param text - A version such as `3.2.0` or `3.2.0-beta.1`.
 * @returns The three numbers, or `null` when the text is not a version.
 */
export const parseVersion = (text: string): Version | null => {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:[-+][0-9A-Za-z.+-]*)?$/.exec(text);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
};

/**
 * Compares two versions by major, minor and patch.
 *
 * @param left - The first version.
 * @param right - The second version.
 * @returns A negative number when `left` is older, a positive one when newer, else zero.
 */
export const compareVersions = (left: string, right: string): number => {
  const [a, b] = [left, right].map((text) => {
    const version = parseVersion(text);
    if (!version) throw new Error(`"${text}" is not a version`);
    return version;
  }) as [Version, Version];
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
};
