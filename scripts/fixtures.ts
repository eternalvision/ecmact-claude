import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { FIXTURE_NAMES } from '#scripts/eval-args';

/** The versions that every fixture is built with, so a run does not change with the registry (PL22). `ecmact` is installed with `--save-exact`. */
export const PINS = { createEcmact: '0.5.1', ecmact: '3.1.2' } as const;

/** The folder of the built fixtures; not committed. */
export const FIXTURES_DIR = join(import.meta.dirname, '..', '.eval-fixtures');

/** The committed projects that a copy fixture starts from. */
export const SOURCE_DIR = join(import.meta.dirname, '..', 'fixtures');

/** One fixture project: made by the scaffolder, or copied from `fixtures/`. */
export type FixtureSpec = ScaffoldFixture | CopyFixture;

/** A fixture made by the scaffolder. */
export interface ScaffoldFixture {
  /** The folder name in `.eval-fixtures/`. */
  name: string;
  /** Discriminator. */
  kind: 'scaffold';
  /** The template of `create-ecmact`. */
  template: 'app' | 'widget';
}

/** A fixture copied from `fixtures/`. */
export interface CopyFixture {
  /** The folder name in `.eval-fixtures/`. */
  name: string;
  /** Discriminator. */
  kind: 'copy';
  /** The folder of `fixtures/` to copy. */
  from: string;
}

/** The fixtures of the cases of section 7.5. */
export const FIXTURES: readonly FixtureSpec[] = [
  { name: 'app', kind: 'scaffold', template: 'app' },
  { name: 'widget', kind: 'scaffold', template: 'widget' },
  { name: 'review-rules', kind: 'copy', from: 'review-rules' },
  { name: 'react-habits', kind: 'copy', from: 'react-habits' },
];

/** A fixture that could not be built: an error of the fixture, not a failure of the plugin (AC-03). */
export class FixtureError extends Error {
  /** The class name, for messages. */
  override name = 'FixtureError';
}

/** The result of a command. */
export interface RunResult {
  /** The exit status; `null` when the process was killed. */
  status: number | null;
  /** Its output, both streams. */
  output: string;
}

/** What a build of fixtures needs from the machine, so a test can replace it. */
export interface Io {
  /** Runs a command and returns its exit status and its output. */
  run: (command: string, args: string[], cwd: string) => RunResult;
  /** Deletes a folder if it exists. */
  remove: (path: string) => void;
  /** Copies a folder. */
  copy: (from: string, to: string) => void;
  /** Reads a JSON file; throws when it is missing. */
  readJson: (path: string) => Record<string, unknown>;
}

/**
 * Runs a command.
 *
 * @param command - The program.
 * @param args - Its arguments.
 * @param cwd - The folder to run in.
 * @returns The exit status and the output.
 */
const runCommand = (command: string, args: string[], cwd: string): RunResult => {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout}${result.stderr}`.trim() };
};

/**
 * Deletes a folder.
 *
 * @param path - The folder.
 */
const removeFolder = (path: string): void => rmSync(path, { recursive: true, force: true });

/**
 * Copies a folder.
 *
 * @param from - The source.
 * @param to - The target.
 */
const copyFolder = (from: string, to: string): void => cpSync(from, to, { recursive: true });

/**
 * Reads a JSON file.
 *
 * @param path - The file.
 * @returns Its content.
 */
const readJsonFile = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;

/** The real machine. */
export const realIo: Io = {
  run: runCommand,
  remove: removeFolder,
  copy: copyFolder,
  readJson: readJsonFile,
};

/**
 * The arguments of the scaffolder for a fixture, without a prompt and without Tailwind.
 *
 * @param spec - A scaffold fixture.
 * @returns The arguments of `npm`.
 */
export const scaffoldArgs = (spec: ScaffoldFixture): string[] => [
  'create',
  `ecmact@${PINS.createEcmact}`,
  spec.name,
  '--',
  '--template',
  spec.template,
  ...(spec.template === 'app' ? ['--no-tailwind'] : []),
  '--yes',
];

/**
 * Throws a fixture error when a step failed.
 *
 * @param spec - The fixture.
 * @param step - The name of the step.
 * @param result - What the command returned.
 */
const ensure = (spec: FixtureSpec, step: string, result: RunResult): void => {
  if (result.status !== 0) {
    throw new FixtureError(
      `fixture ${spec.name}: ${step} failed (exit ${result.status}): ${result.output.slice(-400)}`,
    );
  }
};

/**
 * Builds one fixture: scaffolds or copies it, installs the dependencies, and checks what the cases rely on.
 *
 * @param spec - The fixture.
 * @param root - The folder of the built fixtures.
 * @param io - The machine.
 * @throws {FixtureError} when a step fails or the result is not what the cases expect.
 */
export const buildFixture = (spec: FixtureSpec, root: string, io: Io = realIo): void => {
  const target = join(root, spec.name);
  io.remove(target);
  try {
    build(spec, target, root, io);
  } catch (error) {
    io.remove(target); // a half-built fixture must not look like a built one
    throw error;
  }
};

/**
 * The steps of `buildFixture`.
 *
 * @param spec - The fixture.
 * @param target - Its folder.
 * @param root - The folder of the built fixtures.
 * @param io - The machine.
 */
const build = (spec: FixtureSpec, target: string, root: string, io: Io): void => {
  if (spec.kind === 'copy') {
    io.copy(join(SOURCE_DIR, spec.from), target);
    return;
  }
  ensure(spec, 'scaffold', io.run('npm', scaffoldArgs(spec), root));
  ensure(
    spec,
    'install',
    io.run('npm', ['install', '--save-exact', `ecmact@${PINS.ecmact}`], target),
  );
  let installed: unknown;
  let scripts: unknown;
  try {
    installed = io.readJson(join(target, 'node_modules', 'ecmact', 'package.json'))['version'];
    scripts = io.readJson(join(target, 'package.json'))['scripts'];
  } catch (error) {
    throw new FixtureError(
      `fixture ${spec.name}: cannot read the installed project: ${(error as Error).message}`,
    );
  }
  if (installed !== PINS.ecmact) {
    throw new FixtureError(
      `fixture ${spec.name}: ecmact ${String(installed)} is installed, ${PINS.ecmact} is pinned`,
    );
  }
  if (typeof scripts !== 'object' || scripts === null || !('check' in scripts)) {
    throw new FixtureError(`fixture ${spec.name}: the project has no script "check"`);
  }
};

/**
 * Builds every fixture and collects the errors, so one bad install does not hide the others.
 *
 * @param root - The folder of the built fixtures.
 * @param io - The machine.
 * @param specs - The fixtures to build.
 * @returns The messages of the fixtures that failed; empty when all are built.
 */
export const buildAll = (
  root: string,
  io: Io = realIo,
  specs: readonly FixtureSpec[] = FIXTURES,
): string[] => {
  const errors: string[] = [];
  for (const spec of specs) {
    try {
      buildFixture(spec, root, io);
    } catch (error) {
      errors.push((error as Error).message);
    }
  }
  return errors;
};

if (import.meta.main) {
  const names = new Set<string>(FIXTURE_NAMES);
  if (FIXTURES.some((spec) => !names.has(spec.name)) || names.size !== FIXTURES.length) {
    throw new Error('FIXTURES and FIXTURE_NAMES differ');
  }
  realIo.run('mkdir', ['-p', FIXTURES_DIR], '.');
  const errors = buildAll(FIXTURES_DIR);
  for (const message of errors) console.error(message);
  process.exitCode = errors.length > 0 ? 1 : 0;
}
