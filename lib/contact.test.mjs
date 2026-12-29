import assert from "node:assert/strict";
import { test } from "node:test";
import { submitContactMessage, validateContactForm } from "./contact.ts";

const validMessage = {
  name: "Alex Donor",
  email: "alex@example.test",
  subject: "Question",
  message: "I would like to know more.",
};

test("contact form validation reports missing and invalid fields", () => {
  assert.deepEqual(validateContactForm({
    name: " ",
    email: "invalid",
    subject: "",
    message: "  ",
  }), {
    name: "Enter your name.",
    email: "Enter a valid email address.",
    subject: "Enter a subject.",
    message: "Enter a message.",
  });
  assert.deepEqual(validateContactForm(validMessage), {});
});

test("contact submission sends trimmed values through its API request callback", async () => {
  let submittedPayload;
  const result = await submitContactMessage({
    ...validMessage,
    name: " Alex Donor ",
  }, async (payload) => {
    submittedPayload = payload;
    return {
    data: { id: "message-id", status: "new", createdAt: "2026-01-01T00:00:00.000Z" },
    message: "Message received",
    };
  });
  assert.equal(result.data?.status, "new");
  assert.deepEqual(submittedPayload, validMessage);
});

test("contact submission preserves API errors for the form to report", async () => {
  await assert.rejects(submitContactMessage(validMessage, async () => {
    throw new Error("Too many contact submissions");
  }), /Too many contact submissions/);
});
