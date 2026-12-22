---
name: ecmact
description: How to write code with ECMact, a zero-dependency web-components UI library for plain TypeScript with signals and no compiler.
when_to_use: Use in a project that has ecmact in its dependencies, when code imports from 'ecmact', or when the request names ECMact, em., tags., signal, each or defineWidget; also for embeddable widgets, custom elements with a shadow root and signal-based state in a project without a framework.
---

# ECMact

ECMact is a UI library for plain TypeScript with no compiler: components are custom elements and state lives in signals.
Do not guess its API. Look it up (see "Look it up"), then write the code. Everything below is a summary of the guides of
the reference; each part names the guide that backs it.

## The installed version

The reference describes the version named in [manifest.json](reference/manifest.json). A project may run an older one, and the reference can hold exports of a later version, each marked `@since`: check
even when the two versions are equal.
Before you use an export whose declaration in [types.md](reference/types.md) has an `@since` tag later than 3.0, or
whose summary in [api.md](reference/api.md) says it is available from a later version:

1. read the `version` in `node_modules/ecmact/package.json` of the project, or call `get_api` (it reports the installed
   version and the version that added the export);
2. use the export only if the installed version has it;
3. otherwise write it the way the earlier versions allow, and say in the answer that the export comes with that later
   version and why you did not use it.

Within 3.x nothing documented is removed and nothing changes its behaviour ([getting-started.md](reference/getting-started.md),
"Stability"), so code written for 3.0 is safe on every later 3.x.

## How ECMact thinks

- **Plain elements and components.** `tags.button(...)` returns a real DOM element with no wrapper. `em.UserCard(props,
...children)` registers a custom element on first use and renders its children into an open shadow root
  ([components.md](reference/components.md)).
- **Names.** A name of several words becomes a hyphenated tag (`em.UserCard` is `<user-card>`); a name of one word gets
  the prefix (`em.Card` is `<em-card>`) ([components.md](reference/components.md)).
- **Props are applied once.** A plain object as the first argument is the props, every later argument is a child.
  A reactive prop or child is a signal or a function that reads signals; writing to the signal updates only that
  attribute, style or text ([components.md](reference/components.md), [signals.md](reference/signals.md)).
- **State is signals.** `signal`, `computed`, `effect`, `batch` and `untracked`. Replace objects and arrays, do not
  mutate them: `list.value = [...list.value, item]` ([signals.md](reference/signals.md)).
- **Lists.** `each(items, render, { by })` keeps a keyed list in step with the data; pass `by` for objects
  ([components.md](reference/components.md)).
- **Styles live with the component.** The `css` prop is the stylesheet of its shadow root. With `shadow: false` the
  component renders into the light DOM and global CSS, such as Tailwind, styles it; that is not a mistake
  ([styling.md](reference/styling.md)).
- **Lifecycle.** `mounted` and `unmounted` are props of a component. An `effect` or a resource created in `mounted`
  stops by itself; only timers, observers and listeners on `window` need the cleanup that `mounted` returns
  ([lifecycle.md](reference/lifecycle.md)).
- **The other modules.** Values down the tree: [context.md](reference/context.md). Form fields and `bind`:
  [forms.md](reference/forms.md). A store with persistence: `createStore` ([state.md](reference/state.md)). Requests:
  `createHttp` and `http` ([http.md](reference/http.md)). Loading data into markup: `resource`
  ([data.md](reference/data.md)). Routes: `createRouter` ([routing.md](reference/routing.md)).
- **Widgets.** `defineWidget(name, render, { attributes, css })` makes a custom element that any page embeds with one
  script tag. `props` are the attributes in the type of their defaults, and results leave through `emit`
  ([widgets.md](reference/widgets.md)).

## No compiler

ECMact needs no compiler: the code as written is the code that runs ([comparison.md](reference/comparison.md)). It has
no virtual DOM and no template language ([getting-started.md](reference/getting-started.md)). Write elements as
function calls and keep state in signals: JSX does not build, and state lives in signals, not in React hooks such as `useState` ([state.md](reference/state.md)).
The guide [comparison.md](reference/comparison.md) compares ECMact with VanJS, Lit and Solid; open it when choosing a
library or porting from one of them.

## Rules of the review

The six rules that the guides back. The command `/ecmact:review` checks the same list. Treat each as advice about the
code in front of you, not as a reason to rewrite code the user did not ask you to touch.

| Id  | The mistake                                                                                                                                                                                                   | Guide                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| R01 | A signal read with `.value` where a prop or a child should stay reactive (`tags.p(count.value)`); pass the signal or `() => count.value`                                                                      | [getting-started.md](reference/getting-started.md), [signals.md](reference/signals.md) |
| R02 | A timer, an observer or a listener on `window` started in `mounted` without returning a cleanup                                                                                                               | [lifecycle.md](reference/lifecycle.md)                                                 |
| R03 | A plain element taken out with `element.remove()` while it reads signals; return it from a reactive child or put it in a component                                                                            | [lifecycle.md](reference/lifecycle.md)                                                 |
| R04 | `html` or `srcdoc` given a value that is not markup the code controls; `html` does not sanitize                                                                                                               | [security.md](reference/security.md)                                                   |
| R05 | An export used whose `since` is later than the installed version (see "The installed version")                                                                                                                | [api.md](reference/api.md)                                                             |
| R06 | A `defineWidget` name without a hyphen, or a one-word `em` name while `prefix` is `''` (`em.Card` with the default prefix is right); or a widget attribute that is not listed in `attributes` (it is ignored) | [components.md](reference/components.md), [widgets.md](reference/widgets.md)           |

## Look it up

The plugin runs a server with three tools. Use them before you write code that touches an export you do not know, and
instead of reading whole guides:

- `get_api` takes the name of an export and returns its declaration with the JSDoc, its summary, the version that added
  it and its guide. An unknown name returns the nearest names; an answer such as "state lives in signals" is a pointer,
  not an error.
- `search_docs` takes a question and returns the best sections of the guides with the guide file and the anchor. Open
  `reference/<guide>` at that anchor with the Read tool, not the web address.
- `list_examples` lists the working examples of one group (`state`, `interface`, `requests`, `lifecycle`) or of all.

When the tools are not available, open the file of the map below with the Read tool.

## Map of the reference

Open the file that covers the task. Do not load the reference as a whole.

| Open                                               | When                                      |
| -------------------------------------------------- | ----------------------------------------- |
| [getting-started.md](reference/getting-started.md) | the first component, or a move from 2.x   |
| [components.md](reference/components.md)           | components, props, events, lists          |
| [signals.md](reference/signals.md)                 | state, computed values, effects           |
| [lifecycle.md](reference/lifecycle.md)             | mounting, cleanup of timers and listeners |
| [styling.md](reference/styling.md)                 | styles, shadow roots, global CSS          |
| [styled.md](reference/styled.md)                   | styled elements and themes                |
| [context.md](reference/context.md)                 | passing values down the tree              |
| [state.md](reference/state.md)                     | the store                                 |
| [forms.md](reference/forms.md)                     | form fields and validation                |
| [http.md](reference/http.md)                       | requests and their cancellation           |
| [data.md](reference/data.md)                       | loading data for the interface            |
| [routing.md](reference/routing.md)                 | routes and links                          |
| [widgets.md](reference/widgets.md)                 | embeddable widgets with `defineWidget`    |
| [security.md](reference/security.md)               | `html`, `srcdoc`, Trusted Types           |
| [typescript.md](reference/typescript.md)           | typing components and props               |
| [tooling.md](reference/tooling.md)                 | the project, its scripts and tests        |
| [limitations.md](reference/limitations.md)         | what the library does not do              |
| [comparison.md](reference/comparison.md)           | the difference from VanJS, Lit and Solid  |
| [api.md](reference/api.md)                         | every export with a summary and its guide |
| [types.md](reference/types.md)                     | the declaration and JSDoc of every export |
| [examples.md](reference/examples.md)               | working examples                          |

[llms.txt](reference/llms.txt) is the same index with the summary of each guide.
