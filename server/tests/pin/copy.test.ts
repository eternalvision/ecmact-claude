import { copyProblems, differences, fetchCopy, staleness } from '#server/pin/copy';
import { describe, expect, it } from 'vitest';
import { reference } from '#server-tests/pin/fixture';

const reader = (files: Map<string, Uint8Array>) => async (path: string) => {
  const data = files.get(path);
  if (!data) throw new Error(`no ${path}`);
  return data;
};

const text = (value: string) => new TextEncoder().encode(value);

describe('fetchCopy', () => {
  it('takes every listed file but llms-full.txt, and the manifest', async () => {
    const copy = await fetchCopy(reader(reference()));
    expect([...copy.keys()].sort()).toEqual(['manifest.json', 'signals.md']);
  });

  it('refuses a file that does not match the manifest', async () => {
    const files = reference().set('signals.md', text('# Changed\n'));
    await expect(fetchCopy(reader(files))).rejects.toThrow('signals.md');
  });

  it('refuses a listed path that is not a plain file name before it reads it', async () => {
    const files = reference({ '../escape.md': 'x' });
    const read: string[] = [];
    await expect(
      fetchCopy((path) => {
        read.push(path);
        return reader(files)(path);
      }),
    ).rejects.toThrow('manifest.json');
    expect(read).toEqual(['manifest.json']);
  });
});

describe('copyProblems', () => {
  it('finds nothing in a whole copy', async () => {
    expect(copyProblems(await fetchCopy(reader(reference())))).toEqual([]);
  });

  it('names a file with one changed byte, a missing one and one nobody listed', async () => {
    const copy = await fetchCopy(reader(reference({ 'a.md': 'aa', 'b.md': 'bb' })));
    copy.set('a.md', text('ab')).set('extra.md', text('x')).delete('b.md');
    expect(copyProblems(copy)).toEqual([
      'a.md does not match its sha256',
      'b.md is missing',
      'extra.md is not in the manifest',
    ]);
  });

  it('reports a copy without a manifest', () => {
    expect(copyProblems(new Map())).toEqual(['manifest.json is missing']);
  });
});

describe('differences', () => {
  it('names what differs from the source', () => {
    const source = new Map([
      ['a.md', text('a')],
      ['b.md', text('b')],
    ]);
    const copy = new Map([
      ['a.md', text('z')],
      ['c.md', text('c')],
    ]);
    expect(differences(source, source)).toEqual([]);
    expect(differences(source, copy)).toEqual([
      'a.md differs from the source',
      'b.md is missing from the copy',
      'c.md is not in the source',
    ]);
  });
});

describe('staleness', () => {
  it('accepts a copy as new as the newest release or newer', () => {
    expect(staleness({ version: '3.1.2', newest: '3.1.2' })).toBeNull();
    expect(staleness({ version: '3.2.0', newest: '3.1.2', containsRelease: true })).toBeNull();
  });

  it('names both versions of an older copy', () => {
    expect(staleness({ version: '3.1.2', newest: '3.2.0' })).toContain('3.1.2');
    expect(staleness({ version: '3.1.2', newest: '3.2.0' })).toContain('3.2.0');
  });

  it('refuses a commit that does not contain the tag of the newest release', () => {
    expect(staleness({ version: '3.1.2', newest: '3.1.2', containsRelease: false })).toContain(
      'v3.1.2',
    );
  });
});
