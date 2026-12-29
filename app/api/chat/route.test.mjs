import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mock, test } from "node:test";

let createInteraction;
let requestNumber = 0;

class MockGeminiApiError extends Error {
  constructor(status, message = "Mock Gemini error") {
    super(message);
    this.status = status;
  }
}

class MockGoogleGenAI {
  constructor() {
    this.interactions = {
      create: (...args) => createInteraction(...args),
    };
  }
}

mock.module("@google/genai", {
  exports: {
    ApiError: MockGeminiApiError,
    GoogleGenAI: MockGoogleGenAI,
  },
});

const { POST } = await import("./route.ts");

function makeRequest(body, { contentType = "application/json", headers = {} } = {}) {
  requestNumber += 1;
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      "x-real-ip": `192.0.2.${requestNumber}`,
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function setConfiguredKey(value = "mock-api-key") {
  process.env.GEMINI_API_KEY = value;
  process.env.GEMINI_MODEL = "gemini-test-model";
  process.env.GEMINI_FALLBACK_MODEL = "gemini-test-fallback";
  process.env.CHATBOT_REQUIRE_AUTH = "false";
}

test("returns the actual generated reply in the frontend response shape", async () => {
  setConfiguredKey();
  createInteraction = async (request, options) => {
    assert.equal(request.model, "gemini-test-model");
    assert.equal(options.timeout_ms, 15_000);
    return { output_text: "Drink water before donating." };
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "How do I prepare?" }] }),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reply: "Drink water before donating." });
});

test("uses the verified supported model when no model is configured", async () => {
  setConfiguredKey();
  delete process.env.GEMINI_MODEL;
  createInteraction = async (request) => {
    assert.equal(request.model, "gemini-3.6-flash");
    return { output_text: "Ask a donation center for screening." };
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Am I eligible?" }] }),
  );

  assert.equal(response.status, 200);
});

test("returns a safe configuration error when the API key is missing", async () => {
  setConfiguredKey("");
  createInteraction = () => {
    throw new Error("Gemini must not be called");
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /not configured/i);
});

test("rejects malformed model configuration before calling Gemini", async () => {
  setConfiguredKey();
  process.env.GEMINI_MODEL = "invalid model name";
  createInteraction = () => {
    throw new Error("Gemini must not be called");
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /model is invalid/i);
});

test("maps invalid Gemini credentials without exposing backend details", async () => {
  setConfiguredKey();
  createInteraction = async () => {
    throw new MockGeminiApiError(401, "private response and mock-api-key");
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 502);
  const payload = await response.json();
  assert.match(payload.error, /API key/i);
  assert.doesNotMatch(JSON.stringify(payload), /mock-api-key|private response/i);
});

test("maps Gemini quota and rate-limit failures to a retryable response", async () => {
  setConfiguredKey();
  createInteraction = async () => {
    throw new MockGeminiApiError(429);
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
  assert.match((await response.json()).error, /rate-limited|quota/i);
});

test("maps an unsupported Gemini model to a safe configuration error", async () => {
  setConfiguredKey();
  createInteraction = async () => {
    throw new MockGeminiApiError(404, "private model metadata");
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 502);
  const payload = await response.json();
  assert.match(payload.error, /could not find this model/i);
  assert.doesNotMatch(JSON.stringify(payload), /private model metadata/i);
});

test("returns a clear retryable error for network failures", async () => {
  setConfiguredKey();
  createInteraction = async () => {
    throw new TypeError("fetch failed");
  };

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /connect to Gemini/i);
});

test("does not return an empty Gemini response as a successful reply", async () => {
  setConfiguredKey();
  createInteraction = async () => ({ output_text: "  " });

  const response = await POST(
    makeRequest({ messages: [{ role: "user", content: "Hello" }] }),
  );

  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /did not return a response/i);
});

test("rejects malformed chatbot request payloads before calling Gemini", async () => {
  setConfiguredKey();
  createInteraction = () => {
    throw new Error("Gemini must not be called");
  };

  const response = await POST(makeRequest({ messages: [{ role: "assistant", content: "Hello" }] }));

  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /valid message/i);
});

test("chat auth forwards a valid Bearer header and does not rely on the session cookie", async () => {
  const originalFetch = globalThis.fetch;
  const originalRequireAuth = process.env.CHATBOT_REQUIRE_AUTH;
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalProxyTarget = process.env.API_PROXY_TARGET;
  const accessTokenFixture = randomBytes(32).toString("base64url");
  const cookieFixture = randomBytes(32).toString("base64url");
  const sessionCookie = `blood-donation.session_token=${cookieFixture}`;
  let forwardedHeaders = null;
  setConfiguredKey();
  process.env.CHATBOT_REQUIRE_AUTH = "true";
  process.env.NEXT_PUBLIC_API_URL = "/api-proxy";
  process.env.API_PROXY_TARGET = "https://api.example.test";
  createInteraction = async () => ({ output_text: "Authenticated reply." });
  let authCheckUrl;
  globalThis.fetch = async (input, init) => {
    authCheckUrl = String(input);
    forwardedHeaders = new Headers(init.headers);
    return Response.json({ data: { id: "user-1" } });
  };

  try {
    const cookieOnlyResponse = await POST(
      makeRequest(
        { messages: [{ role: "user", content: "Hello" }] },
        { headers: { cookie: sessionCookie } },
      ),
    );
    assert.equal(cookieOnlyResponse.status, 401);

    const bearerResponse = await POST(
      makeRequest(
        { messages: [{ role: "user", content: "Hello" }] },
        {
          headers: {
            authorization: `Bearer ${accessTokenFixture}`,
            cookie: sessionCookie,
          },
        },
      ),
    );
    assert.equal(bearerResponse.status, 200);
    assert.equal(authCheckUrl, "https://api.example.test/api/v1/auth/me");
    assert.equal(forwardedHeaders?.get("authorization"), `Bearer ${accessTokenFixture}`);
    assert.equal(forwardedHeaders?.get("cookie"), null);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalRequireAuth === undefined) delete process.env.CHATBOT_REQUIRE_AUTH;
    else process.env.CHATBOT_REQUIRE_AUTH = originalRequireAuth;
    if (originalApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    if (originalProxyTarget === undefined) delete process.env.API_PROXY_TARGET;
    else process.env.API_PROXY_TARGET = originalProxyTarget;
  }
});
