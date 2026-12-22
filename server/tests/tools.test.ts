import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TEXTS, makePlugin, makeProject, writeReference } from '#server-tests/fixture';
import { readPluginReference } from '#server/reference';
import { MAX_DECLARATION, createLookup, type Lookup } from '#server/tools';
import { describe, expect, it } from 'vitest';

const plugin = readPluginReference(
  makePlugin(`github:eternalvision/ecmact#0123456789abcdef0123456789abcdef01234567`),
);
const LABEL = plugin.label;

/**
 * Makes the lookups for a project directory.
 *
 * @param project - The directory, or `undefined` for none.
 * @returns The lookups.
 */
const lookup = (project?: string): Lookup =>
  createLookup({ env: { CLAUDE_PROJECT_DIR: project }, roots: async () => [], plugin });

describe('get_api', () => {
  it('finds signal with its declaration and its guide (AC-01)', async () => {
    const { project } = makeProject('3.1.2');
    const answer = await lookup(project).getApi('signal');
    expect(answer).toMatchObject({
      installed: '3.1.2',
      reference: LABEL,
      found: true,
      name: 'signal',
      guide: 'signals.md',
      url: 'https://ecmact.dev/docs/signals',
    });
    expect(answer.declaration).toContain('export declare const signal');
    expect(answer.since).toBeUndefined();
  });

  it('says that show is available from 3.2.0 when 3.1.2 is installed (AC-02)', async () => {
    const { project } = makeProject('3.1.2');
    const answer = await lookup(project).getApi('show');
    expect(answer).toMatchObject({ found: true, since: '3.2.0' });
    expect(answer.notes?.join(' ')).toContain('show is available from 3.2.0; 3.1.2 is installed.');
  });

  it('does not warn when the installed version has it, a pre-release included (AC-09)', async () => {
    for (const version of ['3.2.0', '3.2.0-beta.1', '4.0.0']) {
      const { project } = makeProject(version);
      expect((await lookup(project).getApi('show')).notes).toBeUndefined();
    }
    const { project } = makeProject('3.1.9');
    expect((await lookup(project).getApi('show')).notes).toHaveLength(1);
  });

  it('suggests near names for useState and points to signals.md (AC-03)', async () => {
    const { project } = makeProject('3.1.2');
    const answer = await lookup(project).getApi('useState');
    expect(answer).toMatchObject({ found: false, guide: 'signals.md' });
    expect(answer.nearest).toHaveLength(5);
    expect(answer.notes?.join(' ')).toContain('state in ECMact lives in signals');
  });

  it('suggests names for an unknown name that is no hook', async () => {
    const answer = await lookup().getApi('sigl');
    expect(answer).toMatchObject({ found: false, nearest: expect.arrayContaining(['signal']) });
    expect(answer.guide).toBeUndefined();
  });

  it('suggests names with no note when 3.1.2 is installed and the name is unknown', async () => {
    const { project } = makeProject('3.1.2');
    expect((await lookup(project).getApi('sigl')).notes).toBeUndefined();
  });

  it('answers from the plugin copy and says the version is unknown without a project (AC-04)', async () => {
    for (const project of [undefined, makeProject(null).project]) {
      const answer = await lookup(project).getApi('signal');
      expect(answer).toMatchObject({ installed: null, reference: LABEL, found: true });
      expect(answer.notes?.[0]).toContain('unknown');
    }
  });

  it('returns an export that only types.md names, with no guide', async () => {
    const answer = await lookup().getApi('orphan');
    expect(answer).toMatchObject({ found: true, name: 'orphan' });
    expect(answer.guide).toBeUndefined();
    expect(answer.url).toBeUndefined();
  });

  it('matches without case and carries a type with no summary', async () => {
    expect(await lookup().getApi('SIGNAL')).toMatchObject({ name: 'signal' });
    const type = await lookup().getApi('Getter');
    expect(type).toMatchObject({ name: 'Getter', guide: 'signals.md' });
    expect(type.summary).toBeUndefined();
  });

  it('uses the installed reference and takes since from the plugin copy', async () => {
    const texts = {
      ...TEXTS,
      'types.md': TEXTS['types.md']?.replace(' * @since 3.2.0\n', '') ?? '',
    };
    const { project } = makeProject('3.1.2', texts);
    const answer = await lookup(project).getApi('show');
    expect(answer.since).toBe('3.2.0');
    expect(answer.declaration).not.toContain('@since');
    expect(answer.reference).toBe('3.1.2');
    expect(answer.notes?.[0]).toContain('comes from the reference of the installed ecmact 3.1.2');
  });

  it('names the plugin reference when an export only the plugin has answers, and the installed one for its own', async () => {
    const texts = {
      ...TEXTS,
      'api.md': `${TEXTS['api.md']}\n\n| Export | What it is | Read |\n| --- | --- | --- |\n| \`extra\` | Only here. | [docs](signals.md) |\n`,
      'types.md': `${TEXTS['types.md']}\n\n### \`extra\`\n\n\`\`\`ts\ndeclare const extra: 1;\n\`\`\`\n`,
    };
    const { project } = makeProject('3.1.2', texts);
    expect(await lookup(project).getApi('extra')).toMatchObject({
      found: true,
      reference: '3.1.2',
    });
    expect(await lookup(project).getApi('show')).toMatchObject({ reference: '3.1.2' });
    const fallback = makeProject('3.1.2', { ...TEXTS, 'types.md': '# T\n', 'api.md': '# A\n' });
    expect(await lookup(fallback.project).getApi('signal')).toMatchObject({ reference: LABEL });
  });

  it('cuts a declaration that is too long and says so', async () => {
    const long = `### \`signal\`\n\n\`\`\`ts\n${'x'.repeat(30_000)}\n\`\`\`\n`;
    const { project } = makeProject('3.1.2', { ...TEXTS, 'types.md': `# Types\n\n${long}` });
    const answer = await lookup(project).getApi('signal');
    expect(answer.declaration).toHaveLength(MAX_DECLARATION);
    expect(answer.notes?.join(' ')).toContain('cut to 20000 characters');
  });

  it('answers from the plugin for an export the installed reference lacks, and says so', async () => {
    const texts = { ...TEXTS, 'types.md': '# Types\n', 'api.md': '# API\n' };
    const { project } = makeProject('3.1.2', texts);
    const answer = await lookup(project).getApi('signal');
    expect(answer.found).toBe(true);
    expect(answer.notes?.join(' ')).toContain('not in the reference of the installed package');
    const unknown = await lookup(project).getApi('nothing');
    expect(unknown.found).toBe(false);
  });
});

describe('where the reference comes from', () => {
  it('says nothing of a package that has no reference, as 3.1.2 has none', async () => {
    const { project } = makeProject('3.1.2');
    const answer = await lookup(project).searchDocs('signal');
    expect(answer).toMatchObject({ installed: '3.1.2', reference: LABEL });
    expect(answer.notes).toBeUndefined();
  });

  it('does not use a reference of another version than the installed one', async () => {
    const other = makeProject('3.1.2');
    writeReference(join(other.packageDirectory, 'llm'), TEXTS, '9.9.9');
    const answer = await lookup(other.project).getApi('signal');
    expect(answer).toMatchObject({ installed: '3.1.2', reference: LABEL });
    expect(answer.notes?.[0]).toContain('(9.9.9) was not used: the installed version is 3.1.2');
  });

  it('does not use a reference when the installed version cannot be read, and says what answers', async () => {
    const { project, packageDirectory } = makeProject('latest', TEXTS);
    writeFileSync(join(packageDirectory, 'package.json'), JSON.stringify({ version: 'latest' }));
    const answer = await lookup(project).getApi('signal');
    expect(answer).toMatchObject({ installed: null, reference: LABEL });
    expect(answer.notes?.join(' ')).toContain('is unknown');
    expect(answer.notes?.join(' ')).toContain(`the reference ${LABEL} of the plugin answers`);
  });

  it('names the file that has the source of the examples, for both origins', async () => {
    const own = await lookup().listExamples();
    expect(own.notes?.join(' ')).toContain(join('skills', 'ecmact', 'reference', 'examples.md'));
    const { project, packageDirectory } = makeProject('3.1.2', TEXTS);
    const installed = await lookup(project).listExamples();
    expect(installed.notes?.join(' ')).toContain(join(packageDirectory, 'llm', 'examples.md'));
  });

  it('names a package whose reference is refused and falls back to the plugin copy', async () => {
    const { project, packageDirectory } = makeProject('3.1.2', TEXTS);
    writeFileSync(join(packageDirectory, 'llm', 'signals.md'), 'tampered');
    const answer = await lookup(project).searchDocs('signal');
    expect(answer.notes?.[0]).toContain(
      'The reference of the installed package was not used (signals.md',
    );
    expect(answer.reference).toBe(LABEL);
    expect(answer.results[0]?.guide).toBe('signals.md');
  });

  it('knows the version when the package has none readable', async () => {
    const { project } = makeProject(null, TEXTS);
    expect((await lookup(project).listExamples()).installed).toBeNull();
  });

  it('reads the reference of the installed package when it has one', async () => {
    const texts = {
      ...TEXTS,
      'signals.md': '# Signals\n\n<a id="own"></a>\n## Own text\n\nonly here\n',
    };
    const { project } = makeProject('3.1.2', texts);
    const answer = await lookup(project).searchDocs('only');
    expect(answer.results[0]).toMatchObject({ anchor: 'own' });
    expect(answer.reference).toBe('3.1.2');
    expect(answer.notes?.[0]).toContain('comes from the reference of the installed ecmact 3.1.2');
  });
});

describe('search_docs and list_examples', () => {
  it('limits the hits between 1 and 10', async () => {
    expect((await lookup().searchDocs('signal', 1)).results).toHaveLength(1);
    expect((await lookup().searchDocs('signal', 0)).results).toHaveLength(1);
    expect((await lookup().searchDocs('signal', 99)).results.length).toBeGreaterThan(1);
    expect((await lookup().searchDocs('signal')).results.length).toBeGreaterThan(1);
  });

  it('does not search the files of the API or the examples', async () => {
    const guides = new Set(
      (await lookup().searchDocs('signal', 10)).results.map((hit) => hit.guide),
    );
    expect([...guides].sort()).toEqual(['components.md', 'signals.md']);
  });

  it('lists the examples of a group, or all (AC-05)', async () => {
    const some = await lookup().listExamples('requests');
    expect(some.examples.map(({ id }) => id)).toEqual(['load', 'plain']);
    expect((await lookup().listExamples()).examples).toHaveLength(3);
  });
});
