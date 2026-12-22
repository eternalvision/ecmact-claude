import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const json = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));

describe('the marketplace', () => {
  const marketplace = json('.claude-plugin/marketplace.json');

  it('is named ecmact and lists the one plugin by its folder', () => {
    expect(marketplace.name).toBe('ecmact');
    expect(marketplace.owner.name).toBeTruthy();
    expect(marketplace.plugins).toHaveLength(1);
    expect(marketplace.plugins[0]).toMatchObject({ name: 'ecmact', source: './plugins/ecmact' });
  });
});

describe('the plugin', () => {
  const plugin = json('plugins/ecmact/.claude-plugin/plugin.json');

  it('has every field of P03', () => {
    expect(plugin).toMatchObject({ name: 'ecmact', license: 'MIT' });
    expect(plugin.version).toMatch(/^\d+\.\d+\.\d+$/);
    for (const field of ['description', 'homepage', 'repository']) {
      expect(plugin[field]).toBeTruthy();
    }
    expect(plugin.author.name).toBeTruthy();
    expect(plugin.keywords.length).toBeGreaterThan(0);
  });
});
