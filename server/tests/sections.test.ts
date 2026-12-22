import { TEXTS } from '#server-tests/fixture';
import { guideUrl, parseSections } from '#server/sections';
import { describe, expect, it } from 'vitest';

describe('parseSections', () => {
  const sections = parseSections('signals.md', TEXTS['signals.md'] ?? '');

  it('starts with the title and takes the anchor line before a heading', () => {
    expect(sections.map(({ anchor, title }) => [anchor, title])).toEqual([
      ['', 'Signals'],
      ['creating', 'Creating a signal'],
      ['reading', 'Reading'],
    ]);
  });

  it('does not start a section at a line inside a code fence', () => {
    expect(sections[1]?.text).toContain('## not a heading');
  });

  it('keeps the text under a heading without the anchor line', () => {
    expect(sections[2]?.text).toBe('Read `.value`.');
  });

  it('returns nothing for a text without a heading', () => {
    expect(parseSections('x.md', 'plain\n')).toEqual([]);
  });
});

describe('guideUrl', () => {
  it('names the guide and the anchor', () => {
    expect(guideUrl('signals.md')).toBe('https://ecmact.dev/docs/signals');
    expect(guideUrl('signals.md', 'creating')).toBe('https://ecmact.dev/docs/signals#creating');
  });
});
