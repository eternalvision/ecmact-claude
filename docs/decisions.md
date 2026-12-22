# Decisions of the plugin repository

The decisions of the specification and the plan are numbered D1xx and PLx in
[`eternalvision/ecmact`](https://github.com/eternalvision/ecmact/blob/main/docs/decisions.md).

## C1 (2026-12-21) The CI of a sync pull request is approved by hand (US4 AC-07)

A pull request opened with `GITHUB_TOKEN` gets its run in an "approval required" state (github/docs, "GITHUB_TOKEN",
read on 21 December 2026). The owner, or a session on their word, presses "Approve workflows to run" after each push to
`sync/reference` and before the merge;
no secret is needed and a person looks at a copy before users get it. Proven on #9: after the approval the pull request
showed `check (22)`, `check (24)` and `validate`, all green.

Set aside: dispatching `ci.yml` from the sync, tried first; its run passed on the head of #9 and the pull request showed
no check. A token of a GitHub App or a personal token, which starts CI unasked but is a secret to keep.

## C2 (2026-12-21) What the sync takes without a source

The newest release when its package carries `llm/manifest.json`; else the pinned source stays. A commit source moves
only by name. Set aside: following `main` of the library weekly, which would ship unreleased guides unasked.

## C3 (2026-12-21) The probe lived outside any repository

PL16 names a local branch that is never pushed. The probe was a folder outside every repository instead, so nothing of
it can be pushed by mistake. Only its record is here.

## C4 (2026-12-21) A sync raises the patch of the plugin

A version in `plugin.json` keeps an installed user on it until it changes, so a sync that changes the copy also raises
the patch; else P04 would hold in the repository only. The first announced version stays the owner's word (PL24). Set
aside: no `version` in the manifest, which P03 asks for.

## C5 (2026-12-21) A commit source must be a commit of main

GitHub serves the commits of every fork under the path of the library, so both scripts check the sha against `main` in a clone of
the history. The GitHub API was set aside after a first run of the sync: without a token a runner gets 403.

## S1 (2026-12-22) What the answers of the server add to the shape of 7.3

Each answer may carry `notes`, a list of sentences, and an example has the field `guide`. The notes say why the plugin copy answered, that an export is available only from
a later version, that ECMact has no hooks. Everything else is the shape of 7.3 as written. A reader that ignores `notes`
loses the explanation, not the data. The same object is the text of the answer and its structured content.

## S2 (2026-12-22) Which reference answers, and what is not said

The reference of the installed package answers when it passes every check of PL18; otherwise the plugin copy answers
and a note says why. A package with no `llm/` (3.1.2 and earlier) is the normal case and says nothing. `since` always
comes from the plugin copy when it has the export, because that copy is never older than the newest release (M02).
An export the installed reference lacks is answered from the plugin copy with a note.

## S3 (2026-12-22) The sections that `search_docs` ranks

A section is a heading and the text up to the next heading of any level (3.1 of the plan said "the same or a higher
level"), so a hit points at the smallest part that matches and an anchor appears once. The files `api.md`, `types.md`
and `examples.md` are left out of the search, as `get_api` and `list_examples` serve them. A term counts at the start of
a word, so `signal` finds `signals`; the title section of a guide gets a bonus when the guide's name has the term.

## S4 (2026-12-22) The plugin is 0.2.0

A server is new behaviour that installed users should receive, and a version that does not change keeps them on the old
one (C4). Announcing a version stays the owner's word (PL24).

## S5 (2026-12-22) The bundle is not minified

`server.mjs` is 958 kB readable code, so a reviewer of a pull request and the scan of its syntax tree see what runs. A
build on Node 22 and on Node 24 gives the same bytes. The notices list the eight packages inside it (the SDK, zod, ajv
and the packages ajv needs).

## S6 (2026-12-22) What the review of US7 changed

The review found that `package.json` of the project was read without the checks of PL18, and the fixes follow it:

- One reader, `safe-read.ts`, for `package.json` and the reference: real path inside the package, opened without
  blocking, type and size from the descriptor, so a link to `/dev/zero` or a pipe cannot hang the server.
- The reference of the package answers only when its manifest version equals the installed version, so `reference` is
  always the version of the installed one or the plugin's label, and a note says when a reference was not used.
- An answer from the project's package says so in a note; the server's `instructions` call quoted text data, not
  instructions; example addresses must be under `https://ecmact.dev/`; a declaration is cut at 20 000 characters; a
  version over 64 characters is unknown; a manifest lists at most 64 files and 4 MiB together.
- PL21: `list_examples` always carries a note with the path of the `examples.md` that answered. An example also has the
  field `guide` beside the fields of 7.3 (S1 covers `notes` and `guide`).
- The scan of the bundle allows five modules (`fs`, `path`, `url`, `process`, `crypto`) instead of blocking a list, and
  also reports `createRequire`, `require`, `getBuiltinModule`, `WebSocket`, `EventSource` and `fetch` through `globalThis`.

## S7 (2026-12-22) The plugin is 0.3.0; the skill says only what a guide says

US5 rewrites the skill, which installed users should receive, so the plugin goes to 0.3.0 (C4, S4). The announced version
stays the owner's word (PL24). The review of US5 changed three things against the first text, all kept:

- R06 reads "a `defineWidget` name without a hyphen, or a one-word `em` name while `prefix` is `''`; or a widget
  attribute not listed in `attributes`". Q4 wrote "a component or widget name without a hyphen and without the prefix",
  which would flag `em.Card`, correct under the default prefix (`components.md`, "Names"). Q4 stays as approved; US6
  copies this wording.
- The skill sends Claude to `reference/<guide>` at the anchor that `search_docs` returns, not to its web address.
- The checks of `skills.test.ts` read the tool names from `server/src/server.ts`, check each part of S02 and S03 for its
  key words, and catch a file name with an anchor, in backticks or loaded with `@`, `!` or a fenced `!` block.

## S8 (2026-12-22) The plugin is 0.4.0; the four commands

US6 adds `new`, `component`, `widget` and `review`, which installed users should receive, so the plugin goes to 0.4.0
(C4). The announced version stays the owner's word (PL24).

- All four set `disable-model-invocation: true`, an `argument-hint` and a narrow `allowed-tools`: the scaffolder line for
  `new`, the project's check scripts for `component` and `widget`, two exact git commands for `review`. `allowed-tools`
  only pre-approves, so `review` also sets `disallowed-tools: Write Edit NotebookEdit` (the review of US6). The tools of the server are
  named in full, `mcp__plugin_ecmact_ecmact__<tool>`, and the suite checks each one against `server/src/server.ts`.
- No `when_to_use`: a command that Claude never picks by itself needs no trigger text, and the listing stays small.
- `review` holds its own copy of the rule table of the skill `ecmact` (a skill cannot include another file's text), and a
  test fails when the ids or the guides differ.
- `new` passes `--yes` and a Tailwind flag for an app, and no Tailwind flag for a widget (the scaffolder stops with an
  error for that mix, `tooling.md`).
- The review of the fixture hides its answers: files have neutral names and the expected list is
  `fixtures/review-rules.expected.json`, outside the project that the model reads.
- `fixtures/` is outside lint, format and the typecheck: it holds code that breaks the rules on purpose. R05 is judged
  against the version in `package.json` (3.1.2), because the fixture has no `node_modules`.

## S9 (2026-12-22) The eval suite: where it lives and how it is graded

Answers are in `docs/records/eval-setup-2026-12-22.md`. The decisions:

- The cases live in `plugins/ecmact/evals/`, because `claude plugin eval` finds `evals/` only inside a plugin. They ship
  with the installed plugin; the version stays 0.4.0 (no behaviour changes).
- A fixture is built once by `npm run fixtures` (pinned `create-ecmact` 0.5.1, `ecmact` 3.1.2) into `.eval-fixtures/`
  and copied into each workspace by `scaffold.sh`. A missing fixture exits 1, which the tool reports as a failed
  scaffold: an error of the fixture, not a failure of the plugin (AC-03).
- "Check green" cannot be graded (no exit-code grader). `tool_used` proves the run asked for `npm run check`;
  `npm run recheck` re-runs it in the sandboxes of `--keep-temp`. A case whose check cannot be re-run is "not verified".
- E7 uses `regex` for the word `3.2` in the answer, not `llm`: E02 puts deterministic graders first. E3 follows PL27.
- `npm run eval` has no default ceiling and refuses to start without `--max-cost-usd`. The model, the runs and the arms
  are constants in `scripts/eval-args.ts`. The real MCP server is off unless `--real-server`: it runs outside the
  sandbox of shell tools. Recommendation: use it for the baseline, since the shipped plugin has it.
- The review of this story (Opus 5.6) changed: content graders read a named file (`target: files` is a list of paths);
  `Skill` is in `allowed_tools` of E1 to E10 and E1 to E8 have an unscored skill indicator; `ecmact` is installed with
  `--save-exact`; a failed fixture leaves no folder; the judge model is pinned (`claude-haiku-5-5`); `recheck` runs with a
  minimal environment; `--json` is optional; `plugins/ecmact/evals/results` is ignored.
