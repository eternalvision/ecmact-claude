/** One export of the library as the reference describes it. */
export interface ApiEntry {
  /** The name of the export. */
  name: string;
  /** The one-line summary of `api.md`; a type has none. */
  summary?: string;
  /** The declaration and JSDoc of `types.md`. */
  declaration?: string;
  /** The version that added the export, from its `@since` tag. */
  since?: string;
  /** The file name of the guide that explains it. */
  guide?: string;
}

/** The exports of a reference by name. */
export type ApiIndex = Map<string, ApiEntry>;

/**
 * Splits a row of a Markdown table at the pipes that are not escaped.
 *
 * @param row - The line of the table.
 * @returns The trimmed cells, with `\|` turned back into `|`.
 */
const cells = (row: string): string[] =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll('\\|', '|'));

/**
 * Reads the tables of `api.md`: the exports of every area and the types of the table `Exported types`.
 *
 * @param text - The content of `api.md`.
 * @returns The entries with a summary (exports) or with only a guide (types).
 */
const parseTables = (text: string): ApiEntry[] => {
  const entries: ApiEntry[] = [];
  let kind: 'export' | 'types' | null = null;
  for (const line of text.split('\n')) {
    if (!line.startsWith('|')) {
      kind = null;
      continue;
    }
    const [first = '', second = '', third = ''] = cells(line);
    if (first === 'Export') kind = 'export';
    else if (first === 'Area') kind = 'types';
    else if (kind && !/^-+$/.test(first)) {
      const guide = /\(([a-z0-9-]+\.md)\)/.exec(third)?.[1];
      if (kind === 'export') {
        const name = /^`([^`]+)`$/.exec(first)?.[1];
        if (name) entries.push({ name, summary: second, guide });
      } else {
        for (const [, name] of second.matchAll(/`([^`]+)`/g)) {
          entries.push({ name: name as string, guide });
        }
      }
    }
  }
  return entries;
};

/**
 * Reads `types.md`: the block of every `###` entry.
 *
 * @param text - The content of `types.md`.
 * @returns The declaration and the `@since` tag by name.
 */
const parseDeclarations = (text: string): Map<string, { declaration: string; since?: string }> => {
  const found = new Map<string, { declaration: string; since?: string }>();
  let name = '';
  let block: string[] | null = null;
  for (const line of text.split('\n')) {
    if (block) {
      if (line === '```') {
        const declaration = block.join('\n');
        found.set(name, { declaration, since: /@since (\d+\.\d+\.\d+\S*)/.exec(declaration)?.[1] });
        block = null;
      } else block.push(line);
    } else if (line === '```ts' && name) block = [];
    else name = /^### `([^`]+)`$/.exec(line)?.[1] ?? (line.trim() ? '' : name);
  }
  return found;
};

/**
 * Builds the index of the exports from the two files that describe them.
 *
 * @param api - The content of `api.md`.
 * @param types - The content of `types.md`.
 * @returns Every export that either file names.
 */
export const buildApi = (api: string, types: string): ApiIndex => {
  const index: ApiIndex = new Map();
  const declarations = parseDeclarations(types);
  for (const entry of parseTables(api)) index.set(entry.name, entry);
  for (const [name, found] of declarations) index.set(name, { ...index.get(name), name, ...found });
  return index;
};

/**
 * Finds an export by its name, exactly and then without case.
 *
 * @param index - The exports.
 * @param symbol - The name that was asked for.
 * @returns The entry, or `undefined`.
 */
export const findApi = (index: ApiIndex, symbol: string): ApiEntry | undefined => {
  const low = symbol.toLowerCase();
  return index.get(symbol) ?? [...index.values()].find((entry) => entry.name.toLowerCase() === low);
};
