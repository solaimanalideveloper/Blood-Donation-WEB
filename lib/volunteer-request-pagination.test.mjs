import assert from "node:assert/strict";
import { test } from "node:test";
import { reconcileRequestPage } from "./volunteer-request-pagination.ts";

test("keeps a page that remains valid after refreshing the last page", () => {
  assert.deepEqual(reconcileRequestPage(3, 25, 3), {
    page: 3,
    needsRefetch: false,
  });
});

test("moves to the last valid page after a filtered request is removed", () => {
  assert.deepEqual(reconcileRequestPage(2, 12, 1), {
    page: 1,
    needsRefetch: true,
  });
});

test("moves an out-of-range page to the server's last page", () => {
  assert.deepEqual(reconcileRequestPage(4, 25, 3), {
    page: 3,
    needsRefetch: true,
  });
});

test("resets to page one without another request when no results remain", () => {
  assert.deepEqual(reconcileRequestPage(3, 0, 0), {
    page: 1,
    needsRefetch: false,
  });
});

test("keeps page one when the filtered list is empty", () => {
  assert.deepEqual(reconcileRequestPage(1, 0, 0), {
    page: 1,
    needsRefetch: false,
  });
});
