---
name: component
description: "Write one ECMact component in the style of the current project, with a test beside it, then run the project's checks."
argument-hint: '[Name] [description]'
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit Bash(npm run check) Bash(npm run typecheck) Bash(npm test) mcp__plugin_ecmact_ecmact__get_api mcp__plugin_ecmact_ecmact__search_docs mcp__plugin_ecmact_ecmact__list_examples
---

# Write an ECMact component

The arguments are: `$ARGUMENTS`. The first word is the component name in PascalCase (`PriceTag`); the rest is what it
should do. If the name is missing, ask for it and for the description.

1. Check that the project uses ECMact: `ecmact` in `dependencies` or `devDependencies` of `package.json`. If it does not, say so and
   stop. A component name of one word gets a prefix (`em.Card` is `<em-card>`), so prefer a name of two words.
2. Find the style of the project. Open `src/components/` and one existing component and its test, if there are any: copy
   their layout, the way they import, the way they write CSS and JSDoc. When the project has the layout of the
   scaffolder, write `src/components/<name-in-kebab-case>.ts` with a named arrow export, no default export, with a
   JSDoc block. Do not invent another layout in a project that has one.
3. Look up every export you are not sure of with `get_api` (it also tells whether the installed version has it) and
   follow the skill `ecmact` ([SKILL.md](../ecmact/SKILL.md)) for how components are written: `em.Name(props, ...children)`, state in signals, a
   reactive child as a function, cleanup returned from `mounted`. A pattern like the one you need is in `list_examples`.
4. Write the test beside the component (`<name>.test.ts`) when `vitest` is in the dependencies. Use the style of the
   existing tests; a component renders into a shadow root, so read it through `element.shadowRoot` (with `shadow: false` read the
   element itself). Without Vitest write
   no test and say so.
5. Run the checks of the project: `npm run check` when `package.json` has that script, otherwise `npm run typecheck`
   and `npm test` (whichever exist). If a check fails, fix your file and run it again; do not change other files to make
   it pass. Report the result exactly, and if a check could not run, say that.

Say in the answer which file and which test you wrote and what the checks printed.
