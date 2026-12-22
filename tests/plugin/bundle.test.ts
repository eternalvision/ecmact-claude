import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { BUNDLE_DIR, bundleProblems } from '#scripts/check-bundle';
import { networkUses } from '#scripts/scan-network';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const plugin = join(root, 'plugins', 'ecmact');
const bundle = join(BUNDLE_DIR, 'server.mjs');

/**
 * Starts the bundle and times it until the answer to `initialize`.
 *
 * @returns The milliseconds from the start of the process to the answer.
 */
const startTime = (): Promise<number> =>
  new Promise((resolve, reject) => {
    const began = performance.now();
    const child = spawn(process.execPath, [bundle], {
      env: { ...process.env, CLAUDE_PLUGIN_ROOT: plugin },
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    child.on('error', reject);
    child.stdout.once('data', () => {
      const elapsed = performance.now() - began;
      child.kill();
      resolve(elapsed);
    });
    child.stdin.write(
      `${JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-06-18',
          capabilities: {},
          clientInfo: { name: 'time', version: '0' },
        },
      })}\n`,
    );
  });

describe('the built bundle', () => {
  it('equals a fresh build (AC-07)', { timeout: 60_000 }, () => {
    expect(bundleProblems()).toEqual([]);
  });

  it('has no network access, by its syntax tree (AC-07)', () => {
    expect(networkUses(readFileSync(bundle, 'utf8'))).toEqual([]);
  });

  it('answers initialize and lists exactly the three tools (AC-07)', async () => {
    const client = new Client({ name: 'test', version: '0' });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [bundle],
        env: {
          ...(process.env as Record<string, string>),
          CLAUDE_PLUGIN_ROOT: plugin,
          CLAUDE_PROJECT_DIR: root,
        },
      }),
    );
    expect(client.getServerVersion()?.name).toBe('ecmact');
    const { tools } = await client.listTools();
    expect(tools.map(({ name }) => name).sort()).toEqual([
      'get_api',
      'list_examples',
      'search_docs',
    ]);
    const answer = await client.callTool({ name: 'get_api', arguments: { symbol: 'signal' } });
    expect(answer.structuredContent).toMatchObject({
      installed: null,
      found: true,
      name: 'signal',
    });
    await client.close();
  });

  it(
    'starts within 1000 ms, as the median of five starts (PL20)',
    { timeout: 30_000 },
    async () => {
      const times: number[] = [];
      for (let i = 0; i < 5; i++) times.push(await startTime());
      const median = times.sort((a, b) => a - b)[2] as number;
      console.info(`median start of the bundle: ${median.toFixed(0)} ms`);
      expect(median).toBeLessThan(1000);
    },
  );

  it('lists the packages it carries in the notices', () => {
    const notices = readFileSync(join(BUNDLE_DIR, 'NOTICES.md'), 'utf8');
    for (const name of ['@modelcontextprotocol/sdk', 'zod', 'ajv'])
      expect(notices).toContain(`## ${name} `);
  });
});
