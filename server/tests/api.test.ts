import { TEXTS } from '#server-tests/fixture';
import { buildApi, findApi } from '#server/api';
import { describe, expect, it } from 'vitest';

const api = buildApi(TEXTS['api.md'] ?? '', TEXTS['types.md'] ?? '');

describe('buildApi', () => {
  it('joins the summary of api.md with the declaration of types.md', () => {
    expect(api.get('signal')).toMatchObject({
      name: 'signal',
      summary: 'Creates a signal: `a | b`.',
      guide: 'signals.md',
    });
    expect(api.get('signal')?.declaration).toContain('export declare const signal');
    expect(api.get('signal')?.since).toBeUndefined();
  });

  it('reads since from the block', () => {
    expect(api.get('show')?.since).toBe('3.2.0');
  });

  it('takes a type from the table of types, with its guide and no summary', () => {
    expect(api.get('Getter')).toEqual({ name: 'Getter', guide: 'signals.md' });
    expect(api.get('Signal')?.summary).toBeUndefined();
    expect(api.get('Signal')?.guide).toBe('signals.md');
  });

  it('skips rows without a name and the paragraphs around the tables', () => {
    expect([...api.keys()].sort()).toEqual(['Getter', 'Signal', 'orphan', 'show', 'signal']);
  });

  it('keeps a name that only types.md has', () => {
    const only = buildApi('', '### `x`\n\n```ts\ntype x = 1;\n```\n');
    expect(only.get('x')).toMatchObject({ name: 'x', declaration: 'type x = 1;' });
  });
});

describe('findApi', () => {
  it('matches exactly, then without case', () => {
    expect(findApi(api, 'signal')?.name).toBe('signal');
    expect(findApi(api, 'SHOW')?.name).toBe('show');
    expect(findApi(api, 'useState')).toBeUndefined();
  });
});
