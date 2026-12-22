---
name: new
description: 'Scaffold a new ECMact project with the official scaffolder create-ecmact: an app or a widget, with or without Tailwind.'
argument-hint: '[name] [app|widget] [tailwind|no-tailwind]'
disable-model-invocation: true
allowed-tools: Bash(npm create ecmact@latest *) mcp__plugin_ecmact_ecmact__search_docs
---

# Create an ECMact project

The arguments are: `$ARGUMENTS`. This command runs the scaffolder of the library. It does not copy or write project
files itself, and it never lets the scaffolder wait for an answer.

1. Read the arguments in order: the project name, the template (`app` or `widget`), the Tailwind choice (`tailwind` or
   `no-tailwind`). Ask in the conversation for each one that is missing:
   - the name: a folder name, with no spaces;
   - the template: `app` (default) or `widget`;
   - Tailwind, for an app only: yes or no (default no). A widget has no Tailwind choice, so never ask for it and never
     pass a Tailwind flag with `--template widget`: the scaffolder stops with an error.
2. If the folder already exists and is not empty, say so and stop. Do not scaffold over it.
3. Run one command, with `--yes` so that no prompt appears:
   - app, no Tailwind: `npm create ecmact@latest <name> -- --template app --no-tailwind --yes`
   - app, Tailwind: `npm create ecmact@latest <name> -- --template app --tailwind --yes`
   - widget: `npm create ecmact@latest <name> -- --template widget --yes`
4. Report what the scaffolder printed and the next steps it names. Do not run `npm install` or start a server unless the
   user asks.

If the command fails, show its error as it is and stop. Never add `--force`: a folder that is not empty ends the run. The options of the scaffolder are listed in
[tooling.md](../ecmact/reference/tooling.md); use the tool `search_docs` for anything not covered there.
