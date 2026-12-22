import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  TEXTS,
  makePlugin,
  makeProject,
  tempDirectory,
  writeReference,
} from '#server-tests/fixture';
import {
  NO_REFERENCE,
  readInstalledReference,
  readPluginReference,
  readReference,
} from '#server/reference';
import { describe, expect, it } from 'vitest';

/**
 * Writes a manifest of the given entries next to files.
 *
 * @param directory - The directory of the reference.
 * @param files - The entries; `data` is written when the path is a plain name.
 */
const withManifest = (
  directory: string,
  files: { path: string; data?: string; bytes?: number; sha256?: string }[],
): void => {
  mkdirSync(directory, { recursive: true });
  const listed = files.map(({ path, data = '', bytes, sha256 }) => {
    if (/^[a-z0-9-]+\.md$/.test(path)) writeFileSync(join(directory, path), data);
    return {
      path,
      bytes: bytes ?? data.length,
      sha256: sha256 ?? createHash('sha256').update(data).digest('hex'),
    };
  });
  writeFileSync(
    join(directory, 'manifest.json'),
    JSON.stringify({ package: 'ecmact', version: '3.1.2', files: listed }),
  );
};

/** The three files the server needs, as manifest entries. */
const required = ['api.md', 'types.md', 'examples.md'].map((path) => ({ path, data: 'x' }));

describe('readInstalledReference', () => {
  it('reads llm/ of the package', () => {
    const { packageDirectory } = makeProject('3.1.2', TEXTS);
    const loaded = readInstalledReference(packageDirectory);
    expect(loaded).toMatchObject({
      reference: { version: '3.1.2', label: '3.1.2', origin: 'installed' },
    });
    expect('reference' in loaded && loaded.reference.texts.has('llms-full.txt')).toBe(false);
  });

  it('says there is none when the package has no llm/', () => {
    const { packageDirectory } = makeProject('3.1.2');
    expect(readInstalledReference(packageDirectory)).toEqual({ problem: NO_REFERENCE });
  });

  it('refuses an llm/ that is a link out of the package', () => {
    const { packageDirectory } = makeProject('3.1.2');
    symlinkSync(writeReference(join(tempDirectory(), 'x')), join(packageDirectory, 'llm'));
    expect(readInstalledReference(packageDirectory)).toEqual({
      problem: 'llm/ leaves the package',
    });
  });

  it('refuses a path that climbs out, an absolute path and a nested path', () => {
    for (const path of ['../../x.md', '/etc/passwd', 'a/b.md', 'A.md', 'x.exe', 'manifest.json']) {
      const { packageDirectory } = makeProject('3.1.2');
      withManifest(join(packageDirectory, 'llm'), [...required, { path }]);
      expect(readInstalledReference(packageDirectory)).toEqual({
        problem: 'manifest.json lists an entry that is not a file of the reference',
      });
    }
  });

  it('refuses a file over the ceiling', () => {
    const { packageDirectory } = makeProject('3.1.2');
    withManifest(join(packageDirectory, 'llm'), [
      ...required,
      { path: 'big.md', bytes: 1_048_577, sha256: 'a'.repeat(64) },
    ]);
    expect(readInstalledReference(packageDirectory)).toHaveProperty('problem');
    const real = makeProject('3.1.2');
    withManifest(join(real.packageDirectory, 'llm'), [
      ...required,
      { path: 'big.md', data: 'x'.repeat(1_048_577), bytes: 1 },
    ]);
    expect(readInstalledReference(real.packageDirectory)).toHaveProperty(
      'problem',
      expect.stringContaining('is not a file of at most 1048576 bytes'),
    );
  });

  it('refuses a file with another hash, and a manifest that lacks a required file', () => {
    const { packageDirectory } = makeProject('3.1.2');
    withManifest(join(packageDirectory, 'llm'), [
      ...required,
      { path: 'signals.md', data: 'x', sha256: 'b'.repeat(64) },
    ]);
    expect(readInstalledReference(packageDirectory)).toEqual({
      problem: 'signals.md does not match its sha256',
    });
    const lacking = makeProject('3.1.2');
    withManifest(join(lacking.packageDirectory, 'llm'), [{ path: 'api.md', data: 'x' }]);
    expect(readInstalledReference(lacking.packageDirectory)).toEqual({
      problem: 'the manifest lists no types.md',
    });
  });

  it('refuses a listed file that is a link out of the package', () => {
    const { packageDirectory } = makeProject('3.1.2', TEXTS);
    const outside = join(tempDirectory(), 'signals.md');
    writeFileSync(outside, TEXTS['signals.md'] ?? '');
    const inside = join(packageDirectory, 'llm', 'signals.md');
    rmSync(inside);
    symlinkSync(outside, inside);
    expect(readInstalledReference(packageDirectory)).toEqual({
      problem: `${inside} leaves ${packageDirectory}`,
    });
  });

  it('refuses a listed file that is a link into a sibling directory of the package', () => {
    const { project, packageDirectory } = makeProject('3.1.2', TEXTS);
    const sibling = join(project, 'node_modules', 'ecmact-evil');
    mkdirSync(sibling);
    writeFileSync(join(sibling, 'signals.md'), TEXTS['signals.md'] ?? '');
    const inside = join(packageDirectory, 'llm', 'signals.md');
    rmSync(inside);
    symlinkSync(join(sibling, 'signals.md'), inside);
    expect(readInstalledReference(packageDirectory)).toHaveProperty('problem');
  });

  it('refuses an llm/ that is a link into a sibling directory of the package', () => {
    const { project, packageDirectory } = makeProject('3.1.2');
    const sibling = join(project, 'node_modules', 'ecmact-evil');
    writeReference(join(sibling, 'llm'));
    symlinkSync(join(sibling, 'llm'), join(packageDirectory, 'llm'));
    expect(readInstalledReference(packageDirectory)).toEqual({
      problem: 'llm/ leaves the package',
    });
  });

  it('refuses a listed file that is a pipe', () => {
    const { packageDirectory } = makeProject('3.1.2', TEXTS);
    const inside = join(packageDirectory, 'llm', 'signals.md');
    rmSync(inside);
    execFileSync('mkfifo', [inside]);
    expect(readInstalledReference(packageDirectory)).toHaveProperty(
      'problem',
      expect.stringContaining('is not a file'),
    );
  });

  it('refuses a manifest that lists too many files, or files of too much together', () => {
    const many = makeProject('3.1.2');
    withManifest(join(many.packageDirectory, 'llm'), [
      ...required,
      ...Array.from({ length: 65 }, (_, i) => ({ path: `f${i}.md`, data: 'x' })),
    ]);
    expect(readInstalledReference(many.packageDirectory)).toEqual({
      problem: 'the manifest lists more than 64 files',
    });
    const big = makeProject('3.1.2');
    withManifest(join(big.packageDirectory, 'llm'), [
      ...required,
      ...Array.from({ length: 5 }, (_, i) => ({ path: `f${i}.md`, data: 'x', bytes: 1_000_000 })),
    ]);
    expect(readInstalledReference(big.packageDirectory)).toEqual({
      problem: 'the files of the manifest are over 4194304 bytes together',
    });
  });

  it('refuses a manifest that is not JSON', () => {
    const { packageDirectory } = makeProject('3.1.2');
    mkdirSync(join(packageDirectory, 'llm'));
    writeFileSync(join(packageDirectory, 'llm', 'manifest.json'), '{');
    expect(readInstalledReference(packageDirectory)).toHaveProperty('problem');
  });
});

describe('readReference', () => {
  it('refuses a listed name that is a directory', () => {
    const root = tempDirectory();
    const directory = join(root, 'ref');
    withManifest(directory, required);
    mkdirSync(join(directory, 'dir.md'));
    writeFileSync(
      join(directory, 'manifest.json'),
      JSON.stringify({
        package: 'ecmact',
        version: '3.1.2',
        files: [{ path: 'dir.md', bytes: 0, sha256: 'a'.repeat(64) }],
      }),
    );
    expect(readReference(directory, root, 'plugin')).toHaveProperty('problem');
  });
});

describe('readPluginReference', () => {
  it('labels a release by its version', () => {
    expect(readPluginReference(makePlugin()).label).toBe('3.1.2');
  });

  it('labels a commit pin <version>+main.<seven characters>', () => {
    const sha = `${'0123456789abcdef'.repeat(3)}`.slice(0, 40);
    expect(readPluginReference(makePlugin(`github:eternalvision/ecmact#${sha}`))).toMatchObject({
      version: '3.1.2',
      label: '3.1.2+main.0123456',
      origin: 'plugin',
    });
  });

  it('throws when the copy of the plugin is wrong', () => {
    const root = makePlugin();
    writeFileSync(join(root, 'skills', 'ecmact', 'reference', 'signals.md'), 'changed');
    expect(() => readPluginReference(root)).toThrow('the reference of the plugin is wrong');
  });
});
