import { buildApi, findApi, type ApiEntry, type ApiIndex } from '#server/api';
import { parseExamples, type Example, type Group } from '#server/examples';
import { nearest } from '#server/nearest';
import { join } from 'node:path';
import { projectDirectory, readInstalled } from '#server/project';
import { NO_REFERENCE, readInstalledReference, type Reference } from '#server/reference';
import { searchSections, type Hit } from '#server/search';
import { guideUrl, parseSections, type Section } from '#server/sections';
import { compareVersions, parseVersion } from '#server/semver';

/** Files that are not guides: they are looked up by other tools, or are indexes. */
const NOT_GUIDES = new Set(['api.md', 'types.md', 'examples.md']);

/** The longest declaration an answer carries. */
export const MAX_DECLARATION = 20_000;

/** A reference with the indexes the tools read. */
interface Indexed {
  /** The reference. */
  reference: Reference;
  /** The sections of every guide. */
  sections: Section[];
  /** The exports. */
  api: ApiIndex;
  /** The examples. */
  examples: Example[];
}

/** What every answer carries. */
interface Answer {
  /** The installed version of `ecmact`, or `null` when unknown. */
  installed: string | null;
  /** The version of the reference that was quoted. */
  reference: string;
  /** Things the reader must know, such as why the plugin copy answered. */
  notes?: string[];
}

/** The answer of `search_docs`. */
export interface SearchAnswer extends Answer {
  /** The best sections. */
  results: Hit[];
}

/** The answer of `get_api`. */
export interface ApiAnswer extends Answer {
  /** Whether the name is an export. */
  found: boolean;
  /** The name as the reference spells it. */
  name?: string;
  /** The summary. */
  summary?: string;
  /** The declaration with its JSDoc. */
  declaration?: string;
  /** The version that added it. */
  since?: string;
  /** The file name of the guide. */
  guide?: string;
  /** The address of the guide. */
  url?: string;
  /** The five nearest names, when none matched. */
  nearest?: string[];
}

/** The answer of `list_examples`. */
export interface ExamplesAnswer extends Answer {
  /** The examples of the group, or of every group. */
  examples: Example[];
}

/** What the tools are made of. */
export interface Lookup {
  /** Ranks sections of the guides. */
  searchDocs: (query: string, limit?: number) => Promise<SearchAnswer>;
  /** Finds an export. */
  getApi: (symbol: string) => Promise<ApiAnswer>;
  /** Lists the examples. */
  listExamples: (group?: Group) => Promise<ExamplesAnswer>;
}

/** Where the server finds its inputs. */
export interface LookupOptions {
  /** The environment of the process. */
  env: Record<string, string | undefined>;
  /** Asks the client for its roots as `file:` addresses. */
  roots: () => Promise<string[]>;
  /** The reference of the plugin. */
  plugin: Reference;
}

/**
 * Builds the indexes of a reference.
 *
 * @param reference - The reference.
 * @returns The reference with its sections, exports and examples.
 */
const index = (reference: Reference): Indexed => {
  /**
   * Reads a file of the reference.
   *
   * @param name - The plain file name.
   * @returns Its text; the three files it is asked for are required by the reader.
   */
  const text = (name: string): string => reference.texts.get(name) as string;
  return {
    reference,
    sections: [...reference.texts]
      .filter(([name]) => name.endsWith('.md') && !NOT_GUIDES.has(name))
      .flatMap(([name, content]) => parseSections(name, content)),
    api: buildApi(text('api.md'), text('types.md')),
    examples: parseExamples(text('examples.md')),
  };
};

/**
 * Makes the three lookups over the reference of the plugin and, when it has one, the reference of the
 * installed package.
 *
 * @param options - The inputs of the server: `env`, `roots` and `plugin`.
 * @returns The lookups.
 */
export const createLookup = (options: LookupOptions): Lookup => {
  const { env, roots, plugin } = options;
  const own = index(plugin);

  /**
   * Reads the project of this call: its installed version and which reference answers.
   *
   * @returns The answer so far, the installed version and the two references.
   */
  const context = async (): Promise<{
    installed: string | null;
    notes: string[];
    main: Indexed;
  }> => {
    const { version, directory } = readInstalled(await projectDirectory(env, roots));
    const notes: string[] = [];
    if (!version) {
      notes.push(
        `The installed version of ecmact is unknown (no project, no node_modules/ecmact or no readable version); the reference ${plugin.label} of the plugin answers.`,
      );
    }
    if (directory) {
      const loaded = readInstalledReference(directory);
      if ('reference' in loaded) {
        if (version && loaded.reference.version === version) {
          notes.push(
            `The text comes from the reference of the installed ecmact ${version} in node_modules of the project.`,
          );
          return { installed: version, notes, main: index(loaded.reference) };
        }
        notes.push(
          `The reference of the installed package (${loaded.reference.version}) was not used: the installed version is ${version ?? 'unknown'}; the reference ${plugin.label} of the plugin answers.`,
        );
      } else if (loaded.problem !== NO_REFERENCE) {
        notes.push(
          `The reference of the installed package was not used (${loaded.problem}); the reference ${plugin.label} of the plugin answers.`,
        );
      }
    }
    return { installed: version, notes, main: own };
  };

  return {
    /**
     * Ranks sections.
     *
     * @param query - The words to look for.
     * @param limit - The most hits, from 1 to 10.
     * @returns The answer.
     */
    searchDocs: async (query, limit = 5) => {
      const { installed, notes, main } = await context();
      return {
        installed,
        reference: main.reference.label,
        ...(notes.length ? { notes } : {}),
        results: searchSections(main.sections, query, Math.min(Math.max(Math.trunc(limit), 1), 10)),
      };
    },
    /**
     * Finds an export.
     *
     * @param symbol - The name.
     * @returns The answer.
     */
    getApi: async (symbol) => {
      const { installed, notes, main } = await context();
      let used = main;
      let entry: ApiEntry | undefined = findApi(main.api, symbol);
      if (!entry) {
        entry = findApi(own.api, symbol);
        if (entry && main !== own) {
          notes.push(
            `${entry.name} is not in the reference of the installed package; the reference ${plugin.label} of the plugin answers.`,
          );
        }
        used = own;
      }
      if (!entry) {
        const names = [...main.api.keys(), ...own.api.keys()];
        const hook = /^use[A-Z]/.test(symbol);
        if (hook) {
          notes.push(
            'ECMact has no hooks: state in ECMact lives in signals. See signals.md for signal, computed and effect.',
          );
        }
        return {
          installed,
          reference: main.reference.label,
          ...(notes.length ? { notes } : {}),
          found: false,
          ...(hook ? { guide: 'signals.md', url: guideUrl('signals.md') } : {}),
          nearest: nearest([...new Set(names)], symbol),
        };
      }
      const since = findApi(own.api, entry.name)?.since ?? entry.since;
      const declaration = entry.declaration?.slice(0, MAX_DECLARATION);
      if (declaration !== entry.declaration) {
        notes.push(`The declaration of ${entry.name} is cut to ${MAX_DECLARATION} characters.`);
      }
      if (since && installed && parseVersion(since) && compareVersions(since, installed) > 0) {
        notes.push(`${entry.name} is available from ${since}; ${installed} is installed.`);
      }
      return {
        installed,
        reference: used.reference.label,
        ...(notes.length ? { notes } : {}),
        found: true,
        name: entry.name,
        ...(entry.summary ? { summary: entry.summary } : {}),
        ...(declaration ? { declaration } : {}),
        ...(since ? { since } : {}),
        ...(entry.guide ? { guide: entry.guide, url: guideUrl(entry.guide) } : {}),
      };
    },
    /**
     * Lists examples.
     *
     * @param group - One group, or all when missing.
     * @returns The answer.
     */
    listExamples: async (group) => {
      const { installed, notes, main } = await context();
      notes.push(
        `The source of every example is in ${join(main.reference.directory, 'examples.md')}.`,
      );
      return {
        installed,
        reference: main.reference.label,
        notes,
        examples: main.examples.filter((example) => !group || example.group === group),
      };
    },
  };
};
