# Handoff: US9 built, no model call has run (2026-12-22)

State: F4 of `eternalvision/ecmact#283`. US4 (#1), US7 (#2), US5 (#3) and US6 (#4) are done; the plugin `ecmact` is 0.4.0
(skill, four commands, stdio server `ecmact`). US9 (#5, the eval suite) is built and reviewed, and waits for the
owner's yes to spend money. Records: `docs/records/` (`eval-setup-2026-12-22.md` has the answers about
`claude plugin eval`). Decisions: `docs/decisions.md` (S1 to S9). Fixtures: `fixtures/` (`review-rules`,
`widget-empty`, `no-ecmact`, `react-habits`).

Next, on the owner's word:

1. His credentials in his own shell; `npm run fixtures`.
2. The measuring run: `npm run eval -- --case e1-counter --runs 1 --max-cost-usd <small>`; its cost into section 4.3 of the plan.
3. The ceiling (QP3: measured cost of a run times 60, plus a half), the full run, `docs/records/eval-<date>.md` with
   the result of every case in both arms against the bar of Q5 (a), also without E9 and E10. Then close #5 and #283.

Rules a change must keep:

- The server reads two things in a project: `node_modules/ecmact/package.json` and the files of `llm/` that the manifest
  lists, only through `server/src/safe-read.ts`. The installed reference answers only when its manifest version equals
  the installed version.
- `scripts/scan-network.ts` allows five node modules and no `require`, `fetch`, `WebSocket`.
- A change of `server/src`, `vite.config.ts`, `scripts/notices.ts` or the dependencies needs `npm run build` and the
  committed `plugins/ecmact/mcp/`.
- A session never runs `npm run eval`: every run is paid.

Open, the owner's: a ruleset on `main` (`check (22)`, `check (24)`, `validate`); "Approve workflows to run" for each
push to `sync/reference`; use of `--real-server` in the baseline.

Not verified: AC-01 to AC-03 of US9 and US5 AC-03, US6 AC-01, AC-02 (they need the run); US6 AC-03 to AC-05 (manual);
that the sandbox of an eval run runs a copied `node_modules`; that `claude-sonnet-5-5` is accepted by `--model`; the
paths that `--keep-temp` prints.

Models: stories on Sonnet 5.5, reviews on Opus 5.5 (US7 and US9 ran on `claude-opus-5-6`).
