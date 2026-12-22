import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

/** A package whose code is inside the bundle. */
interface Bundled {
  /** Its name. */
  name: string;
  /** Its version. */
  version: string;
  /** Its licence identifier. */
  license: string;
  /** The text of its licence file, empty when it has none. */
  text: string;
}

/**
 * Finds the package that a file of `node_modules` belongs to.
 *
 * @param file - The path of the file.
 * @returns The directory of the package, or `null` for a file of the plugin repository itself.
 */
const packageOf = (file: string): string | null => {
  const marker = `node_modules${sep}`;
  const at = file.lastIndexOf(marker);
  if (at < 0) return null;
  const rest = file.slice(at + marker.length).split(/[\\/]/);
  const parts = rest[0]?.startsWith('@') ? 2 : 1;
  return file.slice(0, at + marker.length) + rest.slice(0, parts).join('/');
};

/**
 * Reads the name, version and licence of a package.
 *
 * @param directory - The directory of the package.
 * @returns What the notice needs.
 */
const describePackage = (directory: string): Bundled => {
  const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8')) as {
    name: string;
    version: string;
    license?: string;
  };
  const licence = readdirSync(directory).find((name) => /^(licen[cs]e|copying)/i.test(name));
  return {
    name: manifest.name,
    version: manifest.version,
    license: manifest.license ?? 'see its licence',
    text: licence ? readFileSync(join(directory, licence), 'utf8').trim() : '',
  };
};

/**
 * Writes the licence notices of the packages inside the bundle next to it.
 *
 * @param fileName - The file to write beside the bundle.
 * @returns A Vite plugin.
 */
export const notices = (fileName: string): Plugin => ({
  name: 'ecmact-notices',
  apply: 'build',
  /**
   * Collects the packages of the chunks and emits the notices.
   *
   * @param _options - The output options, unused.
   * @param bundle - The chunks and assets of the build.
   */
  generateBundle(_options, bundle) {
    const directories = new Set<string>();
    for (const chunk of Object.values(bundle)) {
      if (chunk.type !== 'chunk') continue;
      for (const id of Object.keys(chunk.modules)) {
        const directory = packageOf(id.split('?')[0] ?? id);
        if (directory) directories.add(directory);
      }
    }
    const packages = [
      ...new Map(
        [...directories].map(describePackage).map((p) => [`${p.name}@${p.version}`, p]),
      ).values(),
    ].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
    const text = [
      '# Notices',
      '',
      'The file `server.mjs` contains the code of these packages. Their licences follow.',
      '',
      ...packages.flatMap((pack) => [
        `## ${pack.name} ${pack.version} (${pack.license})`,
        '',
        pack.text ? pack.text.replace(/^/gm, '    ') : '    (no licence file in the package)',
        '',
      ]),
    ].join('\n');
    this.emitFile({ type: 'asset', fileName, source: text });
  },
});
