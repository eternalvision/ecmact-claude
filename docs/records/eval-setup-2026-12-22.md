# The eval suite: open points and what is built (US9, task 1)

22 December 2026. Claude Code 2.1.355 on the machine, Node 22. Written by Claude Sonnet 5.5. No model call was made:
`claude plugin eval --help` and `claude plugin eval init --bare` (writes two files, local) are the only commands run.
Source: https://code.claude.com/docs/en/plugin-evals.md (needs Claude Code 2.1.269 or later) and the help text.

## The open points of the plan (section 4.1), answered

| Point                                                               | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Is `evals/` at the repository root found by `claude plugin eval .`? | No. `evals/` lives inside the plugin, next to `.claude-plugin/plugin.json`. The marketplace root is not a plugin. Cases are in `plugins/ecmact/evals/`; the target is `plugins/ecmact` (the docs show `claude plugin eval ./plugins/formatter` for a plugin in a marketplace). `.claude-plugin/plugin.json` can move the folder (`experimental.evals`, `--eval-dir`). Consequence: the cases ship in the installed plugin. Not verified: what `.` does at a repository root. |
| How does a case get its fixture?                                    | Only through `case.yaml` (`schema_version: "1.1"`, `name`, `context.scaffold_script`): a Bash script in the case folder that runs in the empty workspace before Claude, only with `--scaffold`, minimal environment, `HOME` a temporary home, 120 s limit; a non-zero exit scores the run 0 with a `scaffold failed` error (so AC-03 holds by the tool itself). `prompt.md` has no fixture key. Each run starts in an empty directory.                                       |
| Fixtures with `node_modules`                                        | Not documented. Design: `npm run fixtures` builds them once into `.eval-fixtures/` (not committed) with pinned `create-ecmact` 0.5.1 and `ecmact` 3.1.2 (`--save-exact`); each case's `scaffold.sh` only copies a folder. Not verified: that the sandbox lets a copy of `node_modules` run; the measuring run shows it.                                                                                                                                                      |
| A grader that reads an exit code                                    | None: "there are no custom-code graders". Types: `regex`, `tool_used`, `tool_order`, `file_exists`, `llm`, `baseline`. So E02: a `tool_used` grader proves `npm run check` was run; whether it passed is read by `npm run recheck -- <dir>...`, which re-runs `check` in sandboxes kept by `--keep-temp`.                                                                                                                                                                    |
| Kept workspaces                                                     | `--keep-temp` "keeps every run's sandbox directory and prints its path". Not documented: the format of the output, or that a project can run its scripts there. Until the first run shows both, "check green" is marked not verified in the record.                                                                                                                                                                                                                          |
| Does `/ecmact:review` as a prompt invoke the skill?                 | Not documented. The page advises prompts "phrased the way a user would type it". Skills of the plugin set `disable-model-invocation: true`, so Claude cannot start them with the `Skill` tool either. E9 and E10 keep the slash prompt of the specification; if the measuring run shows no expansion, the story reports it instead of changing the prompt silently.                                                                                                          |
| E9 and E10 in the suite?                                            | Yes, both, as in section 7.5.                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## Other facts that shape the run

- `--model` is "the model for the agent under test"; the docs show `claude-sonnet-5` and do not list ids. Whether
  `claude-sonnet-5-5` is accepted is not verified (a wrong id fails at the first run, which costs nothing).
- The plugin's real MCP server is not started unless `--allow-real-servers`: with the default `--mocks record` the
  `get_api`, `search_docs` and `list_examples` tools do not exist in the run. The skill and the reference copy do. The
  server runs "as you, outside the OS sandbox that confines shell tools". `npm run eval -- --real-server` opts in.
- Auth: "the same authentication and model provider your normal Claude Code sessions use", counted against the plan's
  usage limits or the API bill. For CI the docs name `ANTHROPIC_API_KEY`. `claude login` is not mentioned on the page.
- Cost: reported as a "list-price estimate"; no price per run is documented (the page's example shows 0.41 USD for one
  case with six runs, another model). `llm` graders add three short judge calls per run (default judge: haiku);
  deterministic graders are free. `--max-cost-usd` is checked before each run launches; runs in flight may exceed it;
  exit 2 means a partial result (AC-04 of the plan).
- Exit codes: 0 passed; 1 below `--threshold` or a load error; 2 partial; 130 and 143 interrupted.
- Result: `aggregate-result.json` / `--json`: `partial`, `partialReason`, `aggregates` (`overallScore`, `casesPassed`,
  `casesTotal`, `meanDelta`), `costUsd`, per case `arms.with[]` and `arms.without[]` with `error`, `aborted`.
- `allowed_tools` of a case lists tools; gated tools (Bash, Write, Edit, `mcp__*`) also need the operator's
  `--allow-tools`, which `scripts/eval.ts` passes (`Write`, `Edit`, `Bash(npm run check:*)`, `build`, `typecheck`, `test`).
- A case folder may hold `prompt.md`, `case.yaml` or both (documented). Runs are `claude -p` children, and the headless
  docs say a prompt that starts with `/skill-name` invokes a user-invoked skill, so E9 and E10 keep the slash prompt.
- `target: files` of a grader is the list of paths Claude created, not their contents (a review finding, checked in the
  docs). Content graders therefore name the file (`target: {source: file, path}`) and each prompt names its file.
- `--json` makes a run quiet; `aggregate-result.json` is the same document and is always written, so `npm run eval`
  passes `--json` only on request. `--keep-temp` prints the sandbox paths; their format is not verified.
- The docs' own way to grade a command: the prompt asks Claude to write the outcome to a file that a grader reads.
  It is Claude's word, so it is not used; `npm run recheck` re-runs `check` itself, with a minimal environment.
- A with-without difference counts E9 and E10 in full, yet the arm without the plugin has no `/ecmact:*` commands and
  cannot print rule ids. The record of the baseline gives the difference with and without E9 and E10.
- `npm run eval` exits 1 whenever a case is below the default threshold 1.0, so it can exit 1 when the bar of Q5 (a)
  (two runs of three) is met; the record reads the bar from the result file.
- Kept sandboxes hold `node_modules`: about 120 MB each, so a full run with `--keep-temp` keeps about 6 GB.

## What is built

- `plugins/ecmact/evals/e1-counter` to `e10-review-command`: `prompt.md`, `case.yaml`, `scaffold.sh`, `graders/*.md`.
  Graders are `regex` (on the named file), `file_exists`, `tool_used` first; `llm` only for the cancellation in E4 and the five mistakes of E8. E1 asks for `Tally`, not a counter, because the template already has `counter.ts`. E1 to E8 also carry an unscored `tool_used: Skill` indicator (`arm: with-only`).
  E3 by `bind` (PL27: pattern `\bbind\s*:`). E7 is `regex` for no `show(` in `src/components/panel.ts` and `3.2` as a whole number in the last message.
  E10 has one `regex` per true finding (`file:line RULE`) and one per clean file (`not_contains`), made from
  `fixtures/review-rules.expected.json` and checked against it by a test.
- `fixtures/react-habits/` and `react-habits.expected.json` for E8: five planted mistakes (R01, R02, R04, R05, R06) in
  `src/cart.ts`; the answers stay outside the project.
- `scripts/fixtures.ts` (`npm run fixtures`), `scripts/eval-args.ts` and `scripts/eval.ts` (`npm run eval -- --max-cost-usd <n>`;
  it refuses to run without a ceiling and without fixtures), `scripts/recheck.ts` (`npm run recheck -- <dir>...`).
- Tests: `tests/plugin/eval.test.ts`, `tests/plugin/fixtures.test.ts` (a failed install is an error of the fixture).

## What a run needs from the owner

See the report of the story and `docs/handoff.md`: credentials in the owner's shell, the pinned model
`claude-sonnet-5-5` and judge `claude-haiku-5-5`, three runs, ten cases, two arms, a ceiling to set after one measured case.
