---
name: ecmact
description: The ECMact UI library. Use in a project that has ecmact in its dependencies, when code imports from 'ecmact', or when the request names ECMact, em., tags. or defineWidget.
---

# ECMact

ECMact is a UI library for plain TypeScript with no compiler: components are custom elements and state lives in signals.
Do not guess its API. Open the file of the reference that covers the task before you write code.

The reference describes the version named in [manifest.json](reference/manifest.json). Before you use an export whose
declaration in [types.md](reference/types.md) has an `@since` tag, compare that version with the `version` in
`node_modules/ecmact/package.json` of the project.

## Map of the reference

| Open                                               | When                                          |
| -------------------------------------------------- | --------------------------------------------- |
| [getting-started.md](reference/getting-started.md) | the first component, or a move from 2.x       |
| [components.md](reference/components.md)           | components, props, slots, events              |
| [signals.md](reference/signals.md)                 | state, computed values, effects               |
| [lifecycle.md](reference/lifecycle.md)             | mounting, cleanup of timers and listeners     |
| [styling.md](reference/styling.md)                 | styles, shadow roots, global CSS              |
| [styled.md](reference/styled.md)                   | styled elements and themes                    |
| [context.md](reference/context.md)                 | passing values down the tree                  |
| [state.md](reference/state.md)                     | the store                                     |
| [forms.md](reference/forms.md)                     | form fields and validation                    |
| [http.md](reference/http.md)                       | requests and their cancellation               |
| [data.md](reference/data.md)                       | loading data for the interface                |
| [routing.md](reference/routing.md)                 | routes and links                              |
| [widgets.md](reference/widgets.md)                 | embeddable widgets with `defineWidget`        |
| [security.md](reference/security.md)               | `html`, `srcdoc`, Trusted Types               |
| [typescript.md](reference/typescript.md)           | typing components and props                   |
| [tooling.md](reference/tooling.md)                 | the project, its scripts and tests            |
| [limitations.md](reference/limitations.md)         | what the library does not do                  |
| [comparison.md](reference/comparison.md)           | the difference from React and other libraries |
| [api.md](reference/api.md)                         | every export with a summary and its guide     |
| [types.md](reference/types.md)                     | the declaration and JSDoc of every export     |
| [examples.md](reference/examples.md)               | working examples                              |

[llms.txt](reference/llms.txt) is the same index with the summary of each guide.
