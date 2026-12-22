---
name: widget
description: 'Write an embeddable ECMact widget with defineWidget: typed attributes, styles in the shadow root and the snippet that embeds it.'
argument-hint: '[tag-name] [description]'
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit Bash(npm run check) Bash(npm run typecheck) Bash(npm test) mcp__plugin_ecmact_ecmact__get_api mcp__plugin_ecmact_ecmact__search_docs mcp__plugin_ecmact_ecmact__list_examples
---

# Write an ECMact widget

The arguments are: `$ARGUMENTS`. The first word is the tag name of the widget; the rest is what it should do.

1. The tag name must be lowercase and contain a hyphen (`price-tag`), because a custom element name needs one. If the
   name has none (`pricetag`), do not write anything: refuse the name, say why and propose a name with a hyphen
   (`price-tag`), then continue when the user agrees. If the name is missing, ask for it.
2. Check that the project uses ECMact (`ecmact` in `dependencies` or `devDependencies` of `package.json`); if it does not, say so and
   stop. Look for an existing widget (`defineWidget` in `src/`) and copy its layout. In a project made with the
   widget template the file is `src/widget.ts`, which is the `entry` of `vite.widget.config.ts`; for one more widget
   write `src/<tag-name>.ts` and import it from that `entry`, not only from `src/main.ts`, or the built script will not
   hold it. Without that config, see "Building the script" in [widgets.md](../ecmact/reference/widgets.md).
3. Write the widget with `defineWidget(name, render, { attributes, css })`:
   - `attributes` lists every attribute the widget reads, with a default of the right type (a number, a boolean or a
     string); an attribute that is not listed is ignored. A camelCase key is the kebab-case attribute (`soldOut` is
     `sold-out`);
   - read the attributes as `props.<name>`, without `.value`, inside reactive functions;
   - put the styles in `css` for the shadow root and let the page set the look through CSS custom properties;
   - send results out with `emit(type, detail)`.
     Look up each export you are not sure of with `get_api`; [widgets.md](../ecmact/reference/widgets.md) holds the
     contract.
4. Write a test beside it when `vitest` is in the dependencies: put the element into the document, read its shadow root,
   change an attribute and check the change.
5. Show the snippet that embeds the widget (the script tag with the `fileName` of `vite.widget.config.ts`, the element with its attributes, and how to
   listen to its events), and say which command builds the script (`npm run build:widget` in a project of the widget
   template).
6. Run `npm run check` when `package.json` has that script, otherwise `npm run typecheck` and `npm test` (whichever
   exist). Fix your own file if a check fails. Report the result exactly.
