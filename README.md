# ECMact for Claude Code

A [Claude Code](https://code.claude.com) plugin that teaches Claude the
[ECMact](https://github.com/eternalvision/ecmact) library. The repository is its own marketplace.

```bash
claude plugin marketplace add eternalvision/ecmact-claude
claude plugin install ecmact@ecmact
```

The plugin holds one skill, `ecmact`, with a copy of the reference of the library: its guides, the declarations of
every export and the examples. The lookup server and the commands are not built yet.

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
