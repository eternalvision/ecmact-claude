import { MAX_BYTES, fileProblem, parseManifest } from '#server/pin/manifest';
import { describe, expect, it } from 'vitest';

const entry = { path: 'signals.md', bytes: 0, sha256: 'a'.repeat(64) };
const manifest = (value: object) =>
  JSON.stringify({ package: 'ecmact', version: '3.1.2', files: [entry], ...value });

describe('parseManifest', () => {
  it('reads the manifest of the reference', () => {
    expect(parseManifest(manifest({}))).toEqual({ version: '3.1.2', files: [entry] });
  });

  it.each([
    ['another package', { package: 'other' }],
    ['no version', { version: 'next' }],
    ['no list', { files: 'signals.md' }],
    ['an entry that is not an object', { files: [null] }],
    ['a path that climbs', { files: [{ ...entry, path: '../../x.md' }] }],
    ['an absolute path', { files: [{ ...entry, path: '/etc/passwd' }] }],
    ['a folder', { files: [{ ...entry, path: 'a/b.md' }] }],
    ['another extension', { files: [{ ...entry, path: 'run.sh' }] }],
    ['the manifest itself', { files: [{ ...entry, path: 'manifest.json' }] }],
    ['a path that is not a text', { files: [{ ...entry, path: 1 }] }],
    ['the same path twice', { files: [entry, entry] }],
    ['a size over the ceiling', { files: [{ ...entry, bytes: MAX_BYTES + 1 }] }],
    ['a size that is not a number', { files: [{ ...entry, bytes: '1' }] }],
    ['no hash', { files: [{ ...entry, sha256: 'abc' }] }],
  ])('refuses %s', (_name, value) => {
    expect(() => parseManifest(manifest(value))).toThrow('manifest.json');
  });

  it('refuses a text that is not an object', () => {
    expect(() => parseManifest('null')).toThrow('manifest.json');
    expect(() => parseManifest('{')).toThrow(SyntaxError);
  });
});

describe('fileProblem', () => {
  const data = new TextEncoder().encode('x');
  const good = {
    path: 'x.md',
    bytes: 1,
    sha256: '2d711642b726b04401627ca9fbac32f5c8530fb1903cc4db02258717921a4881',
  };

  it('accepts the bytes the manifest names', () => {
    expect(fileProblem(good, data)).toBeNull();
  });

  it('names the file of another size, hash or a missing one', () => {
    expect(fileProblem(good, undefined)).toBe('x.md is missing');
    expect(fileProblem({ ...good, bytes: 2 }, data)).toBe('x.md has 1 bytes, the manifest says 2');
    expect(fileProblem(good, new TextEncoder().encode('y'))).toBe('x.md does not match its sha256');
  });
});
