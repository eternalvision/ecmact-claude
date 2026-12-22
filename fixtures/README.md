# fixtures

Projects for the manual checks and the evals of the plugin. They are outside lint, format and the typecheck: some hold
code that breaks the rules on purpose. The expected results are kept beside the projects, not inside them, so that a
review of a fixture cannot read its own answers.

- `review-rules/`: one true and one false case for each rule R01 to R06, in files with neutral names.
  `review-rules.expected.json` lists the findings that `/ecmact:review src` must report (rule, file, line, the code of
  that line) and the files that must have none. The project declares `ecmact` 3.1.2 and has no `node_modules`, so R05
  judges `show` (available from 3.2) against the version in `package.json`.
- `widget-empty/`: `ecmact` and an empty `src/`. US6 AC-03: `/ecmact:widget pricetag` refuses the name, because a custom
  element name needs a hyphen, and proposes `price-tag`.
- `no-ecmact/`: a project with no `ecmact` dependency. US6 AC-04: `/ecmact:review` says so and stops.
- `react-habits/`: one file, `src/cart.ts`, with five planted mistakes for eval case E8; the answers are in
  `react-habits.expected.json`. The folders `app`, `widget`, `review-rules` and `react-habits` of the evals are built into
  `.eval-fixtures/` by `npm run fixtures`.
