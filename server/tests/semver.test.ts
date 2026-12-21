import { compareVersions, parseVersion } from '#server/semver';
import { describe, expect, it } from 'vitest';

describe('parseVersion', () => {
  it('reads major, minor and patch and leaves a pre-release out', () => {
    expect(parseVersion('3.2.0')).toEqual([3, 2, 0]);
    expect(parseVersion('3.2.0-beta.1')).toEqual([3, 2, 0]);
    expect(parseVersion('3.2.0+build')).toEqual([3, 2, 0]);
  });

  it('returns null for what is not a version', () => {
    for (const text of ['', '3.2', 'v3.2.0', '3.2.0.1', 'latest']) {
      expect(parseVersion(text)).toBeNull();
    }
  });
});

describe('compareVersions', () => {
  it('orders by major, then minor, then patch, as numbers', () => {
    expect(compareVersions('3.1.2', '3.2.0')).toBeLessThan(0);
    expect(compareVersions('4.0.0', '3.9.9')).toBeGreaterThan(0);
    expect(compareVersions('3.10.0', '3.9.0')).toBeGreaterThan(0);
    expect(compareVersions('3.2.0-beta.1', '3.2.0')).toBe(0);
  });

  it('throws on a text that is not a version', () => {
    expect(() => compareVersions('3.2', '3.2.0')).toThrow('"3.2"');
    expect(() => compareVersions('3.2.0', 'next')).toThrow('"next"');
  });
});
