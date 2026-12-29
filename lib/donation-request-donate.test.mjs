import assert from "node:assert/strict";
import { test } from "node:test";
import { canAcceptDonation } from "./donation-request-donate.ts";

test("only active non-requester donors can accept pending requests", () => {
  assert.equal(canAcceptDonation("pending", "donor", "active", false), true);
  assert.equal(canAcceptDonation("pending", "donor", "active", true), false);
  assert.equal(canAcceptDonation("pending", "donor", "blocked", false), false);
  assert.equal(canAcceptDonation("pending", "recipient", "active", false), false);
});

test("donate action is unavailable for every non-pending request status", () => {
  for (const status of ["inprogress", "done", "canceled"]) {
    assert.equal(canAcceptDonation(status, "donor", "active", false), false);
  }
});
