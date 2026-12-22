/**
 * Counts the edits that turn one text into another.
 *
 * @param a - The first text.
 * @param b - The second text.
 * @returns The Levenshtein distance.
 */
const distance = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        (next[j - 1] as number) + 1,
        (row[j] as number) + 1,
        (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length] as number;
};

/**
 * Finds the names closest to a word. A name that contains the word, or that the word contains, counts as
 * closer than the edits alone say.
 *
 * @param names - The names to choose from.
 * @param word - The word that matched no name.
 * @param count - The most names to return.
 * @returns The nearest names, the nearest first.
 */
export const nearest = (names: string[], word: string, count = 5): string[] => {
  const low = word.toLowerCase();
  return names
    .map((name) => {
      const other = name.toLowerCase();
      const related = other.includes(low) || low.includes(other);
      return { name, cost: distance(low, other) - (related ? low.length : 0) };
    })
    .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name))
    .slice(0, count)
    .map(({ name }) => name);
};
