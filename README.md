# ECMact for Claude Code

A [Claude Code](https://code.claude.com) plugin that teaches Claude the
[ECMact](https://github.com/eternalvision/ecmact) library. The repository is its own marketplace.

```bash
claude plugin marketplace add eternalvision/ecmact-claude
claude plugin install ecmact@ecmact
```

The plugin holds the skill `ecmact`, with a copy of the reference of the library (its guides, the declarations of
every export and the examples), a server with three lookup tools, and four commands:

| Command                                       | What it does                                                                      |
| --------------------------------------------- | --------------------------------------------------------------------------------- |
| `/ecmact:new [name] [app\|widget] [tailwind]` | scaffolds a project with `npm create ecmact@latest ... --yes`                     |
| `/ecmact:component [Name] [description]`      | writes a component and its test in the style of the project, then runs the checks |
| `/ecmact:widget [tag-name] [description]`     | writes a widget with `defineWidget`; the tag name needs a hyphen                  |
| `/ecmact:review [path]`                       | reports the findings of the rules R01 to R06 and changes no file                  |

## The copy of the reference

`plugins/ecmact/reference.source` names where the copy comes from: a release on npm, or a commit of the library until a
release carries the reference. Every file is checked against the manifest of the source.

```bash
npm run sync -- github:eternalvision/ecmact#<full sha>
```

Without an argument `npm run sync` moves to the newest release when that release carries the reference. The workflow
"Sync the reference" runs the same weekly or by hand and opens a pull request, whose CI waits for
"Approve workflows to run" after each push. `npm run check:reference` fails when the
copy differs from its source or is older than the newest release.

## Development

Node 22. `npm ci`, then `npm run lint && npm run format:check && npm run typecheck && npm test`.

## Evals

The cases of the eval suite are in `plugins/ecmact/evals/`. Every run is a paid model call, so nothing runs in CI.

```bash
npm run fixtures
npm run eval -- --max-cost-usd <usd> [--case <glob>] [--runs <n>] [--real-server]
npm run recheck -- <kept sandbox>...
```

The credentials are the ones of your own shell; no script reads them. `npm run eval` exits 1 when a case is below the default threshold 1.0, which is stricter than the bar of the plan (two runs of three). `--keep-temp` keeps a sandbox of about 120 MB per run; `recheck` runs the code a model wrote, with a minimal environment but outside any sandbox. Details: `docs/records/eval-setup-2026-12-22.md`.
