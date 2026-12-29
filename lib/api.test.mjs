import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000";
const source = await readFile(new URL("./api.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
});
const moduleUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const { api } = await import(moduleUrl);

test("refresh uses the session cookie, then /auth/me uses the in-memory Bearer token", async (t) => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const accessTokenFixture = randomBytes(32).toString("base64url");
  api.setAccessToken(null);

  globalThis.fetch = async (input, init) => {
    requests.push({ url: String(input), init });
    if (String(input).endsWith("/auth/refresh")) {
      return Response.json({ data: { accessToken: accessTokenFixture } });
    }
    return Response.json({ data: { id: "user-1" } });
  };
  t.after(() => {
    api.setAccessToken(null);
    globalThis.fetch = originalFetch;
  });

  await api.refreshAccessToken();
  await api.getWithBearer("/auth/me");

  const refreshHeaders = new Headers(requests[0].init.headers);
  const meHeaders = new Headers(requests[1].init.headers);
  assert.equal(requests[0].init.credentials, "include");
  assert.equal(refreshHeaders.get("authorization"), null);
  assert.equal(requests[1].init.credentials, "include");
  assert.equal(meHeaders.get("authorization"), `Bearer ${accessTokenFixture}`);
});

test("authenticated API requests fail closed without an access token", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  api.setAccessToken(null);
  globalThis.fetch = async () => {
    fetchCalled = true;
    return Response.json({ data: {} });
  };

  try {
    await assert.rejects(api.getWithBearer("/auth/me"), { status: 401 });
    assert.equal(fetchCalled, false);
  } finally {
    api.setAccessToken(null);
    globalThis.fetch = originalFetch;
  }
});

test("retries a protected request once with a refreshed Bearer token after 401", async (t) => {
  const originalFetch = globalThis.fetch;
  const previousToken = randomBytes(32).toString("base64url");
  const refreshedToken = randomBytes(32).toString("base64url");
  const requests = [];
  api.completeAuthInitialization();
  api.setAccessToken(previousToken);

  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const authorization = new Headers(init.headers).get("authorization");
    requests.push({ url, authorization });
    if (url.endsWith("/auth/refresh")) {
      return Response.json({ data: { accessToken: refreshedToken } });
    }
    if (authorization === `Bearer ${previousToken}`) {
      return Response.json({ error: { message: "Expired access token" } }, { status: 401 });
    }
    return Response.json({ data: { id: "user-1" } });
  };
  t.after(() => {
    api.setAccessToken(null);
    globalThis.fetch = originalFetch;
  });

  const response = await api.getProtected("/users/me");
  assert.equal(response.data.id, "user-1");
  assert.equal(requests.length, 3);
  assert.equal(requests[0].authorization, `Bearer ${previousToken}`);
  assert.equal(requests[1].url.endsWith("/auth/refresh"), true);
  assert.equal(requests[1].authorization, null);
  assert.equal(requests[2].authorization, `Bearer ${refreshedToken}`);
});

test("does not retry again when refresh fails after a protected 401", async (t) => {
  const originalFetch = globalThis.fetch;
  const accessTokenFixture = randomBytes(32).toString("base64url");
  let protectedRequests = 0;
  let refreshRequests = 0;
  let authFailureHandled = false;
  api.completeAuthInitialization();
  api.setAccessToken(accessTokenFixture);
  api.setAuthFailureHandler(() => {
    authFailureHandled = true;
  });

  globalThis.fetch = async (input) => {
    if (String(input).endsWith("/auth/refresh")) {
      refreshRequests += 1;
      return Response.json({ error: { message: "No active session" } }, { status: 401 });
    }
    protectedRequests += 1;
    return Response.json({ error: { message: "Invalid token" } }, { status: 401 });
  };
  t.after(() => {
    api.setAuthFailureHandler(null);
    api.setAccessToken(null);
    globalThis.fetch = originalFetch;
  });

  await assert.rejects(api.getProtected("/users/me"), { status: 401 });
  assert.equal(protectedRequests, 1);
  assert.equal(refreshRequests, 1);
  assert.equal(authFailureHandled, true);
});

test("avatar uploads go through the backend API without an ImageBB browser key", async (t) => {
  const originalFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (input, init) => {
    request = { url: new URL(String(input)), init };
    return Response.json({ data: { url: "https://i.ibb.co/example/avatar.png" } });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const image = { type: "image/png" };
  const imageUrl = await api.uploadAvatar(image);
  assert.equal(imageUrl, "https://i.ibb.co/example/avatar.png");
  assert.equal(request.url.pathname, "/api/v1/uploads/avatar");
  assert.equal(request.init.method, "POST");
  assert.equal(request.init.credentials, "include");
  assert.equal(new Headers(request.init.headers).get("content-type"), "image/png");
  assert.equal(request.url.hostname, "localhost");
});

test("relative API base routes requests through the same-origin proxy", async (t) => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalWindow = globalThis.window;
  const source = await readFile(new URL("./api.ts", import.meta.url), "utf8");
  process.env.NEXT_PUBLIC_API_URL = "/api-proxy";
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}#proxy`;
  const { api: proxyApi } = await import(moduleUrl);
  globalThis.window = { location: { origin: "https://frontend.example" } };
  const originalFetch = globalThis.fetch;
  let requestUrl;
  globalThis.fetch = async (input) => {
    requestUrl = new URL(String(input));
    return Response.json({ data: {} });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
  });

  await proxyApi.get("/health");
  assert.equal(requestUrl.origin, "https://frontend.example");
  assert.equal(requestUrl.pathname, "/api-proxy/health");
});
