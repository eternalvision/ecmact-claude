# Handoff: US4 done (2026-12-21)

State: F4 of `eternalvision/ecmact#283`. US4 (#1) is done (AC-07 is enforced only once the ruleset below exists); `/ecmact:review` of AC-01 comes with US6: the marketplace, the plugin `ecmact` 0.1.0 with a small
skill, the copy of the reference pinned at `eternalvision/ecmact@5d4ea27` (3.1.2), the sync and check scripts, CI.
Records: `docs/records/`. Decisions: `docs/decisions.md`.

Next: US7 (#2, the MCP server), then US5 (#3), US6 (#4), US9 (#5). The plan is in `ecmact`,
`docs/plans/2026-12-20-claude-plugin-plan.md`.

For US7:

- The project folder: `CLAUDE_PROJECT_DIR`, else the first root (`docs/records/probe-2026-12-21.md`).
- `server/src/semver.ts` and `server/src/pin/manifest.ts` (names, ceiling, hashes) exist; reuse them.
- `vite.config.ts` holds the tests only; the build of the bundle is added there.

The sync ran on a runner and opened #9 (a test, closed unmerged). Its CI runs after "Approve workflows to run" (C1).

Open, the owner's:

- A ruleset on `main` that requires `check (22)`, `check (24)` and `validate`; without it nothing blocks a merge before
  the approval.
- Each push to `sync/reference` (a new pull request, or a new copy in an open one): "Approve workflows to run", then
  the merge. Whether a later push to an open one is held again is not verified.

Models: stories on Sonnet 5.5, reviews on Opus 5.5.
