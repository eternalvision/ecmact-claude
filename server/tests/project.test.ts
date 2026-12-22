import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeProject, tempDirectory } from '#server-tests/fixture';
import { projectDirectory, readInstalled } from '#server/project';
import { describe, expect, it } from 'vitest';

const noRoots = async (): Promise<string[]> => [];

describe('projectDirectory', () => {
  it('prefers CLAUDE_PROJECT_DIR', async () => {
    const roots = async (): Promise<string[]> => ['file:///other'];
    expect(await projectDirectory({ CLAUDE_PROJECT_DIR: '/work/app' }, roots)).toBe('/work/app');
  });

  it('falls back to the first file root', async () => {
    const roots = async (): Promise<string[]> => ['https://x', pathToFileURL('/work/app').href];
    expect(await projectDirectory({}, roots)).toBe('/work/app');
    expect(await projectDirectory({ CLAUDE_PROJECT_DIR: 'relative' }, roots)).toBe('/work/app');
  });

  it('is none without the variable and without roots, and never the working directory', async () => {
    expect(await projectDirectory({}, noRoots)).toBeNull();
    expect(await projectDirectory({ CLAUDE_PROJECT_DIR: '' }, noRoots)).toBeNull();
    expect(await projectDirectory({}, async () => ['https://x'])).toBeNull();
  });

  it('is none when the client cannot list roots', async () => {
    const fails = async (): Promise<string[]> => {
      throw new Error('no roots');
    };
    expect(await projectDirectory({}, fails)).toBeNull();
  });
});

describe('readInstalled', () => {
  it('reads the version of the package', () => {
    const { project, packageDirectory } = makeProject('3.2.0-beta.1');
    expect(readInstalled(project)).toEqual({
      version: '3.2.0-beta.1',
      directory: packageDirectory,
    });
  });

  it('follows a link, as pnpm installs', () => {
    const store = tempDirectory();
    writeFileSync(join(store, 'package.json'), JSON.stringify({ version: '3.1.2' }));
    const project = tempDirectory();
    mkdirSync(join(project, 'node_modules'));
    symlinkSync(store, join(project, 'node_modules', 'ecmact'));
    expect(readInstalled(project)).toEqual({ version: '3.1.2', directory: store });
  });

  it('knows nothing without a project or a package', () => {
    expect(readInstalled(null)).toEqual({ version: null, directory: null });
    expect(readInstalled(tempDirectory())).toEqual({ version: null, directory: null });
  });

  it('counts a version that cannot be read as unknown', () => {
    for (const version of ['latest', 3, null]) {
      const { project, packageDirectory } = makeProject(null);
      writeFileSync(join(packageDirectory, 'package.json'), JSON.stringify({ version }));
      expect(readInstalled(project)).toEqual({ version: null, directory: packageDirectory });
    }
  });

  it('refuses a package.json over the ceiling and one that is not JSON', () => {
    const big = makeProject(null);
    writeFileSync(join(big.packageDirectory, 'package.json'), ' '.repeat(1_048_577));
    expect(readInstalled(big.project).version).toBeNull();
    const bad = makeProject(null);
    writeFileSync(join(bad.packageDirectory, 'package.json'), '{');
    expect(readInstalled(bad.project)).toEqual({ version: null, directory: null });
  });
});
