import { guideUrl, type Section } from '#server/sections';

/** The longest excerpt of a section. */
export const EXCERPT = 600;

/** One answer of `search_docs`. */
export interface Hit {
  /** The file name of the guide. */
  guide: string;
  /** The anchor id of the section. */
  anchor: string;
  /** The heading of the section. */
  title: string;
  /** The first characters of the section. */
  excerpt: string;
  /** The address of the section on the site. */
  url: string;
}

/**
 * Makes a pattern that finds a term at the start of a word.
 *
 * @param term - A lowercase term of letters and digits.
 * @param flags - The flags of the pattern.
 * @returns The pattern.
 */
const startOfWord = (term: string, flags: string): RegExp => new RegExp(`\\b${term}`, flags);

/**
 * Splits a query into its distinct terms.
 *
 * @param query - The text of the query.
 * @returns The lowercase terms of letters and digits.
 */
export const terms = (query: string): string[] => [
  ...new Set(query.toLowerCase().match(/[a-z0-9]+/g) ?? []),
];

/**
 * Ranks sections by the terms of a query: a term in the name of the guide counts most for the title of the guide, then one in the
 * heading, then each occurrence in the text, up to five.
 *
 * @param sections - The sections to search.
 * @param query - The words to look for.
 * @param limit - The most hits to return.
 * @returns The best sections first; sections with no match are left out.
 */
export const searchSections = (sections: Section[], query: string, limit: number): Hit[] => {
  const words = terms(query);
  return sections
    .map((section, index) => {
      let score = 0;
      for (const word of words) {
        if (!section.anchor && startOfWord(word, '').test(section.guide)) score += 20;
        if (startOfWord(word, 'i').test(section.title)) score += 10;
        score += Math.min(section.text.toLowerCase().match(startOfWord(word, 'g'))?.length ?? 0, 5);
      }
      return { section, score, index };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ section }) => ({
      guide: section.guide,
      anchor: section.anchor,
      title: section.title,
      excerpt: section.text.slice(0, EXCERPT),
      url: guideUrl(section.guide, section.anchor),
    }));
};
