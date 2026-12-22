# The MCP SDK for the server (US7 task 1)

22 December 2026. Written by Claude Sonnet 5.5. Sources: Context7 `/modelcontextprotocol/typescript-sdk` (branch `v1.x`, pages `docs/server.md`, `CLAUDE.md`, `README.md`), read on 22 December 2026, and the installed package.

- Package: `@modelcontextprotocol/sdk` 1.32.3 (npm `latest`), MIT. Development dependency of this repository, bundled into `server.mjs` (PL17).
- Peer: `zod` `^3.25 || ^4.0` (required); the SDK imports `zod/v4` itself. Installed: `zod` 4.6.7. The other peer, `@cfworker/json-schema`, is optional and unused.
- Imports for a stdio server: `McpServer` from `@modelcontextprotocol/sdk/server/mcp.js`; `StdioServerTransport` from `@modelcontextprotocol/sdk/server/stdio.js`.
- A tool: `server.registerTool(name, { title, description, inputSchema: { query: z.string() }, outputSchema? }, async (args) => ({ content: [{ type: 'text', text }], structuredContent }))`. `inputSchema` is a raw shape of zod types, not `z.object`. `server.tool(...)` is deprecated.
- Start: `await server.connect(new StdioServerTransport())`.
- Roots (PL16 fallback): `server.server.getClientCapabilities()?.roots` and `await server.server.listRoots()` (the low-level `Server`, after `oninitialized`).
- Not verified: which dependencies a stdio-only bundle pulls in, and its size; the build and the AC-07 scan measure that.
