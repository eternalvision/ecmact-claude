import { TEXTS } from '#server-tests/fixture';
import { parseExamples } from '#server/examples';
import { describe, expect, it } from 'vitest';

describe('parseExamples', () => {
  const examples = parseExamples(TEXTS['examples.md'] ?? '');

  it('lists every example with its group, address and source', () => {
    expect(examples).toEqual([
      {
        id: 'counter',
        group: 'state',
        title: 'Counter',
        url: 'https://ecmact.dev/examples#counter',
        source: 'https://ecmact.dev/llm/examples.md#counter',
        guide: 'signals.md',
      },
      {
        id: 'load',
        group: 'requests',
        title: 'Load',
        url: '',
        source: 'https://ecmact.dev/llm/examples.md#load',
        guide: undefined,
      },
      {
        id: 'plain',
        group: 'requests',
        title: 'Plain',
        url: '',
        source: 'https://ecmact.dev/llm/examples.md#plain',
        guide: undefined,
      },
    ]);
  });

  it('ignores headings inside a code fence', () => {
    expect(examples.map(({ title }) => title)).toEqual(['Counter', 'Load', 'Plain']);
  });
});
