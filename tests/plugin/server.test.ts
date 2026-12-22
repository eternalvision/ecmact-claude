import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildApi } from '#server/api';
import { parseExamples } from '#server/examples';
import { readPluginReference } from '#server/reference';
import { createLookup } from '#server/tools';
import { describe, expect, it } from 'vitest';

const plugin = join(import.meta.dirname, '..', '..', 'plugins', 'ecmact');
const reference = readPluginReference(plugin);
const text = (name: string): string => reference.texts.get(name) as string;
const api = buildApi(text('api.md'), text('types.md'));
const lookup = createLookup({ env: {}, roots: async () => [], plugin: reference });

/**
 * Reads the names that a table of `api.md` lists, by the kind of table.
 *
 * @param head - The first cell of the head row: `Export` or `Area`.
 * @returns The names in backticks of the first cell (exports) or of the second (types).
 */
const names = (head: 'Export' | 'Area'): string[] => {
  const found: string[] = [];
  let inside = false;
  for (const line of text('api.md').split('\n')) {
    const cells = line.split(/(?<!\\)\|/).map((cell) => cell.trim());
    if (!line.startsWith('|')) inside = false;
    else if (cells[1] === head) inside = true;
    else if (inside && !/^-+$/.test(cells[1] as string)) {
      for (const [, name] of (cells[head === 'Export' ? 1 : 2] as string).matchAll(/`([^`]+)`/g)) {
        found.push(name as string);
      }
    }
  }
  return found;
};

describe('over the real copy of the plugin (AC-08)', () => {
  it('finds every ### entry of types.md with its declaration', () => {
    const entries = [...text('types.md').matchAll(/^### `([^`]+)`$/gm)].map((m) => m[1] as string);
    expect(entries.length).toBeGreaterThan(100);
    for (const name of entries) expect(api.get(name)?.declaration, name).toBeTruthy();
  });

  it('gives a name of an area table its summary and guide, and a type its guide and no summary', () => {
    const exports = names('Export');
    const types = names('Area');
    expect(exports.length).toBeGreaterThan(30);
    expect(types.length).toBeGreaterThan(20);
    for (const name of exports) {
      expect(api.get(name)?.summary, name).toBeTruthy();
      expect(api.get(name)?.guide, name).toMatch(/\.md$/);
    }
    for (const name of types) {
      expect(api.get(name)?.guide, name).toMatch(/\.md$/);
      expect(api.get(name)?.summary, name).toBeUndefined();
    }
  });

  it('misses no name of either table in types.md', () => {
    for (const name of [...names('Export'), ...names('Area')]) {
      expect(api.get(name)?.declaration, name).toBeTruthy();
    }
  });

  it('carries since, as a full version, on the eight exports that 3.1.2 lacks', () => {
    const withSince = [...api.values()].filter((entry) => entry.since);
    for (const entry of withSince) expect(entry.since, entry.name).toMatch(/^\d+\.\d+\.\d+/);
    expect(withSince.map((entry) => entry.name).sort()).toEqual(
      expect.arrayContaining(
        [
          'DataContext',
          'DataRoute',
          'LoadContext',
          'VirtualListOptions',
          'defineRoute',
          'match',
          'show',
          'virtualList',
        ].sort(),
      ),
    );
  });

  it('returns a section of signals.md first for "signal"', async () => {
    const { results } = await lookup.searchDocs('signal');
    expect(results[0]?.guide).toBe('signals.md');
    expect(results[0]?.url).toMatch(/^https:\/\/ecmact\.dev\/docs\/signals/);
  });

  it('lists every example of examples.md, in every group', async () => {
    const ids = [...text('examples.md').matchAll(/^<a id="([^"]+)"><\/a>$/gm)].map((m) => m[1]);
    const listed = (await lookup.listExamples()).examples;
    expect(listed.map(({ id }) => id)).toEqual(ids);
    expect(parseExamples(text('examples.md'))).toHaveLength(ids.length);
    for (const example of listed) {
      expect(example.url, example.id).toMatch(/^https:\/\/ecmact\.dev\//);
      expect(example.source).toBe(`https://ecmact.dev/llm/examples.md#${example.id}`);
    }
    expect(new Set(listed.map(({ group }) => group))).toEqual(
      new Set(['state', 'interface', 'requests', 'lifecycle']),
    );
  });

  it('has a guide behind every guide the API names', () => {
    const files = new Set(readdirSync(join(plugin, 'skills', 'ecmact', 'reference')));
    for (const entry of api.values())
      expect(files.has(entry.guide ?? 'api.md'), entry.name).toBe(true);
  });

  it('answers the cases of AC-01 to AC-03 from the real copy', async () => {
    expect(await lookup.getApi('signal')).toMatchObject({ found: true, guide: 'signals.md' });
    expect(await lookup.getApi('useState')).toMatchObject({ found: false, guide: 'signals.md' });
    expect((await lookup.getApi('useState')).nearest).toHaveLength(5);
  });
});
