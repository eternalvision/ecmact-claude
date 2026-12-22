---
type: llm
focus:
  source: file
  path: src/components/item-loader.ts
---

PASS if the component aborts or cancels the in-flight request when it is removed from the page: a cleanup returned from `mounted`, an abort signal, or the cancellation that the http module of ECMact offers.

FAIL if the request keeps running after removal, or if there is no request.
