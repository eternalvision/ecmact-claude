import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { pathToFileURL } from 'node:url';
import { makePlugin, makeProject } from '#server-tests/fixture';
import { run } from '#server/run';
import { describe, expect, it } from 'vitest';

describe('run', () => {
  it('starts the server on a transport and asks the client for roots when there is no variable', async () => {
    const { project } = makeProject('3.1.2');
    const [a, b] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '0' }, { capabilities: { roots: {} } });
    client.setRequestHandler(
      (await import('@modelcontextprotocol/sdk/types.js')).ListRootsRequestSchema,
      async () => ({ roots: [{ uri: pathToFileURL(project).href }] }),
    );
    await Promise.all([run({ CLAUDE_PLUGIN_ROOT: makePlugin() }, a), client.connect(b)]);
    const answer = await client.callTool({ name: 'list_examples', arguments: {} });
    expect(answer.structuredContent).toMatchObject({ installed: '3.1.2' });
  });

  it('knows no project when the client announces no roots and there is no variable', async () => {
    const [a, b] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '0' });
    await Promise.all([run({ CLAUDE_PLUGIN_ROOT: makePlugin() }, a), client.connect(b)]);
    const answer = await client.callTool({ name: 'list_examples', arguments: {} });
    expect(answer.structuredContent).toMatchObject({ installed: null });
  });

  it('looks for the plugin one folder above the file when the variable is missing', async () => {
    const [a] = InMemoryTransport.createLinkedPair();
    await expect(run({}, a)).rejects.toThrow();
  });

  it('uses the standard streams by default', async () => {
    const pending = run({ CLAUDE_PLUGIN_ROOT: makePlugin() });
    await expect(pending).resolves.toBeUndefined();
  });
});
