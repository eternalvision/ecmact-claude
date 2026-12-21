# Handoff: US4 merged, AC-07 open (2026-12-21)

State: F4 of `eternalvision/ecmact#283`. US4 (#1) is merged (#6, #7), except AC-07 under "Open"; `/ecmact:review` of AC-01 comes with US6: the marketplace, the plugin `ecmact` 0.1.0 with a small
skill, the copy of the reference pinned at `eternalvision/ecmact@5d4ea27` (3.1.2), the sync and check scripts, CI.
Records: `docs/records/`. Decisions: `docs/decisions.md`.

Next: US7 (#2, the MCP server), then US5 (#3), US6 (#4), US9 (#5). The plan is in `ecmact`,
`docs/plans/2026-12-20-claude-plugin-plan.md`.

For US7:

- The project folder: `CLAUDE_PROJECT_DIR`, else the first root (`docs/records/probe-2026-12-21.md`).
- `server/src/semver.ts` and `server/src/pin/manifest.ts` (names, ceiling, hashes) exist; reuse them.
- `vite.config.ts` holds the tests only; the build of the bundle is added there.

The sync ran on a runner: without a source it succeeds; with another commit it pushed `sync/reference`, the
dispatched CI passed, and `gh pr create` was refused by the setting below. The test branch is deleted.

Open, the owner's:

- Settings → Actions → General: "Allow GitHub Actions to create and approve pull requests" is off, so the sync cannot
  open its pull request. #1 stays open until then: US4 AC-07 asks for one such pull request with its CI run.
- With it on, that run records whether the checks of the dispatched run show on the pull request (not verified).
- A ruleset on `main` that requires `check (22)`, `check (24)` and `validate`.

Models: stories on Sonnet 5.5, reviews on Opus 5.5.
