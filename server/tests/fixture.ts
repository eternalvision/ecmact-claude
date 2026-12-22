import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reference } from '#server-tests/pin/fixture';

/** A small reference: two guides, the two files of the API and the examples. */
export const TEXTS: Record<string, string> = {
  'signals.md': [
    '# Signals',
    '',
    '> State that updates what reads it.',
    '',
    '<a id="creating"></a>',
    '## Creating a signal',
    '',
    'Call `signal(0)` to make one.',
    '',
    '```ts',
    '## not a heading',
    '```',
    '',
    '<a id="reading"></a>',
    '### Reading',
    '',
    'Read `.value`.',
  ].join('\n'),
  'components.md':
    '# Components\n\n> Elements.\n\n<a id="slots"></a>\n## Slots\n\nA slot shows children. A signal may feed one.\n',
  'api.md': [
    '# API reference',
    '',
    '> Every export.',
    '',
    '```ts',
    '| not | a | table |',
    '```',
    '',
    '<a id="signals"></a>',
    '## Signals',
    '',
    '| Export | What it is | Read |',
    '| --- | --- | --- |',
    '| `signal` | Creates a signal: `a \\| b`. | [docs](signals.md) |',
    '| `show` | Shows content. | [docs](components.md) |',
    '| no name | skipped | [docs](signals.md) |',
    '',
    '## Exported types',
    '',
    '| Area | Types | Read |',
    '| --- | --- | --- |',
    '| Signals | `Signal`, `Getter` | [docs](signals.md) |',
    '',
    '## Next step',
    '',
    'Read on.',
  ].join('\n'),
  'types.md': [
    '# Types',
    '',
    '## Signals',
    '',
    '### `signal`',
    '',
    '```ts',
    '/** Creates a signal. */',
    'export declare const signal: <T>(value: T) => Signal<T>;',
    '```',
    '',
    '### `show`',
    '',
    '```ts',
    '/**',
    ' * Shows content.',
    ' * @since 3.2.0',
    ' */',
    'export declare const show: () => void;',
    '```',
    '',
    '### `Signal`',
    '',
    '```ts',
    'interface Signal<T> { value: T }',
    '```',
    '',
    '### `orphan`',
    '',
    '```ts',
    'declare const orphan: 1;',
    '```',
  ].join('\n'),
  'examples.md': [
    '# Examples',
    '',
    '## state',
    '',
    'Examples of state.',
    '',
    '<a id="counter"></a>',
    '### Counter',
    '',
    'A count. Guide: [signals](signals.md). Running: https://ecmact.dev/examples#counter',
    '',
    '```ts title="counter.ts"',
    '## inside code',
    '```',
    '',
    '## requests',
    '',
    '<a id="load"></a>',
    '### Load',
    '',
    'Loads. Running: https://evil.example/x',
    '',
    '<a id="plain"></a>',
    '### Plain',
    '',
    'No address.',
  ].join('\n'),
  'llms-full.txt': 'everything\n',
};

/**
 * Writes a small reference into a directory.
 *
 * @param directory - Where to write; it is created.
 * @param texts - The files by name.
 * @param version - The version in the manifest.
 * @returns The directory.
 */
export const writeReference = (
  directory: string,
  texts: Record<string, string> = TEXTS,
  version = '3.1.2',
): string => {
  mkdirSync(directory, { recursive: true });
  for (const [name, data] of reference(texts, version)) writeFileSync(join(directory, name), data);
  return directory;
};

/**
 * Makes an empty temporary directory.
 *
 * @returns Its real path.
 */
export const tempDirectory = (): string =>
  realpathSync(mkdtempSync(join(tmpdir(), 'ecmact-server-')));

/**
 * Makes a project with `ecmact` installed.
 *
 * @param version - The version in its `package.json`, or `null` for none.
 * @param texts - The reference in `llm/`, or `null` for none.
 * @returns The directory of the project and that of the package.
 */
export const makeProject = (
  version: string | null = '3.1.2',
  texts: Record<string, string> | null = null,
): { project: string; packageDirectory: string } => {
  const project = tempDirectory();
  const packageDirectory = join(project, 'node_modules', 'ecmact');
  mkdirSync(packageDirectory, { recursive: true });
  if (version) writeFileSync(join(packageDirectory, 'package.json'), JSON.stringify({ version }));
  if (texts) writeReference(join(packageDirectory, 'llm'), texts, version ?? '3.1.2');
  return { project, packageDirectory };
};

/**
 * Makes a plugin directory with a reference, a source line and a manifest of the plugin.
 *
 * @param source - The line of `reference.source`.
 * @returns The directory of the plugin.
 */
export const makePlugin = (source = 'npm:ecmact@3.1.2'): string => {
  const root = tempDirectory();
  writeReference(join(root, 'skills', 'ecmact', 'reference'));
  writeFileSync(join(root, 'reference.source'), `${source}\n`);
  mkdirSync(join(root, '.claude-plugin'));
  writeFileSync(join(root, '.claude-plugin', 'plugin.json'), JSON.stringify({ version: '0.2.0' }));
  return root;
};
