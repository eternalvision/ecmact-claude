# Handoff: US4, two checks open (2026-12-21)

State: F4 of `eternalvision/ecmact#283`. US4 (#1) is built, except the two checks under "Open": the marketplace, the plugin `ecmact` 0.1.0 with a small
skill, the copy of the reference pinned at `eternalvision/ecmact@5d4ea27` (3.1.2), the sync and check scripts, CI.
Records: `docs/records/`. Decisions: `docs/decisions.md`.

Next: US7 (#2, the MCP server), then US5 (#3), US6 (#4), US9 (#5). The plan is in `ecmact`,
`docs/plans/2026-12-20-claude-plugin-plan.md`.

For US7:

- The project folder: `CLAUDE_PROJECT_DIR`, else the first root (`docs/records/probe-2026-12-21.md`).
- `server/src/semver.ts` and `server/src/pin/manifest.ts` (names, ceiling, hashes) exist; reuse them.
- `vite.config.ts` holds the tests only; the build of the bundle is added there.

Open, the owner's:

- Settings → Actions → General: "Allow GitHub Actions to create and approve pull requests" is off, so the sync cannot
  open its pull request; US4 AC-07 is not proven by a real run until it is on.
- With it on, one real run records whether the checks of the dispatched run show on the pull request and satisfy a
  ruleset (not verified).
- A ruleset on `main` that requires `check (22)`, `check (24)` and `validate`.
- `plugin.json` has a version: an installed user gets a later merge only after it changes. The sync raises it.

Models: stories on Sonnet 5.5, reviews on Opus 5.5.
