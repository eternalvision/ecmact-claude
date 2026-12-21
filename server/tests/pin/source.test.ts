import { formatSource, parseSource } from '#server/pin/source';
import { describe, expect, it } from 'vitest';

const sha = 'a'.repeat(40);

describe('parseSource', () => {
  it('reads an exact release and a full commit of ecmact', () => {
    expect(parseSource('npm:ecmact@3.2.0\n')).toEqual({ kind: 'npm', version: '3.2.0' });
    expect(parseSource(`github:eternalvision/ecmact#${sha}`)).toEqual({ kind: 'github', sha });
  });

  it('refuses every other line', () => {
    for (const line of [
      '',
      'npm:ecmact@latest',
      'npm:ecmact@^3.2.0',
      'npm:other@3.2.0',
      'github:eternalvision/ecmact#main',
      `github:eternalvision/ecmact#${sha.slice(1)}`,
      `github:someone/ecmact#${sha}`,
      `npm:ecmact@3.2.0\nnpm:ecmact@3.2.0`,
    ]) {
      expect(() => parseSource(line)).toThrow('reference.source');
    }
  });
});

describe('formatSource', () => {
  it('writes the line that parseSource reads', () => {
    for (const line of ['npm:ecmact@3.2.0', `github:eternalvision/ecmact#${sha}`]) {
      expect(formatSource(parseSource(line))).toBe(line);
    }
  });
});
