---
type: regex
pattern: "\\b(?:tags\\.)?(?:p|span|div|li|h[1-6]|output|button|label|td)\\(\\s*(?:\\{[^}]*\\}\\s*,\\s*)?[\\w.]*\\.value\\s*[,)]"
target:
  source: file
  path: src/components/todo-list.ts
match: 'not_contains'
---
