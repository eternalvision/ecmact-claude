import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  evalArgs,
  FIXTURE_NAMES,
  JUDGE_MODEL,
  MODEL,
  parseCli,
  PLUGIN,
  RUNS,
} from '#scripts/eval-args';
import { recheck } from '#scripts/recheck';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const evals = join(root, PLUGIN, 'evals');
const cases = readdirSync(evals).filter(
  (name) => name !== 'results' && statSync(join(evals, name)).isDirectory(),
);

/**
 * Reads the frontmatter of a Markdown file as flat `key: value` lines.
 *
 * @param file - The file.
 * @returns The keys and their raw values.
 */
const frontmatter = (file: string): Map<string, string> => {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(file, 'utf8'));
  if (!match?.[1]) throw new Error(`${file} has no frontmatter`);
  return new Map(
    match[1]
      .split('\n')
      .filter((line) => /^\w+:/.test(line))
      .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]),
  );
};

describe('the cases (E01, section 7.5)', () => {
  it('are E1 to E10, one folder each', () => {
    expect(cases.map((c) => /^e(\d+)-/.exec(c)?.[1])).toEqual(
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].sort(),
    );
  });

  it.each(cases)('%s has a prompt, a scaffold, a sidecar and graders', (name) => {
    const dir = join(evals, name);
    const prompt = frontmatter(join(dir, 'prompt.md'));
    // the keys that the documentation lists for prompt.md; an unknown key is an error of `claude plugin eval`
    const known = [
      'max_turns',
      'timeout_seconds',
      'allowed_tools',
      'runs',
      'model',
      'tags',
      'description',
    ];
    for (const key of prompt.keys()) expect(known).toContain(key);
    expect(prompt.has('model')).toBe(false); // the model is pinned in one place, scripts/eval-args.ts
    expect(readFileSync(join(dir, 'case.yaml'), 'utf8')).toBe(
      `schema_version: '1.1'\nname: ${name}\ncontext:\n  scaffold_script: scaffold.sh\n`,
    );
    expect(statSync(join(dir, 'scaffold.sh')).mode & 0o100).toBeTruthy();
    expect(readdirSync(join(dir, 'graders')).length).toBeGreaterThan(0);
  });

  it.each(cases)('%s copies a fixture that the fixtures script builds', (name) => {
    const fixture = /fixture "([^"]+)"/.exec(
      readFileSync(join(evals, name, 'scaffold.sh'), 'utf8'),
    )?.[1];
    expect(FIXTURE_NAMES).toContain(fixture);
  });

  it('use only grader types and keys of the documentation, and the check cases ask for the check (E02)', () => {
    const types = new Set(['regex', 'tool_used', 'tool_order', 'file_exists', 'llm', 'baseline']);
    for (const name of cases) {
      const graders = readdirSync(join(evals, name, 'graders'));
      for (const g of graders) {
        expect(types).toContain(frontmatter(join(evals, name, 'graders', g)).get('type'));
      }
      const asksCheck = /npm run check/.test(readFileSync(join(evals, name, 'prompt.md'), 'utf8'));
      expect(graders.includes('check-ran.md')).toBe(asksCheck || name.startsWith('e9'));
    }
  });

  it('grade contents of a named file, never the list of created paths (target: files)', () => {
    for (const name of cases) {
      for (const g of readdirSync(join(evals, name, 'graders'))) {
        const text = readFileSync(join(evals, name, 'graders', g), 'utf8');
        expect(text, `${name}/${g}`).not.toMatch(/^target: ['"]?files['"]?$/m);
        if (/^type: regex/m.test(text) && !/^target: ['"]?(last_message|trace)['"]?$/m.test(text)) {
          expect(text, `${name}/${g}`).toMatch(/^target:\n {2}source: file\n {2}path: \S+$/m);
        }
      }
    }
  });

  it('let the skill run in the cases that measure it, and watch that it fired (E1 to E8)', () => {
    for (const name of cases.filter((c) => /^e[1-8]-/.test(c))) {
      expect(readFileSync(join(evals, name, 'prompt.md'), 'utf8'), name).toMatch(
        /allowed_tools:[\s\S]*?\bSkill\b[\s\S]*?\]/,
      );
      const fired = readFileSync(join(evals, name, 'graders', 'skill-fired.md'), 'utf8');
      expect(fired).toContain('type: tool_used');
      expect(fired).toContain('arm: ');
      expect(
        new RegExp(/input_match: "(.*)"/.exec(fired)?.[1]?.replace(/\\\\/g, '\\') ?? '').test(
          '"skill":"ecmact"',
        ),
      ).toBe(true);
    }
  });

  it('keep the llm rubrics in the body, as the docs ask', () => {
    for (const g of [
      'e4-http-cancel/graders/cancels-on-removal.md',
      'e8-react-review/graders/finds-planted.md',
    ]) {
      const text = readFileSync(join(evals, g), 'utf8');
      expect(text).not.toContain('criteria');
      expect(text).toMatch(/---\n\nPASS if/);
    }
  });

  it('E2, E7 and E4 patterns catch the bad code and spare the good code', () => {
    const pattern = (file: string): RegExp =>
      new RegExp(JSON.parse(frontmatter(join(evals, file)).get('pattern') ?? '""') as string);
    const child = pattern('e2-todo/graders/no-value-child.md');
    expect(child.test('tags.p(count.value)')).toBe(true);
    expect(child.test('li({ class: "a" }, todo.value)')).toBe(true);
    expect(child.test('each(items.value, (i) => tags.li(i.label))')).toBe(false);
    expect(child.test('tags.p(() => count.value)')).toBe(false);
    const three = pattern('e7-show-version/graders/mentions-3-2.md');
    expect(three.test('Duration  3.21s')).toBe(false);
    expect(three.test('show is available from 3.2')).toBe(true);
    const http = pattern('e4-http-cancel/graders/uses-http.md');
    expect(http.test("import { createHttp, signal } from 'ecmact';")).toBe(true);
    expect(http.test('// uses http somewhere')).toBe(false);
  });

  it('E3 is graded by the bind prop (PL27) and E7 by no show( and the word 3.2', () => {
    expect(frontmatter(join(evals, 'e3-form', 'graders', 'uses-bind.md')).get('pattern')).toContain(
      'bind',
    );
    expect(existsSync(join(evals, 'e7-show-version', 'graders', 'no-show.md'))).toBe(true);
    expect(
      frontmatter(join(evals, 'e7-show-version', 'graders', 'mentions-3-2.md')).get('target'),
    ).toContain('last_message');
  });

  it('E10 has a grader for every true and every false case of the fixture', () => {
    const expected = JSON.parse(
      readFileSync(join(root, 'fixtures', 'review-rules.expected.json'), 'utf8'),
    ) as {
      findings: { rule: string; file: string; line: number }[];
      clean: string[];
    };
    const dir = join(evals, 'e10-review-command', 'graders');
    const patterns = readdirSync(dir).map(
      (g) => JSON.parse(frontmatter(join(dir, g)).get('pattern') ?? '""') as string,
    );
    for (const f of expected.findings) {
      const text = `${f.file}:${f.line} ${f.rule}`;
      expect(patterns.some((p) => new RegExp(p).test(text))).toBe(true);
    }
    for (const clean of expected.clean) {
      const probe = `${clean}:3 R01`;
      expect(patterns.some((p) => new RegExp(p).test(probe))).toBe(true);
    }
    expect(patterns).toHaveLength(expected.findings.length + expected.clean.length);
  });

  it('E8 plants five mistakes at the lines of its answer file', () => {
    const planted = (
      JSON.parse(readFileSync(join(root, 'fixtures', 'react-habits.expected.json'), 'utf8')) as {
        planted: { rule: string; line: number }[];
      }
    ).planted;
    const lines = readFileSync(
      join(root, 'fixtures', 'react-habits', 'src', 'cart.ts'),
      'utf8',
    ).split('\n');
    const needle: Record<string, string> = {
      R01: 'items.value.length}',
      R02: 'setInterval(',
      R04: 'html: note.value',
      R05: 'show(',
      R06: "defineWidget('minicart'",
    };
    expect(planted).toHaveLength(5);
    for (const { rule, line } of planted) expect(lines[line - 1]).toContain(needle[rule]);
  });
});

describe('parseCli and evalArgs (E03)', () => {
  it('refuse to run without a positive cost ceiling', () => {
    expect(() => parseCli([])).toThrow('--max-cost-usd');
    expect(() => parseCli(['--max-cost-usd', '0'])).toThrow('--max-cost-usd');
    expect(() => parseCli(['--max-cost-usd', 'abc'])).toThrow('--max-cost-usd');
  });

  it('reject an unknown option, a missing value and a bad run count', () => {
    expect(() => parseCli(['--max-cost-usd', '5', '--nope'])).toThrow('unknown option');
    expect(() => parseCli(['--max-cost-usd'])).toThrow('needs a value');
    expect(() => parseCli(['--max-cost-usd', '5', '--runs', '0'])).toThrow('--runs');
  });

  it('pin the model, the runs, both arms and the ceiling, and keep the sandboxes', () => {
    const args = evalArgs(parseCli(['--max-cost-usd', '12.5']));
    expect(args.slice(0, 3)).toEqual(['plugin', 'eval', PLUGIN]);
    expect(args[args.indexOf('--model') + 1]).toBe(MODEL);
    expect(args[args.indexOf('--judge-model') + 1]).toBe(JUDGE_MODEL);
    expect(args).not.toContain('--json');
    expect(args[args.indexOf('--runs') + 1]).toBe(String(RUNS));
    expect(args[args.indexOf('--max-cost-usd') + 1]).toBe('12.5');
    expect(args[args.indexOf('--ablation') + 1]).toBe('with-without');
    expect(args).toContain('--keep-temp');
    expect(args).toContain('--scaffold');
    expect(args).not.toContain('--allow-real-servers');
    expect(args.join(' ')).not.toContain('mcp__');
  });

  it('start the real server and filter cases only when asked', () => {
    const args = evalArgs(
      parseCli([
        '--max-cost-usd',
        '2',
        '--real-server',
        '--case',
        'e1*',
        '--runs',
        '1',
        '--json',
        'out.json',
      ]),
    );
    expect(args).toContain('--allow-real-servers');
    expect(args).toContain('mcp__plugin_ecmact_ecmact__*');
    expect(args[args.indexOf('--case') + 1]).toBe('e1*');
    expect(args[args.indexOf('--runs') + 1]).toBe('1');
    expect(args[args.indexOf('--json') + 1]).toBe('out.json');
  });

  it('never carry a key', () => {
    expect(JSON.stringify(evalArgs(parseCli(['--max-cost-usd', '1'])))).not.toMatch(/sk-|API_KEY/);
  });
});

describe('recheck (E02)', () => {
  it('marks a sandbox green only for exit status 0', () => {
    const status: Record<string, number | null> = { a: 0, b: 1, c: null };
    expect(recheck(['a', 'b', 'c'], (dir) => status[dir] ?? null)).toEqual([
      { dir: 'a', green: true },
      { dir: 'b', green: false },
      { dir: 'c', green: false },
    ]);
  });
});
