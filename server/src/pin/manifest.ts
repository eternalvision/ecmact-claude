import { createHash } from 'node:crypto';
import { parseVersion } from '#server/semver';

/** One file of the reference as the manifest lists it. */
export interface ManifestFile {
  /** The plain file name. */
  path: string;
  /** The size in bytes. */
  bytes: number;
  /** The SHA-256 of the content, in hex. */
  sha256: string;
}

/** The manifest of a reference. */
export interface Manifest {
  /** The version of `ecmact` the reference was generated from. */
  version: string;
  /** Every file of the reference but the manifest. */
  files: ManifestFile[];
}

/** The file of the manifest. */
export const MANIFEST = 'manifest.json';

/** Listed by the manifest and carried by neither the package nor the copy, as it repeats the rest. */
export const SKIPPED = 'llms-full.txt';

/** No file of a reference is larger than this. */
export const MAX_BYTES = 1_048_576;

/**
 * Tells whether an entry of the list is a plain file name of the reference with a size and a hash.
 *
 * @param entry - The entry as parsed.
 * @returns Whether it can be trusted as a {@link ManifestFile}.
 */
const isFile = (entry: unknown): entry is ManifestFile => {
  const { path, bytes, sha256 } = (entry ?? {}) as Partial<ManifestFile>;
  return (
    typeof path === 'string' &&
    /^[a-z0-9-]+\.(md|txt|json)$/.test(path) &&
    path !== MANIFEST &&
    typeof bytes === 'number' &&
    bytes <= MAX_BYTES &&
    typeof sha256 === 'string' &&
    /^[0-9a-f]{64}$/.test(sha256)
  );
};

/**
 * Reads `manifest.json` and refuses one that could point outside the reference.
 *
 * @param text - The content of the file.
 * @returns The version and the files.
 */
export const parseManifest = (text: string): Manifest => {
  const value = (JSON.parse(text) ?? {}) as Record<string, unknown>;
  const { version, files } = value;
  if (value['package'] !== 'ecmact' || typeof version !== 'string' || !parseVersion(version)) {
    throw new Error(`${MANIFEST} names no version of ecmact`);
  }
  if (!Array.isArray(files) || !files.every(isFile)) {
    throw new Error(`${MANIFEST} lists an entry that is not a file of the reference`);
  }
  if (new Set(files.map((file) => file.path)).size !== files.length) {
    throw new Error(`${MANIFEST} lists a file twice`);
  }
  return { version, files };
};

/**
 * Compares a file with its entry of the manifest.
 *
 * @param file - The entry.
 * @param data - The content of the file, or `undefined` when there is none.
 * @returns What is wrong, with the name of the file, or `null`.
 */
export const fileProblem = (file: ManifestFile, data: Uint8Array | undefined): string | null => {
  if (!data) return `${file.path} is missing`;
  if (data.length !== file.bytes) {
    return `${file.path} has ${data.length} bytes, the manifest says ${file.bytes}`;
  }
  const hash = createHash('sha256').update(data).digest('hex');
  return hash === file.sha256 ? null : `${file.path} does not match its sha256`;
};
