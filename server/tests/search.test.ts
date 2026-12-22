import { TEXTS } from '#server-tests/fixture';
import { searchSections, terms } from '#server/search';
import { parseSections } from '#server/sections';
import { describe, expect, it } from 'vitest';

const sections = ['signals.md', 'components.md'].flatMap((name) =>
  parseSections(name, TEXTS[name] ?? ''),
);

describe('terms', () => {
  it('lowercases, splits and drops repeats', () => {
    expect(terms('Signal, signal! A-b')).toEqual(['signal', 'a', 'b']);
    expect(terms('???')).toEqual([]);
  });
});

describe('searchSections', () => {
  it('puts the guide named by the query first', () => {
    const [first] = searchSections(sections, 'signal', 5);
    expect(first).toMatchObject({ guide: 'signals.md', anchor: '', title: 'Signals' });
    expect(first?.url).toBe('https://ecmact.dev/docs/signals');
  });

  it('ranks a heading above a mention in the text', () => {
    const hits = searchSections(sections, 'slots', 5);
    expect(hits.map(({ anchor }) => anchor)).toEqual(['slots']);
  });

  it('finds a word at its start, so a plural matches', () => {
    expect(searchSections(sections, 'creat', 5)[0]?.anchor).toBe('creating');
  });

  it('keeps the first 600 characters and the limit', () => {
    const long = [{ guide: 'a.md', anchor: 'x', title: 'T', text: `word ${'x'.repeat(700)}` }];
    expect(searchSections(long, 'word', 1)[0]?.excerpt).toHaveLength(600);
    expect(searchSections(sections, 'signal', 1)).toHaveLength(1);
  });

  it('keeps the order of the file between equal scores', () => {
    const equal = [
      { guide: 'a.md', anchor: 'one', title: 'x', text: 'word' },
      { guide: 'a.md', anchor: 'two', title: 'y', text: 'word' },
    ];
    expect(searchSections(equal, 'word', 5).map(({ anchor }) => anchor)).toEqual(['one', 'two']);
  });

  it('returns nothing when no term matches', () => {
    expect(searchSections(sections, 'zzz', 5)).toEqual([]);
  });
});
