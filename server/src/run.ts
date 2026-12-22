import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import { readPluginReference } from '#server/reference';
import { createServer } from '#server/server';

/**
 * Starts the server on a transport. The plugin is found by `CLAUDE_PLUGIN_ROOT`, else one folder above the
 * file that runs.
 *
 * @param env - The environment of the process.
 * @param transport - Where to talk; the standard streams by default.
 * @returns Resolves when the server is connected.
 */
export const run = async (
  env: Record<string, string | undefined>,
  transport: Transport = new StdioServerTransport(),
): Promise<void> => {
  const pluginRoot = env['CLAUDE_PLUGIN_ROOT'] ?? fileURLToPath(new URL('..', import.meta.url));
  const plugin = readPluginReference(pluginRoot);
  const { version } = JSON.parse(
    readFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8'),
  ) as { version: string };
  const server = createServer(
    {
      env,
      plugin,
      /**
       * Asks the client for its roots.
       *
       * @returns The addresses, none when the client announced no roots.
       */
      roots: async () =>
        server.server.getClientCapabilities()?.roots
          ? (await server.server.listRoots()).roots.map((root) => root.uri)
          : [],
    },
    version,
  );
  await server.connect(transport);
};
