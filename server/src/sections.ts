/** One section of a guide: a heading and the text under it up to the next heading. */
export interface Section {
  /** The file name of the guide, such as `signals.md`. */
  guide: string;
  /** The anchor id of the heading, empty for the title of the guide. */
  anchor: string;
  /** The text of the heading. */
  title: string;
  /** The text under the heading, without anchor lines. */
  text: string;
}

/** The address of the documentation site. */
export const SITE = 'https://ecmact.dev';

/**
 * Makes the address of a guide, or of a section of it, on the site.
 *
 * @param guide - The file name of the guide, such as `signals.md`.
 * @param anchor - The anchor id, or an empty string for the whole guide.
 * @returns The address.
 */
export const guideUrl = (guide: string, anchor = ''): string =>
  `${SITE}/docs/${guide.replace(/\.md$/, '')}${anchor ? `#${anchor}` : ''}`;

/**
 * Splits a guide into sections. A heading of level one to three starts a section, and a line inside a code
 * fence never does.
 *
 * @param guide - The file name of the guide.
 * @param text - The content of the guide.
 * @returns The sections in the order of the file.
 */
export const parseSections = (guide: string, text: string): Section[] => {
  const sections: Section[] = [];
  let fenced = false;
  let anchor = '';
  let current: { anchor: string; title: string; lines: string[] } | undefined;
  /** Ends the section that is open. */
  const close = (): void => {
    if (current) {
      sections.push({
        guide,
        anchor: current.anchor,
        title: current.title,
        text: current.lines.join('\n').trim(),
      });
    }
  };
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    const heading = fenced ? null : /^#{1,3} (.+)$/.exec(line);
    const id = fenced ? null : /^<a id="([^"]+)"><\/a>$/.exec(line);
    if (id) {
      anchor = id[1] as string;
    } else if (heading) {
      close();
      current = { anchor, title: heading[1] as string, lines: [] };
      anchor = '';
    } else {
      current?.lines.push(line);
    }
  }
  close();
  return sections;
};
