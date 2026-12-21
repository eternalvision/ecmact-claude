import { bumpPatch, holds, keepsPinned } from '#server/pin/update';
import { describe, expect, it } from 'vitest';

describe('holds', () => {
  it('is true when the head of a comparison contains its base', () => {
    expect(holds('ahead')).toBe(true);
    expect(holds('identical')).toBe(true);
    expect(holds('behind')).toBe(false);
    expect(holds('diverged')).toBe(false);
  });
});

describe('keepsPinned', () => {
  it('refuses to move to a release older than the copy', () => {
    expect(keepsPinned('3.2.0', '3.1.2')).toBe(true);
    expect(keepsPinned('3.1.2', '3.1.2')).toBe(false);
    expect(keepsPinned('3.1.2', '3.2.0')).toBe(false);
  });
});

describe('bumpPatch', () => {
  it('raises the patch of the version and leaves the rest of the text', () => {
    expect(bumpPatch('{\n  "version": "0.1.9",\n  "keywords": ["a"]\n}\n')).toBe(
      '{\n  "version": "0.1.10",\n  "keywords": ["a"]\n}\n',
    );
  });

  it('throws on a manifest without a version', () => {
    expect(() => bumpPatch('{}')).toThrow('version');
  });
});
