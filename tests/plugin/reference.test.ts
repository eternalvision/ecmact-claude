import { readFileSync } from 'node:fs';
import { copyProblems } from '#server/pin/copy';
import { parseSource } from '#server/pin/source';
import { SOURCE_FILE, readCopy } from '#scripts/io';
import { describe, expect, it } from 'vitest';

describe('the copy of the reference', () => {
  it('equals its own manifest, without llms-full.txt', () => {
    const copy = readCopy();
    expect(copy.has('llms-full.txt')).toBe(false);
    expect(copy.has('llms.txt')).toBe(true);
    expect(copyProblems(copy)).toEqual([]);
  });

  it('fails on one changed byte with the name of the file', () => {
    const copy = readCopy();
    const data = Uint8Array.from(copy.get('signals.md') ?? []);
    data[0] = (data[0] ?? 0) ^ 1;
    expect(copyProblems(copy.set('signals.md', data))).toEqual([
      'signals.md does not match its sha256',
    ]);
  });

  it('has a source line of one of the two forms', () => {
    expect(() => parseSource(readFileSync(SOURCE_FILE, 'utf8'))).not.toThrow();
  });
});
