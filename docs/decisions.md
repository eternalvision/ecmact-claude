# Decisions of the plugin repository

The decisions of the specification and the plan are numbered D1xx and PLx in
[`eternalvision/ecmact`](https://github.com/eternalvision/ecmact/blob/main/docs/decisions.md).

## C1 (2026-12-21) The sync starts CI itself (US4 AC-07)

GitHub documents that a pull request opened with `GITHUB_TOKEN` gets its runs in an "approval required" state, and that
`workflow_dispatch` always starts a run. The sync workflow pushes `sync/reference` and dispatches `ci.yml` on it, so no
secret is needed. Set aside: a token of a GitHub App or a personal token, which only the owner can set.

## C2 (2026-12-21) What the sync takes without a source

The newest release when its package carries `llm/manifest.json`; else the pinned source stays. A commit source moves
only by name. Set aside: following `main` of the library weekly, which would ship unreleased guides unasked.

## C3 (2026-12-21) The probe lived outside any repository

PL16 names a local branch that is never pushed. The probe was a folder outside every repository instead, so nothing of
it can be pushed by mistake. Only its record is here.
