import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const skillDir = join(root, 'plugins', 'ecmact', 'skills', 'ecmact');

/** The most lines the body of the skill may have (S01). */
const MAX_LINES = 300;
/** The characters of `description` and `when_to_use` together that the skill listing keeps. */
const MAX_LISTING = 1536;
/** The rules of the review (Q4) and the guides each one is written with. */
const RULES: Record<string, string[]> = {
  R01: ['getting-started.md', 'signals.md'],
  R02: ['lifecycle.md'],
  R03: ['lifecycle.md'],
  R04: ['security.md'],
  R05: ['api.md'],
  R06: ['components.md', 'widgets.md'],
};
/** The triggers of S01 and how each one is written in the listing. */
const TRIGGERS = ['ECMact', 'dependencies', "from 'ecmact'", 'em.', 'tags.', 'defineWidget'];
/** The headings of S02, one per part. */
const HEADINGS = [
  '## The installed version',
  '## How ECMact thinks',
  '## No compiler',
  '## Rules of the review',
  '## Look it up',
  '## Map of the reference',
];
/** The words each part of S02 and S03 must hold, so that a hollowed section fails. */
const SECTION_TERMS: Record<string, string[]> = {
  '## The installed version': ['@since', '3.0', 'get_api', 'node_modules/ecmact/package.json'],
  '## How ECMact thinks': [
    'tags.',
    'em.',
    'each(',
    'shadow: false',
    'createStore',
    'createHttp',
    'createRouter',
    'defineWidget',
    'forms.md',
  ],
  '## No compiler': ['JSX', 'signals'],
};
/** The tools of the server of US7 (S03), read from its source so that a renamed tool fails here. */
const TOOLS = [
  ...readFileSync(join(root, 'server', 'src', 'server.ts'), 'utf8').matchAll(
    /registerTool\(\s*'([a-z_]+)'/g,
  ),
].map((match) => match[1] ?? '');

/**
 * The text of one part of a skill body, from its heading to the next one.
 * @param body The body of the skill.
 * @param heading The heading line, with its hashes.
 * @returns The text of the part, or an empty string.
 */
const part = (body: string, heading: string): string => {
  const start = body.indexOf(`\n${heading}\n`);
  if (start < 0) return '';
  const rest = body.slice(start + heading.length + 2);
  const end = rest.search(/\n## /);
  return end < 0 ? rest : rest.slice(0, end);
};

/** The frontmatter fields of a skill, and its body. */
interface Skill {
  fields: Map<string, string>;
  body: string;
  lines: number;
}

/**
 * Splits a skill into its frontmatter and body; a block scalar (`>-`) is folded into one line.
 * @param text The whole file.
 * @returns The fields, the body and the line count of the whole file.
 */
const parseSkill = (text: string): Skill => {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  const fields = new Map<string, string>();
  const frontmatter = (match?.[1] ?? '').split('\n');
  for (let index = 0; index < frontmatter.length; index++) {
    const field = /^([a-z_-]+):\s*(.*)$/.exec(frontmatter[index] ?? '');
    if (!field) continue;
    let value = field[2] ?? '';
    if (/^[>|][-+]?$/.test(value)) {
      const parts: string[] = [];
      while (/^\s+\S/.test(frontmatter[index + 1] ?? '')) {
        parts.push((frontmatter[++index] ?? '').trim());
      }
      value = parts.join(' ');
    }
    fields.set(field[1] ?? '', value);
  }
  return { fields, body: match?.[2] ?? '', lines: text.replace(/\n$/, '').split('\n').length };
};

/**
 * The length of the listing text of a skill: `description` and `when_to_use` with one space between them.
 * @param skill The parsed skill.
 * @returns The number of characters.
 */
const listing = (skill: Skill): string =>
  [skill.fields.get('description'), skill.fields.get('when_to_use')].filter(Boolean).join(' ');

/**
 * Lists every problem of a skill text against S01 to S04 and Q4.
 * @param text The file text.
 * @param guides The names of the files of the reference.
 * @returns One sentence per problem; empty when the skill is right.
 */
const skillProblems = (text: string, guides: Set<string>): string[] => {
  const skill = parseSkill(text);
  const problems: string[] = [];
  if (skill.fields.get('name') !== 'ecmact') problems.push('name is not ecmact');
  if (!skill.fields.get('description')) problems.push('description is missing');
  if (skill.lines > MAX_LINES)
    problems.push(`SKILL.md has ${skill.lines} lines, more than ${MAX_LINES}`);
  const length = listing(skill).length;
  if (length > MAX_LISTING)
    problems.push(
      `description and when_to_use have ${length} characters, more than ${MAX_LISTING}`,
    );
  for (const trigger of TRIGGERS) {
    const word = trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(^|[\\s,(])${word}`).test(listing(skill)))
      problems.push(`the listing does not name the trigger ${trigger}`);
  }
  for (const [key, value] of skill.fields) {
    if (/: |\s#/.test(value) && !/^["']/.test(value))
      problems.push(`the value of ${key} is not valid YAML: quote it`);
  }
  const names = [...skill.body.matchAll(/reference\/([\w.-]+\.(?:md|txt|json))/g)].map(
    (name) => name[1] ?? '',
  );
  for (const link of new Set(names)) {
    if (!guides.has(link)) problems.push(`it names ${link}, which the reference does not hold`);
  }
  for (const heading of HEADINGS) {
    if (!skill.body.includes(`\n${heading}\n`))
      problems.push(`the heading "${heading}" is missing`);
  }
  for (const [heading, terms] of Object.entries(SECTION_TERMS)) {
    const text = part(skill.body, heading);
    for (const term of terms)
      if (!text.includes(term)) problems.push(`"${heading}" does not hold ${term}`);
  }
  for (const [rule, files] of Object.entries(RULES)) {
    const row = skill.body.split('\n').find((line) => line.startsWith(`| ${rule} `));
    if (!row) problems.push(`the rule ${rule} is missing`);
    else
      for (const file of files)
        if (!row.includes(`](reference/${file})`)) problems.push(`${rule} does not link ${file}`);
  }
  for (const tool of TOOLS) {
    if (!skill.body.includes(`\`${tool}\``)) problems.push(`the tool ${tool} is not named`);
  }
  if (!skill.body.includes('node_modules/ecmact/package.json'))
    problems.push('the installed version file is not named');
  if (
    /(^|\s)@[\w.-]*[/.][\w./-]*/m.test(skill.body) ||
    /(^|\s)!`/m.test(skill.body) ||
    /^\s*```!/m.test(skill.body)
  )
    problems.push('it loads a file or runs a command instead of linking');
  return problems;
};

const guideNames = (): Set<string> => new Set(readdirSync(join(skillDir, 'reference')));

/**
 * Builds a skill text that passes every check, to be broken one way at a time.
 * @param overrides Parts to replace.
 * @param overrides.description The description line.
 * @param overrides.extra Lines appended to the body.
 * @returns The file text.
 */
const made = ({
  description = "ECMact, dependencies, from 'ecmact', em., tags., defineWidget",
  extra = '',
} = {}): string => {
  const rules = Object.entries(RULES)
    .map(
      ([rule, files]) =>
        `| ${rule} | text | ${files.map((file) => `[${file}](reference/${file})`).join(', ')} |`,
    )
    .join('\n');
  return [
    '---',
    'name: ecmact',
    `description: ${description}`,
    '---',
    '',
    '# ECMact',
    '',
    ...HEADINGS.flatMap((heading) => [
      heading,
      '',
      SECTION_TERMS[heading]?.join(' ') ?? 'text',
      '',
    ]),
    rules,
    '',
    'tools: `search_docs` `get_api` `list_examples` and node_modules/ecmact/package.json',
    extra,
    '',
  ].join('\n');
};

describe('the checks of the skill', () => {
  const guides = new Set([
    'getting-started.md',
    'signals.md',
    'lifecycle.md',
    'security.md',
    'api.md',
    'components.md',
    'widgets.md',
  ]);

  it('pass a made-up skill that follows the rules', () => {
    expect(skillProblems(made(), guides)).toEqual([]);
  });

  it('fail a reference file that does not exist, with its name', () => {
    expect(skillProblems(made({ extra: '[x](reference/nothing.md)' }), guides)).toEqual([
      'it names nothing.md, which the reference does not hold',
    ]);
  });

  it('fail a listing of 1537 characters, with the length', () => {
    const description =
      `ECMact dependencies from 'ecmact' em. tags. defineWidget ${'x'.repeat(1537)}`.slice(0, 1537);
    expect(skillProblems(made({ description }), guides)).toEqual([
      'description and when_to_use have 1537 characters, more than 1536',
    ]);
  });

  it('count when_to_use into the listing', () => {
    const text = made().replace('---\n\n', `when_to_use: ${'y'.repeat(1530)}\n---\n\n`);
    expect(skillProblems(text, guides)[0]).toMatch(/have 1[5-9]\d\d characters/);
  });

  it('fail a file of 301 lines, with the count, and pass one of 300', () => {
    const pad = (lines: number): string => {
      const base = made();
      const have = parseSkill(base).lines;
      return made({ extra: 'line\n'.repeat(lines - have) });
    };
    expect(parseSkill(pad(301)).lines).toBe(301);
    expect(skillProblems(pad(301), guides)).toEqual(['SKILL.md has 301 lines, more than 300']);
    expect(skillProblems(pad(300), guides)).toEqual([]);
  });

  it('pass a listing of exactly 1536 characters', () => {
    const description = `ECMact, dependencies, from 'ecmact', em., tags., defineWidget ${'x'.repeat(1536)}`;
    expect(skillProblems(made({ description: description.slice(0, 1536) }), guides)).toEqual([]);
  });

  it('fail a name with an anchor, in backticks or loaded in the middle of a line', () => {
    for (const extra of [
      '[x](reference/nothing.md#part)',
      '`reference/nothing.md`',
      'See @reference/types.md here',
      '```!\nls\n```',
      'run !`ls`',
    ]) {
      expect(skillProblems(made({ extra }), guides), extra).not.toEqual([]);
    }
  });

  it('fail a hollow part and a trigger that only ends with the word', () => {
    const hollow = made().replace('JSX signals', 'text');
    expect(skillProblems(hollow, guides)).toEqual([
      '"## No compiler" does not hold JSX',
      '"## No compiler" does not hold signals',
    ]);
    expect(
      skillProblems(
        made({ description: "ECMact, dependencies, from 'ecmact', them., tags., defineWidget" }),
        guides,
      ),
    ).toEqual(['the listing does not name the trigger em.']);
  });

  it('fail a value that is not valid YAML', () => {
    expect(
      skillProblems(
        made({
          description: "Guide: ECMact, dependencies, from 'ecmact', em., tags., defineWidget",
        }),
        guides,
      ),
    ).toEqual(['the value of description is not valid YAML: quote it']);
  });

  it('fail a missing trigger, rule, tool, heading and a loaded file', () => {
    const text = made({ description: 'A library' })
      .replace(/\| R03 .*\n/, '')
      .replace('`get_api`', '')
      .replace('## No compiler', '## Else')
      .concat('@reference/api.md\n');
    expect(skillProblems(text, guides)).toEqual(
      expect.arrayContaining([
        'the listing does not name the trigger defineWidget',
        'the rule R03 is missing',
        'the tool get_api is not named',
        'the heading "## No compiler" is missing',
        'it loads a file or runs a command instead of linking',
      ]),
    );
  });

  it('fail a rule that lacks its guide', () => {
    expect(
      skillProblems(made().replace('[security.md](reference/security.md)', 'security'), guides),
    ).toEqual(['R04 does not link security.md']);
  });

  it('read a folded description', () => {
    const skill = parseSkill('---\nname: ecmact\ndescription: >-\n  one\n  two\n---\nbody\n');
    expect(skill.fields.get('description')).toBe('one two');
  });
});

describe('the skill ecmact', () => {
  const text = readFileSync(join(skillDir, 'SKILL.md'), 'utf8');
  const skill = parseSkill(text);

  it('has no problem (AC-01, AC-02, AC-04)', () => {
    expect(skillProblems(text, guideNames())).toEqual([]);
  });

  it('keeps the listing and the lines inside their limits', () => {
    expect(listing(skill).length).toBeLessThanOrEqual(MAX_LISTING);
    expect(skill.lines).toBeLessThanOrEqual(MAX_LINES);
  });

  it('puts every guide of the reference into its map', () => {
    const map = part(skill.body, '## Map of the reference');
    const guides = [...guideNames()].filter((name) => name.endsWith('.md'));
    const missing = guides.filter((name) => !map.includes(`](reference/${name})`));
    expect(missing).toEqual([]);
  });

  it('names the three tools of the server', () => {
    expect(TOOLS).toEqual(['search_docs', 'get_api', 'list_examples']);
  });

  it('is served by the one server that the plugin declares', () => {
    const config = JSON.parse(readFileSync(join(root, 'plugins', 'ecmact', '.mcp.json'), 'utf8'));
    expect(Object.keys(config.mcpServers)).toEqual(['ecmact']);
    expect(existsSync(join(root, 'plugins', 'ecmact', 'mcp', 'server.mjs'))).toBe(true);
  });
});
