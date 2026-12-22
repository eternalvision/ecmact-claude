import { networkUses } from '#scripts/scan-network';
import { describe, expect, it } from 'vitest';

describe('networkUses', () => {
  it.each([
    ["import http from 'http';", 'imports http'],
    ["import { request } from 'node:https';", 'imports node:https'],
    ["export * from 'node:net';", 'imports node:net'],
    ["import { spawn } from 'node:child_process';", 'imports node:child_process'],
    ["import { createRequire } from 'node:module';", 'imports node:module'],
    ["const x = await import('node:tls');", 'imports node:tls'],
    ["import('undici');", 'imports undici'],
    ['import(name);', 'imports a module by a computed name'],
    ['import();', 'imports a module by a computed name'],
    ["const x = require('dns');", 'uses require'],
    ["var __require = createRequire(import.meta.url); __require('http');", 'uses __require'],
    ["createRequire(import.meta.url)('node:https');", 'uses createRequire'],
    ["module.require('http');", 'uses require'],
    ["process.getBuiltinModule('net');", 'uses getBuiltinModule'],
    ['fetch("https://x");', 'uses the global fetch'],
    ['new WebSocket("wss://x"); new EventSource("x");', 'uses the global WebSocket'],
    ['const f = { fetch };', 'uses the global fetch'],
    ['globalThis.fetch("x");', 'uses globalThis.fetch'],
    ['global.fetch("x"); self.fetch("x");', 'uses global.fetch'],
    ["globalThis['fetch']('x');", "uses globalThis['fetch']"],
    ['const { fetch } = globalThis;', 'takes fetch from globalThis'],
    ['const { fetch: f } = global;', 'takes fetch from global'],
  ])('flags %s', (code, what) => {
    expect(networkUses(code).join('\n')).toContain(what);
  });

  it('reports the line of a use', () => {
    expect(networkUses("\n\nimport http from 'http';")).toEqual(['line 3: imports http']);
  });

  it('flags what the bundler emits for a package that requires http', () => {
    const emitted = [
      'import { createRequire } from "node:module";',
      'var __require = /* @__PURE__ */ createRequire(import.meta.url);',
      'var http = __require("http");',
    ].join('\n');
    const found = networkUses(emitted).join('\n');
    expect(found).toContain('imports node:module');
    expect(found).toContain('uses __require');
  });

  it('lets the five modules, other names and own bindings of fetch pass', () => {
    expect(
      networkUses(
        [
          "import { readFileSync } from 'node:fs';",
          "import path from 'path';",
          "import process$1 from 'node:process';",
          "import { createHash } from 'node:crypto';",
          "export { x } from 'node:url';",
          'const o = { fetch: 1, fetch() {} }; o.fetch(); class A { fetch = 1; get fetch() { return 1; } set fetch(v) {} }',
          'const { fetch: g } = o; export { g as fetch };',
          'const { other } = globalThis; globalThis.other; globalThis["other"]; globalThis[name];',
          'function h(fetch) { return fetch(1); }',
          'const fetch2 = 1; const w = { fetch2 };',
          'const fetch = () => 1; const q = { fetch }; fetch();',
          'import { fetch as k } from "node:fs"; k();',
        ].join('\n'),
      ),
    ).toEqual([]);
  });
});
