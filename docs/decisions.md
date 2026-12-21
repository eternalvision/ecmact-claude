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
