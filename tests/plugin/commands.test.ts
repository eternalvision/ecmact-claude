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

      it('allows only tools of the server, with the full name', () => {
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

  it('keep review read-only (C04)', () => {
    const tools = read('review').fields.get('allowed-tools') ?? '';
    expect(tools).not.toMatch(/\b(Write|Edit|NotebookEdit)\b/);
    expect(tools).not.toMatch(/Bash\((?!git (diff|status|ls-files) )/);
  });

  it('give review the rules and guides of the skill ecmact (AC-06)', () => {
    const own = rules(read('ecmact').body);
    const copy = rules(read('review').body);
    expect([...own.keys()]).toEqual(['R01', 'R02', 'R03', 'R04', 'R05', 'R06']);
    expect(copy).toEqual(own);
  });

  it('make new run the scaffolder with --yes and a Tailwind flag (C01)', () => {
    const { fields, body } = read('new');
    expect(fields.get('allowed-tools')).toContain('Bash(npm create ecmact@latest *)');
    for (const part of [
      'npm create ecmact@latest',
      '--template',
      '--yes',
      '--tailwind',
      '--no-tailwind',
    ]) {
      expect(body, part).toContain(part);
    }
    expect(body).toMatch(/--template widget --yes/);
    expect(body).not.toMatch(/--template widget[^\n]*--(no-)?tailwind/);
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
  const expected = JSON.parse(readFileSync(join(dir, 'expected.json'), 'utf8')) as {
    findings: { rule: string; file: string; line: number }[];
    clean: string[];
  };
  const files = readdirSync(join(dir, 'src'));

  it('hold one true and one false case for every rule', () => {
    for (const rule of rules(read('ecmact').body).keys()) {
      const id = rule.toLowerCase();
      expect(files, rule).toContain(`${id}-true.ts`);
      expect(files, rule).toContain(`${id}-false.ts`);
    }
  });

  it('list the true cases as findings and the false cases as clean', () => {
    expect(expected.findings.map((finding) => finding.file)).toEqual(
      files
        .filter((file) => file.endsWith('-true.ts'))
        .sort()
        .map((file) => `src/${file}`),
    );
    expect(expected.clean).toEqual(
      files
        .filter((file) => file.endsWith('-false.ts'))
        .sort()
        .map((file) => `src/${file}`),
    );
    for (const { rule, file, line } of expected.findings) {
      expect(file.startsWith(`src/${rule.toLowerCase()}-`), file).toBe(true);
      const lines = readFileSync(join(dir, file), 'utf8').split('\n');
      expect(lines[line - 1]?.trim().length, `${file}:${line}`).toBeGreaterThan(0);
    }
  });

  it('do not name a rule inside a file, so the review has to find it', () => {
    for (const file of files) {
      expect(readFileSync(join(dir, 'src', file), 'utf8'), file).not.toMatch(/\bR0\d\b/);
    }
  });

  it('declare ecmact 3.1.2, where show is not available (R05)', () => {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    expect(pkg.dependencies.ecmact).toBe('3.1.2');
    expect(readFileSync(join(dir, 'src', 'r05-true.ts'), 'utf8')).toContain('show(');
  });

  it('give widget-empty ecmact and no source file (AC-03)', () => {
    const pkg = JSON.parse(readFileSync(join(fixtures, 'widget-empty', 'package.json'), 'utf8'));
    expect(pkg.dependencies.ecmact).toBeTruthy();
    expect(
      readdirSync(join(fixtures, 'widget-empty', 'src')).filter((f) => f.endsWith('.ts')),
    ).toEqual([]);
  });

  it('give no-ecmact no ecmact dependency (AC-04)', () => {
    const pkg = JSON.parse(readFileSync(join(fixtures, 'no-ecmact', 'package.json'), 'utf8'));
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain('ecmact');
    expect(pkg.name).toBe('no-ecmact');
  });
});
