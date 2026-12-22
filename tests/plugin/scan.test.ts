import { networkUses } from '#scripts/scan-network';
import { describe, expect, it } from 'vitest';

describe('networkUses', () => {
  it.each([
    ["import http from 'http';", 'imports http'],
    ["import { request } from 'node:https';", 'imports node:https'],
    ["export * from 'node:net';", 'imports node:net'],
    ["const x = await import('node:tls');", 'loads node:tls'],
    ["const x = require('dns');", 'loads dns'],
    ["const x = require('dns/promises');", 'loads dns/promises'],
    ["import('undici');", 'loads undici'],
    ["import('node:http2'); import('dgram');", 'loads node:http2'],
    ['const x = require(name);', 'loads a module by a computed name'],
    ['const x = require();', 'loads a module by a computed name'],
    ['fetch("https://x");', 'uses the global fetch'],
    ['const f = { fetch };', 'uses the global fetch'],
    ['globalThis.fetch("x");', 'uses globalThis.fetch'],
  ])('flags %s', (code, what) => {
    expect(networkUses(code).join('\n')).toContain(what);
  });

  it('reports the line of a use', () => {
    expect(networkUses("\n\nimport http from 'http';")).toEqual(['line 3: imports http']);
  });

  it('lets a property or a binding named fetch, and modules that do not reach the network, pass', () => {
    expect(
      networkUses(
        [
          "import { readFileSync } from 'node:fs';",
          "import path from 'node:path';",
          "export { x } from 'node:crypto';",
          "export const y = 1; const z = require('node:fs');",
          'const o = { fetch: 1, fetch() {} }; o.fetch(); class A { fetch = 1; get fetch() { return 1; } set fetch(v) {} }',
          'const { fetch: g } = o; export { g as fetch };',
          'function h(fetch) { return fetch(1); }',
          'const fetch2 = 1; const w = { fetch2 };',
          'const fetch = () => 1; const q = { fetch }; fetch();',
          'import { fetch as k } from "pkg"; k();',
        ].join('\n'),
      ),
    ).toEqual([]);
  });
});
