import { realpathSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readInside } from '#server/safe-read';
import { parseVersion } from '#server/semver';

/** What the server knows about the ecmact of the project. */
export interface Installed {
  /** The version in `package.json`, or `null` when there is none or it is not a version. */
  version: string | null;
  /** The real directory of the package, or `null` when it is not installed. */
  directory: string | null;
}

/**
 * Finds the directory of the project: `CLAUDE_PROJECT_DIR`, else the first root the client announces, else
 * none. The working directory of the process is never used.
 *
 * @param env - The environment of the process.
 * @param roots - Asks the client for its roots as `file:` addresses.
 * @returns An absolute path, or `null`.
 */
export const projectDirectory = async (
  env: Record<string, string | undefined>,
  roots: () => Promise<string[]>,
): Promise<string | null> => {
  const fromEnv = env['CLAUDE_PROJECT_DIR'];
  if (fromEnv && isAbsolute(fromEnv)) return fromEnv;
  const first = (await roots().catch(() => [])).find((root) => root.startsWith('file:'));
  try {
    return first ? fileURLToPath(first) : null;
  } catch {
    return null;
  }
};

/**
 * Reads the installed `ecmact`: its real directory and the version of its `package.json`, which must be a
 * plain file inside that directory. Nothing else of the project is read here.
 *
 * @param project - The directory of the project, or `null`.
 * @returns The version and the directory, `null` where unknown.
 */
export const readInstalled = (project: string | null): Installed => {
  if (!project) return { version: null, directory: null };
  try {
    const directory = realpathSync(join(project, 'node_modules', 'ecmact'));
    try {
      const text = readInside(directory, join(directory, 'package.json')).toString('utf8');
      const { version } = JSON.parse(text) as { version?: unknown };
      const known = typeof version === 'string' && version.length <= 64 && parseVersion(version);
      return { version: known ? (version as string) : null, directory };
    } catch {
      return { version: null, directory };
    }
  } catch {
    return { version: null, directory: null };
  }
};
