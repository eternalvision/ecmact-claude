# ECMact for Claude Code

The Claude Code plugin of [ECMact](https://github.com/eternalvision/ecmact) and its marketplace.
Handoff and state: `docs/handoff.md` · decisions: `docs/decisions.md` · records: `docs/records/`

The specification and the plan live in the library:
[spec](https://github.com/eternalvision/ecmact/blob/main/docs/plans/2026-12-20-claude-plugin-spec.md),
[plan](https://github.com/eternalvision/ecmact/blob/main/docs/plans/2026-12-20-claude-plugin-plan.md).

Tracker: GitHub Issues of this repository, sub-issues of `eternalvision/ecmact#283`.
Branches: `feature/<issue number>-<slug>` from `main`, one story per branch, one pull request with a title only.

## Autonomy (owner decision 2026-12-20, D181 of `ecmact`)

- A session pushes, and merges the pull request of a story of the epic `eternalvision/ecmact#283` into `main` once CI is
  green and the review the story requires is done with its "Agree" findings fixed.
- Commits are one-line lowercase Conventional Commits with no attribution.
- A merge into `main` is what users install. No tag and no publishing without the owner's word.
- Secrets and repository settings are the owner's.

## Gate before a commit

```bash
npm run lint && npm run format:check && npm run typecheck && npm test
```

Node 22, as CI. `npm test` needs no network and makes no model call; it also builds the server again and compares it with the committed bundle. CI also runs `npm run check:reference`, which
needs the network, and `claude plugin validate --strict`.

## Conventions

- Imports only through the aliases `#server/`, `#server-tests/` and `#scripts/`, never relative.
- Every function, interface and interface member in `server/src` and `scripts` has a JSDoc block.
- Every `server/src/**/x.ts` has `server/tests/**/x.test.ts`; coverage is 100%.
- Named arrow function exports, no default exports except in config files.
- The server makes no network request. Only the scripts of the reference use the network.
- `plugins/ecmact/skills/ecmact/reference/` is written by `npm run sync` alone, never by hand.
- The eval never runs in CI on a push: every run is a paid model call.
- A session never runs `npm run eval`: it is a paid model call, started by the owner or with the owner's yes.
