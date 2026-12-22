import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const skills = join(root, 'plugins', 'ecmact', 'skills');
const fixtures = join(root, 'fixtures');
/** The command skills of C01 to C04, one folder each. */
const COMMANDS = ['new', 'component', 'widget', 'review'];
/** The prefix of a tool of the plugin server in `allowed-tools`, as Claude Code names it. */
const PREFIX = 'mcp__plugin_ecmact_ecmact__';
/** The tools of the server, read from its source so that a renamed tool fails here. */
const TOOLS = [
  ...readFileSync(join(root, 'server', 'src', 'server.ts'), 'utf8').matchAll(
    /registerTool\(\s*'([a-z_]+)'/g,
  ),
].map((match) => match[1] ?? '');

/** The exact `allowed-tools` of each command, so that a widened or lost grant fails. */
const ALLOWED: Record<string, string[]> = {
  new: ['Bash(npm create ecmact@latest *)', `${PREFIX}search_docs`],
  component: [
    'Read',
    'Grep',
    'Glob',
    'Write',
    'Edit',
    'Bash(npm run check)',
    'Bash(npm run typecheck)',
    'Bash(npm test)',
    `${PREFIX}get_api`,
    `${PREFIX}search_docs`,
    `${PREFIX}list_examples`,
  ],
  widget: [
    'Read',
    'Grep',
    'Glob',
    'Write',
    'Edit',
    'Bash(npm run check)',
    'Bash(npm run typecheck)',
    'Bash(npm test)',
    `${PREFIX}get_api`,
    `${PREFIX}search_docs`,
    `${PREFIX}list_examples`,
  ],
  review: [
    'Read',
    'Grep',
    'Glob',
    'Bash(git diff HEAD --name-only --relative --diff-filter=d)',
    'Bash(git ls-files --others --exclude-standard)',
    `${PREFIX}get_api`,
    `${PREFIX}search_docs`,
  ],
};

/** A parsed command skill. */
interface Command {
  fields: Map<string, string>;
  body: string;
}

/**
 * Reads one command skill.
 * @param name The folder of the skill.
 * @returns Its frontmatter fields (one line each) and its body.
 */
const read = (name: string): Command => {
  const text = readFileSync(join(skills, name, 'SKILL.md'), 'utf8');
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  const fields = new Map<string, string>();
  for (const line of (match?.[1] ?? '').split('\n')) {
    const field = /^([a-z_-]+):\s*(.*)$/.exec(line);
    if (field) fields.set(field[1] ?? '', field[2] ?? '');
  }
  return { fields, body: match?.[2] ?? '' };
};

/**
 * The rows of the rule table of a skill body: the id and the guide files each one links.
 * @param body The body of the skill.
 * @returns The map from rule id to its guide file names.
 */
const rules = (body: string): Map<string, string[]> =>
  new Map(
    body
      .split('\n')
      .filter((line) => /^\| R\d\d /.test(line))
      .map((line) => [
        line.slice(2, 5),
        [...line.matchAll(/\]\((?:\.\.\/ecmact\/)?reference\/([\w.-]+)\)/g)].map(
          (link) => link[1] ?? '',
        ),
      ]),
  );

describe('the command skills', () => {
  it('are the four of C01 to C04, and no other', () => {
    const folders = readdirSync(skills).filter((name) => name !== 'ecmact');
    expect(folders.sort()).toEqual([...COMMANDS].sort());
  });

  for (const name of COMMANDS) {
    describe(name, () => {
      const { fields, body } = read(name);

      it('has the frontmatter of C05', () => {
        expect(fields.get('name')).toBe(name);
        expect(fields.get('disable-model-invocation')).toBe('true');
        expect(fields.get('argument-hint')).toMatch(/^(["'])\[.+\]\1$/);
        expect(fields.get('description')).toMatch(/^(["']).{20,}\1$/);
        expect(fields.get('allowed-tools')).toBeTruthy();
      });

      it('allows exactly its tools, and those of the server with the full name', () => {
        expect((fields.get('allowed-tools') ?? '').match(/(?:Bash\([^)]*\)|\S+)/g)).toEqual(
          ALLOWED[name],
        );
        const used = (fields.get('allowed-tools') ?? '').match(/mcp__\S+/g) ?? [];
        for (const tool of used) {
          expect(tool.startsWith(PREFIX), tool).toBe(true);
          expect(TOOLS, tool).toContain(tool.slice(PREFIX.length));
        }
      });

      it('links only files that exist', () => {
        for (const link of body.matchAll(/\]\(\.\.\/([\w./-]+)\)/g)) {
          expect(existsSync(join(skills, link[1] ?? '')), link[1]).toBe(true);
        }
      });
    });
  }

  it('forbid review to write, besides leaving it no write tool (C04)', () => {
    const { fields } = read('review');
    expect(fields.get('disallowed-tools')).toBe('Write Edit NotebookEdit');
    expect(fields.get('allowed-tools')).not.toMatch(/\b(Write|Edit|NotebookEdit)\b/);
  });

  it('give review the rules of the skill ecmact, word for word (AC-06, S7)', () => {
    const row = (body: string): string[] =>
      body
        .split('\n')
        .filter((line) => /^\| R\d\d /.test(line))
        .map((line) =>
          line
            .replaceAll('../ecmact/reference/', 'reference/')
            .replace(/\s+/g, ' ')
            .replace(/ \|$/, ' |'),
        );
    const own = rules(read('ecmact').body);
    expect([...own.keys()]).toEqual(['R01', 'R02', 'R03', 'R04', 'R05', 'R06']);
    expect(rules(read('review').body)).toEqual(own);
    expect(row(read('review').body)).toEqual(row(read('ecmact').body));
  });

  it('make new run the scaffolder with --yes and one Tailwind flag, on every line (C01)', () => {
    const { fields, body } = read('new');
    expect(fields.get('allowed-tools')).toContain('Bash(npm create ecmact@latest *)');
    const lines = body.split('\n').filter((line) => line.includes('`npm create ecmact@latest '));
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line, line).toContain('--yes');
      expect(line, line).toContain('--template');
      const flags = line.match(/--(?:no-)?tailwind/g) ?? [];
      expect(flags, line).toHaveLength(line.includes('--template widget') ? 0 : 1);
    }
    expect(lines.map((line) => /--tailwind|--no-tailwind/.exec(line)?.[0])).toEqual([
      '--no-tailwind',
      '--tailwind',
      undefined,
    ]);
    expect(body).toContain('Never add `--force`');
  });

  it('make component run the checks of the project (C02)', () => {
    const { body } = read('component');
    for (const part of [
      'src/components/',
      'npm run check',
      'npm run typecheck',
      'npm test',
      'vitest',
    ]) {
      expect(body, part).toContain(part);
    }
  });

  it('make widget refuse a name without a hyphen (C03, AC-03)', () => {
    const { body } = read('widget');
    for (const part of ['defineWidget', 'hyphen', 'pricetag', 'price-tag', 'attributes', 'css']) {
      expect(body, part).toContain(part);
    }
  });

  it('make review stop in a project without ecmact (C04, AC-04)', () => {
    expect(read('review').body).toContain('no `ecmact` dependency');
  });
});

describe('the fixtures', () => {
  const dir = join(fixtures, 'review-rules');
  const expected = JSON.parse(
    readFileSync(join(fixtures, 'review-rules.expected.json'), 'utf8'),
  ) as {
    findings: { rule: string; file: string; line: number; code: string }[];
    clean: string[];
  };
  const files = readdirSync(join(dir, 'src')).map((file) => `src/${file}`);

  it('hold one true and one false case for every rule', () => {
    const own = [...rules(read('ecmact').body).keys()];
    expect(expected.findings.map((finding) => finding.rule)).toEqual(own);
    expect(expected.findings.length + expected.clean.length).toBe(own.length * 2);
    expect([...expected.findings.map((finding) => finding.file), ...expected.clean].sort()).toEqual(
      files,
    );
  });

  it('put each finding on the line that holds its code', () => {
    for (const { file, line, code } of expected.findings) {
      const lines = readFileSync(join(dir, file), 'utf8').split('\n');
      expect(lines[line - 1], `${file}:${line}`).toContain(code);
      expect(
        lines.filter((text) => text.includes(code)),
        file,
      ).toHaveLength(1);
    }
  });

  it('give the project no hint of its answers: neutral names, no rule id, no answer file', () => {
    expect(readdirSync(dir).sort()).toEqual(['package.json', 'src']);
    for (const file of files) {
      expect(file, file).not.toMatch(/R?0\d|true|false|bad|good/i);
      expect(readFileSync(join(dir, file), 'utf8'), file).not.toMatch(/\bR0\d\b/);
    }
  });

  it('declare ecmact 3.1.2, where show is not available (R05)', () => {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    expect(pkg.dependencies.ecmact).toBe('3.1.2');
    expect(readFileSync(join(dir, 'src', 'panel.ts'), 'utf8')).toContain('show(');
  });

  it('give widget-empty ecmact and no source file (AC-03)', () => {
    const pkg = JSON.parse(readFileSync(join(fixtures, 'widget-empty', 'package.json'), 'utf8'));
    expect(pkg.dependencies.ecmact).toBeTruthy();
    expect(
      readdirSync(join(fixtures, 'widget-empty', 'src')).filter((file) => file.endsWith('.ts')),
    ).toEqual([]);
  });

  it('give no-ecmact no ecmact dependency (AC-04)', () => {
    const pkg = JSON.parse(readFileSync(join(fixtures, 'no-ecmact', 'package.json'), 'utf8'));
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain('ecmact');
    expect(pkg.name).toBe('no-ecmact');
  });
});
