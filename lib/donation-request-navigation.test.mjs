import assert from "node:assert/strict";
import { test } from "node:test";
import { getDonationRequestBackHref } from "./donation-request-navigation.ts";

test("volunteers return to their dashboard request list", () => {
  assert.equal(
    getDonationRequestBackHref("volunteer"),
    "/dashboard/all-blood-donation-request",
  );
});

test("admin and donor return destinations remain unchanged", () => {
  assert.equal(getDonationRequestBackHref("admin"), "/donation-requests");
  assert.equal(getDonationRequestBackHref("donor"), "/donation-requests");
});

test("missing and invalid roles fall back without breaking navigation", () => {
  assert.equal(getDonationRequestBackHref(null), "/donation-requests");
  assert.equal(getDonationRequestBackHref(undefined), "/donation-requests");
  assert.equal(getDonationRequestBackHref("unknown"), "/donation-requests");
});
