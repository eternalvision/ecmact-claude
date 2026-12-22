/** The model that every eval run uses (QP2 of the plan, E03). A change of it is a decision of the owner. */
export const MODEL = 'claude-sonnet-5-5';

/** The model of the `llm` graders, pinned like the model under test (the docs default to an alias). */
export const JUDGE_MODEL = 'claude-haiku-5-5';

/** The runs of each case in each arm (E03). */
export const RUNS = 3;

/** The plugin whose `evals/` folder holds the cases. The marketplace root is not a plugin, so this folder is the target. */
export const PLUGIN = 'plugins/ecmact';

/** The fixture projects every case may copy, in `.eval-fixtures/` (see `scripts/fixtures.ts`). */
export const FIXTURE_NAMES = ['app', 'widget', 'review-rules', 'react-habits'] as const;

/** Tools that the operator grants to the agent under test, besides the ones a case lists. */
export const GRANTED_TOOLS = [
  'Write',
  'Edit',
  'Bash(npm run check:*)',
  'Bash(npm run build:*)',
  'Bash(npm run typecheck:*)',
  'Bash(npm test:*)',
] as const;

/** The tools of the plugin's own server, granted only when the real server is allowed. */
export const SERVER_TOOLS = 'mcp__plugin_ecmact_ecmact__*';

/** What the command line of `npm run eval` carries. */
export interface EvalOptions {
  /** The hard cost ceiling in US dollars; there is no default, the owner fixes it after the measuring run. */
  maxCostUsd: number;
  /** A glob of case names, to run fewer cases. */
  caseGlob?: string;
  /** Runs per case and arm, instead of the default. */
  runs?: number;
  /** Start the plugin's real MCP server in the run (it runs as the user, outside the sandbox of shell tools). */
  realServer: boolean;
  /** Where the JSON result is written. */
  json?: string;
}

/**
 * Reads the command line of `npm run eval`.
 *
 * @param argv - The arguments after the script name.
 * @returns The options.
 * @throws {Error} When the ceiling is missing or not a positive number, or an option is unknown.
 */
export const parseCli = (argv: readonly string[]): EvalOptions => {
  let maxCostUsd = NaN;
  const options: Omit<EvalOptions, 'maxCostUsd'> = { realServer: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    /**
     * Takes the value that follows the flag.
     *
     * @returns The value.
     */
    const value = (): string => {
      const next = argv[++i];
      if (next === undefined) throw new Error(`${flag} needs a value`);
      return next;
    };
    if (flag === '--max-cost-usd') maxCostUsd = Number(value());
    else if (flag === '--case') options.caseGlob = value();
    else if (flag === '--runs') options.runs = Number(value());
    else if (flag === '--json') options.json = value();
    else if (flag === '--real-server') options.realServer = true;
    else throw new Error(`unknown option ${flag}`);
  }
  if (!Number.isFinite(maxCostUsd) || maxCostUsd <= 0) {
    throw new Error(
      "--max-cost-usd <usd> is required: a run is paid, and the ceiling is the owner's to name",
    );
  }
  if (
    options.runs !== undefined &&
    (!Number.isInteger(options.runs) || options.runs < 1 || options.runs > 50)
  ) {
    throw new Error('--runs must be a whole number from 1 to 50');
  }
  return { maxCostUsd, ...options };
};

/**
 * Builds the arguments of `claude plugin eval` for a run.
 *
 * @param options - What the command line carried.
 * @returns The arguments, the target first as the documentation asks.
 */
export const evalArgs = (options: EvalOptions): string[] => {
  const granted = options.realServer ? [...GRANTED_TOOLS, SERVER_TOOLS] : [...GRANTED_TOOLS];
  return [
    'plugin',
    'eval',
    PLUGIN,
    '--trust-plugin',
    '--scaffold',
    '--keep-temp',
    '--no-publish',
    '--ablation',
    'with-without',
    '--model',
    MODEL,
    '--judge-model',
    JUDGE_MODEL,
    '--runs',
    String(options.runs ?? RUNS),
    '--max-cost-usd',
    String(options.maxCostUsd),
    '--allow-tools',
    ...granted,
    ...(options.realServer ? ['--allow-real-servers'] : []),
    ...(options.caseGlob ? ['--case', options.caseGlob] : []),
    ...(options.json ? ['--json', options.json] : []),
  ];
};
