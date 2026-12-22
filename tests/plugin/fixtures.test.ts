import { join } from 'node:path';
import {
  buildAll,
  buildFixture,
  FIXTURES,
  FixtureError,
  PINS,
  scaffoldArgs,
  SOURCE_DIR,
  type FixtureSpec,
  type Io,
} from '#scripts/fixtures';
import { describe, expect, it } from 'vitest';

interface Result {
  status: number | null;
  output: string;
}

/**
 * A fake machine that records what ran and answers from tables.
 *
 * @param options - What fails or what the installed project looks like.
 * @param options.fail - The command word (`create` or `install`) that exits with 1.
 * @param options.version - The installed version of ecmact.
 * @param options.scripts - The scripts of the project.
 * @returns The fake and its log.
 */
const fake = (
  options: { fail?: string; version?: string; scripts?: Record<string, string> } = {},
): { io: Io; log: string[] } => {
  const log: string[] = [];
  const io: Io = {
    run: (command, args, cwd): Result => {
      log.push(`${command} ${args.join(' ')} @${cwd}`);
      return options.fail && args[0] === options.fail
        ? { status: 1, output: 'ERR! network' }
        : { status: 0, output: '' };
    },
    remove: (path) => void log.push(`rm ${path}`),
    copy: (from, to) => void log.push(`cp ${from} ${to}`),
    readJson: (path) => {
      if (path.endsWith(join('ecmact', 'package.json')))
        return { version: options.version ?? PINS.ecmact };
      if (path.endsWith('package.json')) return { scripts: options.scripts ?? { check: 'x' } };
      throw new Error(`no ${path}`);
    },
  };
  return { io, log };
};

const app: FixtureSpec = { name: 'app', kind: 'scaffold', template: 'app' };

describe('fixtures (US9 AC-03)', () => {
  it('scaffolds with pinned versions, no prompt, and no Tailwind flag for a widget', () => {
    expect(scaffoldArgs({ name: 'app', kind: 'scaffold', template: 'app' })).toEqual([
      'create',
      `ecmact@${PINS.createEcmact}`,
      'app',
      '--',
      '--template',
      'app',
      '--no-tailwind',
      '--yes',
    ]);
    expect(scaffoldArgs({ name: 'widget', kind: 'scaffold', template: 'widget' })).not.toContain(
      '--no-tailwind',
    );
  });

  it('builds a scaffold fixture: scaffold, install, then the checks', () => {
    const { io, log } = fake();
    buildFixture(app, '/r', io);
    expect(log[0]).toBe('rm /r/app');
    expect(log[1]).toContain('npm create ecmact@');
    expect(log[2]).toBe(`npm install --save-exact ecmact@${PINS.ecmact} @/r/app`);
  });

  it('copies a copy fixture and installs nothing', () => {
    const { io, log } = fake();
    buildFixture({ name: 'review-rules', kind: 'copy', from: 'review-rules' }, '/r', io);
    expect(log).toEqual([
      'rm /r/review-rules',
      `cp ${join(SOURCE_DIR, 'review-rules')} /r/review-rules`,
    ]);
  });

  it('reports a failed install as an error of the fixture, naming it', () => {
    const { io } = fake({ fail: 'install' });
    expect(() => buildFixture(app, '/r', io)).toThrow(FixtureError);
    expect(() => buildFixture(app, '/r', io)).toThrow(
      /fixture app: install failed \(exit 1\).*network/,
    );
  });

  it('leaves no folder behind when a fixture fails', () => {
    const { io, log } = fake({ fail: 'install' });
    expect(() => buildFixture(app, '/r', io)).toThrow(FixtureError);
    expect(log.at(-1)).toBe('rm /r/app');
  });

  it('reports a failed scaffold, a wrong version, a missing check and an unreadable project', () => {
    expect(() => buildFixture(app, '/r', fake({ fail: 'create' }).io)).toThrow('scaffold failed');
    expect(() => buildFixture(app, '/r', fake({ version: '3.1.1' }).io)).toThrow(
      '3.1.1 is installed',
    );
    expect(() => buildFixture(app, '/r', fake({ scripts: {} }).io)).toThrow('no script "check"');
    const { io } = fake();
    io.readJson = () => {
      throw new Error('ENOENT');
    };
    expect(() => buildFixture(app, '/r', io)).toThrow('cannot read the installed project');
    io.readJson = () => ({ version: PINS.ecmact, scripts: null });
    expect(() => buildFixture(app, '/r', io)).toThrow('no script "check"');
  });

  it('collects the errors of every fixture, so one bad install hides no other', () => {
    expect(buildAll('/r', fake({ fail: 'install' }).io)).toHaveLength(2);
    expect(buildAll('/r', fake().io)).toEqual([]);
  });

  it('lists the fixtures that the cases copy', () => {
    expect(FIXTURES.map((f) => f.name)).toEqual(['app', 'widget', 'review-rules', 'react-habits']);
  });
});
