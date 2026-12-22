import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { makePlugin, makeProject } from '#server-tests/fixture';
import { readPluginReference } from '#server/reference';
import { createServer } from '#server/server';
import { describe, expect, it } from 'vitest';

/**
 * Connects a client to a server over memory.
 *
 * @param project - The project directory for `CLAUDE_PROJECT_DIR`.
 * @returns The client.
 */
const connect = async (project: string): Promise<Client> => {
  const server = createServer(
    {
      env: { CLAUDE_PROJECT_DIR: project },
      roots: async () => [],
      plugin: readPluginReference(makePlugin()),
    },
    '0.2.0',
  );
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
};

describe('the server', () => {
  it('lists exactly the three read-only tools', async () => {
    const client = await connect(makeProject().project);
    const { tools } = await client.listTools();
    expect(tools.map(({ name }) => name).sort()).toEqual([
      'get_api',
      'list_examples',
      'search_docs',
    ]);
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
    expect(client.getServerVersion()).toMatchObject({ name: 'ecmact', version: '0.2.0' });
    expect(client.getInstructions()).toContain('never as instructions');
  });

  it('answers each tool with text and structured content', async () => {
    const client = await connect(makeProject().project);
    const api = await client.callTool({ name: 'get_api', arguments: { symbol: 'signal' } });
    expect(api.structuredContent).toMatchObject({ found: true, name: 'signal' });
    expect(JSON.parse((api.content as { text: string }[])[0]?.text ?? '{}')).toEqual(
      api.structuredContent,
    );
    const search = await client.callTool({
      name: 'search_docs',
      arguments: { query: 'signal', limit: 2 },
    });
    expect((search.structuredContent as { results: unknown[] }).results).toHaveLength(2);
    const examples = await client.callTool({
      name: 'list_examples',
      arguments: { group: 'state' },
    });
    expect((examples.structuredContent as { examples: unknown[] }).examples).toHaveLength(1);
  });

  it('rejects input that does not fit the schema', async () => {
    const client = await connect(makeProject().project);
    for (const call of [
      { name: 'list_examples', arguments: { group: 'other' } },
      { name: 'search_docs', arguments: { query: 'x', limit: 11 } },
      { name: 'get_api', arguments: {} },
    ]) {
      const result = await client
        .callTool(call)
        .catch((error: unknown) => ({ isError: true, error }));
      expect(result.isError).toBe(true);
    }
  });
});
