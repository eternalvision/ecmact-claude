import { SITE } from '#server/sections';

/** The groups of the examples. */
export const GROUPS = ['state', 'interface', 'requests', 'lifecycle'] as const;

/** One group of the examples. */
export type Group = (typeof GROUPS)[number];

/** One example of the reference. */
export interface Example {
  /** The id of the example. */
  id: string;
  /** Its group. */
  group: string;
  /** Its title. */
  title: string;
  /** The address of the running example on the site. */
  url: string;
  /** The address of its source in the reference. */
  source: string;
  /** The file name of the guide that explains it, if the description names one. */
  guide?: string;
}

/**
 * Reads `examples.md`.
 *
 * @param text - The content of the file.
 * @returns The examples in the order of the file.
 */
export const parseExamples = (text: string): Example[] => {
  const examples: Example[] = [];
  let fenced = false;
  let group = '';
  let id = '';
  let pending: Example | undefined;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    if (fenced || line.startsWith('```')) continue;
    const heading = /^(##|###) (.+)$/.exec(line);
    if (heading?.[1] === '##') group = heading[2] as string;
    else if (heading) {
      pending = {
        id,
        group,
        title: heading[2] as string,
        url: '',
        source: `${SITE}/llm/examples.md#${id}`,
      };
      examples.push(pending);
    } else if (/^<a id="/.test(line)) id = line.split('"')[1] as string;
    else if (pending && line.trim()) {
      const running = /Running: (\S+)/.exec(line)?.[1] ?? '';
      pending.url = running.startsWith(`${SITE}/`) ? running : '';
      pending.guide = /Guide: \[[^\]]+\]\(([a-z0-9-]+\.md)\)/.exec(line)?.[1];
      pending = undefined;
    }
  }
  return examples;
};
