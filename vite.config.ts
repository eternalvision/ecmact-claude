import { builtinModules } from 'node:module';
import { defineConfig } from 'vitest/config';
import { notices } from '#scripts/notices';

export default defineConfig({
  build: {
    target: 'node22',
    outDir: process.env['SERVER_OUT_DIR'] ?? 'plugins/ecmact/mcp',
    emptyOutDir: true,
    minify: false,
    sourcemap: false,
    reportCompressedSize: false,
    ssr: 'server/src/main.ts',
    rollupOptions: {
      output: { entryFileNames: 'server.mjs', format: 'es' },
      external: [...builtinModules, /^node:/],
    },
  },
  ssr: { noExternal: true },
  plugins: [notices('NOTICES.md')],
  test: {
    include: ['server/tests/**/*.test.ts', 'tests/**/*.test.ts'],
    coverage: {
      include: ['server/src/**/*.ts'],
      thresholds: { 100: true },
    },
  },
});
