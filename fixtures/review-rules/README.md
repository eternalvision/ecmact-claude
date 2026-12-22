# review-rules

One true case and one false case for each rule R01 to R06 of the review. `expected.json` lists the findings that
`/ecmact:review` must report (rule, file, line) and the files that must have none. The project declares `ecmact` 3.1.2
and has no `node_modules`, so R05 judges `show` (available from 3.2) against the version in `package.json`.
