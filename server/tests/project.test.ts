import { execFileSync } from 'node:child_process';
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

  it('is none for a root that is not a local path', async () => {
    expect(await projectDirectory({}, async () => ['file://server/share/app'])).toBeNull();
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
    expect(readInstalled(big.project)).toEqual({ version: null, directory: big.packageDirectory });
    const bad = makeProject(null);
    writeFileSync(join(bad.packageDirectory, 'package.json'), '{');
    expect(readInstalled(bad.project)).toEqual({ version: null, directory: bad.packageDirectory });
  });

  it('does not read a package.json that is a link out of the package', () => {
    const { project, packageDirectory } = makeProject(null);
    const outside = join(tempDirectory(), 'package.json');
    writeFileSync(outside, JSON.stringify({ version: '9.9.9' }));
    symlinkSync(outside, join(packageDirectory, 'package.json'));
    expect(readInstalled(project)).toEqual({ version: null, directory: packageDirectory });
  });

  it('does not read a package.json that is a link to a device, and does not hang on a pipe', () => {
    const device = makeProject(null);
    symlinkSync('/dev/zero', join(device.packageDirectory, 'package.json'));
    expect(readInstalled(device.project).version).toBeNull();
    const pipe = makeProject(null);
    execFileSync('mkfifo', [join(pipe.packageDirectory, 'package.json')]);
    expect(readInstalled(pipe.project)).toEqual({
      version: null,
      directory: pipe.packageDirectory,
    });
  });

  it('counts a version of more than 64 characters as unknown', () => {
    const { project, packageDirectory } = makeProject(`3.2.0-${'x'.repeat(64)}`);
    expect(readInstalled(project)).toEqual({ version: null, directory: packageDirectory });
  });
});
