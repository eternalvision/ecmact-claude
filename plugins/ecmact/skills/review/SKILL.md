---
name: review
description: 'Review ECMact code against the six rules R01 to R06 and report each finding with file, line, guide and fix. Changes no file.'
argument-hint: '[path]'
disable-model-invocation: true
disallowed-tools: Write Edit NotebookEdit
allowed-tools: Read Grep Glob Bash(git diff HEAD --name-only --relative --diff-filter=d) Bash(git ls-files --others --exclude-standard) mcp__plugin_ecmact_ecmact__get_api mcp__plugin_ecmact_ecmact__search_docs
---

# Review ECMact code

The arguments are: `$ARGUMENTS`. This command only reads: it changes no file, and a finding is advice, never an edit.

1. Check that the project uses ECMact: `ecmact` in `dependencies` or `devDependencies` of `package.json`. If it is
   not there, say that the project has no `ecmact` dependency and stop; report nothing else.
2. Choose the files. With a path, review the files under it. Without one, review the TypeScript and JavaScript files
   that changed (`git diff HEAD --name-only --relative --diff-filter=d`, and the new files from
   `git ls-files --others --exclude-standard`); if the tree is clean, or git fails because there is no repository, say
   so and ask for a path. Skip `node_modules` and build output.
3. Find the installed version in `node_modules/ecmact/package.json`; without it, take the version in `package.json` and
   say that it is the declared one. Rule R05 compares against it, using `get_api` for the version that added an export.
4. Read each file and check it against the rules below. Report only what a rule names. A pattern the rule does not name
   is not a finding, and neither is code that follows the guide: a signal passed as it is, a function that reads
   `.value`, a `mounted` that returns its cleanup, markup the code controls. When a case is unclear, open the guide
   before you decide.

## The rules

| Id  | The mistake                                                                                                                                                                                                   | Guide                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| R01 | A signal read with `.value` where a prop or a child should stay reactive (`tags.p(count.value)`); pass the signal or `() => count.value`                                                                      | [getting-started.md](../ecmact/reference/getting-started.md), [signals.md](../ecmact/reference/signals.md) |
| R02 | A timer, an observer or a listener on `window` started in `mounted` without returning a cleanup                                                                                                               | [lifecycle.md](../ecmact/reference/lifecycle.md)                                                           |
| R03 | A plain element taken out with `element.remove()` while it reads signals; return it from a reactive child or put it in a component                                                                            | [lifecycle.md](../ecmact/reference/lifecycle.md)                                                           |
| R04 | `html` or `srcdoc` given a value that is not markup the code controls; `html` does not sanitize                                                                                                               | [security.md](../ecmact/reference/security.md)                                                             |
| R05 | An export used whose `since` is later than the installed version (see "The installed version")                                                                                                                | [api.md](../ecmact/reference/api.md)                                                                       |
| R06 | A `defineWidget` name without a hyphen, or a one-word `em` name while `prefix` is `''` (`em.Card` with the default prefix is right); or a widget attribute that is not listed in `attributes` (it is ignored) | [components.md](../ecmact/reference/components.md), [widgets.md](../ecmact/reference/widgets.md)           |

## The report

Report the line of the code that breaks the rule: for R05 the line of the use, not the import; for R02 the line that
starts the timer, the observer or the listener.

One block per finding, in the order of the files and lines:

```text
<file>:<line> <rule id> - <the mistake in one sentence>
Guide: <the guide of the rule, e.g. reference/lifecycle.md>
Fix: <the change, in code when it is short>
```

Use the file path relative to the project and the line of the code that breaks the rule. Quote the rule id exactly (`R01`).
End with the count of findings. If nothing breaks a rule, say "No findings" and name the files you read.
