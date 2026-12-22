# Handoff: US6 code done, AC-01 to AC-05 not verified (2026-12-22)

State: F4 of `eternalvision/ecmact#283`. US4 (#1), US7 (#2, the MCP server) and US5 (#3, the skill `ecmact`, S7) are done; US6 (#4, the commands `new`, `component`, `widget`, `review`, S8) is built and only its AC-06 is verified. The plugin `ecmact` is 0.4.0:
a skill with the copy of the reference (pinned at `eternalvision/ecmact@5d4ea27`, 3.1.2) and a stdio server `ecmact`
with `search_docs`, `get_api` and `list_examples` (`plugins/ecmact/mcp/server.mjs`, committed; `npm run build` makes it,
`npm run check:bundle` and `npm test` compare a fresh build with it). Records: `docs/records/` (the SDK, the server's
numbers and criteria). Decisions: `docs/decisions.md` (S1 to S8). Fixtures: `fixtures/` (`review-rules`, `widget-empty`, `no-ecmact`).

US9 (#5): the cases, graders, fixtures script and `eval` script are built (S9, `docs/records/eval-setup-2026-12-22.md`); no model call has run. Next: the measuring run on the owner's yes, then the full run and `docs/records/eval-<date>.md`. Was: US9 (#5; E7 grades US5 AC-03, E9 and E10 use the fixtures). The plan is in `ecmact`,
`docs/plans/2026-12-20-claude-plugin-plan.md`.

Rules a change must keep:

- The server reads two things in a project: `node_modules/ecmact/package.json` and the files of `llm/` that the manifest
  lists, only through `server/src/safe-read.ts` (real path inside the package, plain file, size from the open descriptor).
- The installed reference answers only when its manifest version equals the installed version.
- `scripts/scan-network.ts` allows five node modules and no `require`, `createRequire`, `fetch`, `WebSocket`; a change
  of the dependencies must keep `npm test` green without widening it.
- A change of `server/src`, `vite.config.ts`, `scripts/notices.ts` or of the dependencies needs `npm run build` and the
  committed `plugins/ecmact/mcp/`.

Open, the owner's:

- A ruleset on `main` that requires `check (22)`, `check (24)` and `validate`.
- Each push to `sync/reference`: "Approve workflows to run", then the merge (C1).
- Not verified: the manual checks of US6 (AC-01 to AC-05 in `docs/records/commands-2026-12-22.md`), which need a model call; a real Claude Code session that starts the server from the installed plugin; the start time on the CI
  runner (the record has the one of the session machine).

Models: stories on Sonnet 5.5, reviews on Opus 5.5 (the review of US7 ran on `claude-opus-5-6`).
