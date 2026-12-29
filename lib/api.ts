export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  data?: T;
  message?: string;
  meta?: ApiMeta;
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  message?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | null | undefined;

const REQUEST_TIMEOUT_MS = 8_000;

class ApiClient {
  private readonly baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  private accessToken: string | null = null;
  private authInitialized = false;
  private resolveAuthInitialized!: () => void;
  private readonly authInitializedPromise = new Promise<void>((resolve) => {
    this.resolveAuthInitialized = resolve;
  });
  private refreshPromise: Promise<void> | null = null;
  private authFailureHandler: (() => void) | null = null;

  get<T>(path: string, params?: Record<string, QueryValue>) {
    return this.request<T>("GET", path, undefined, params);
  }

  getProtected<T>(path: string, params?: Record<string, QueryValue>) {
    return this.request<T>("GET", path, undefined, params, { bearer: true });
  }

  getWithBearer<T>(path: string, params?: Record<string, QueryValue>) {
    return this.request<T>("GET", path, undefined, params, {
      bearer: true,
      waitForAuth: false,
    });
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>("POST", path, body);
  }

  postProtected<T>(path: string, body?: unknown) {
    return this.request<T>("POST", path, body, undefined, { bearer: true });
  }

  async uploadAvatar(file: File): Promise<string> {
    if (!this.baseUrl) {
      throw new ApiError(
        "NEXT_PUBLIC_API_URL is not configured",
        0,
        "API_CONFIGURATION_ERROR",
      );
    }

    const url = this.createUrl("api/v1/uploads/avatar");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        credentials: "include",
        signal: controller.signal,
        headers: { "Content-Type": file.type },
        body: file,
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new ApiError("The upload timed out", 0, "TIMEOUT");
      }
      throw new ApiError(
        error instanceof Error ? error.message : "Could not reach the API",
        0,
        "NETWORK_ERROR",
      );
    } finally {
      clearTimeout(timeout);
    }

    let payload: ApiEnvelope<{ url?: unknown }> & ApiErrorBody;
    try {
      payload = (await response.json()) as ApiEnvelope<{ url?: unknown }> & ApiErrorBody;
    } catch {
      throw new ApiError(
        "The API returned an invalid response",
        response.status,
        "INVALID_RESPONSE",
      );
    }

    if (!response.ok) {
      throw new ApiError(
        payload.error?.message ?? payload.message ?? "The image upload failed",
        response.status,
        payload.error?.code ?? "REQUEST_FAILED",
        payload.error?.details,
      );
    }
    if (typeof payload.data?.url !== "string") {
      throw new ApiError("The API returned no image URL", response.status, "INVALID_RESPONSE");
    }
    return payload.data.url;
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>("PATCH", path, body);
  }

  patchProtected<T>(path: string, body?: unknown) {
    return this.request<T>("PATCH", path, body, undefined, { bearer: true });
  }

  delete<T>(path: string) {
    return this.request<T>("DELETE", path);
  }

  deleteProtected<T>(path: string) {
    return this.request<T>("DELETE", path, undefined, undefined, { bearer: true });
  }

  setAccessToken(accessToken: string | null) {
    this.accessToken = accessToken;
  }

  completeAuthInitialization() {
    if (this.authInitialized) return;
    this.authInitialized = true;
    this.resolveAuthInitialized();
  }

  setAuthFailureHandler(handler: (() => void) | null) {
    this.authFailureHandler = handler;
  }

  async refreshAccessToken() {
    if (!this.refreshPromise) {
      this.refreshPromise = this.request<{ accessToken: string }>(
        "POST",
        "/auth/refresh",
        undefined,
        undefined,
        {},
      )
        .then((response) => {
          const accessToken = response.data?.accessToken;
          if (!accessToken) {
            throw new ApiError(
              "The API did not return an access token",
              0,
              "INVALID_RESPONSE",
            );
          }
          this.setAccessToken(accessToken);
        })
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    await this.refreshPromise;
  }

  async fetchWithBearer(input: RequestInfo | URL, init: RequestInit = {}) {
    await this.authInitializedPromise;
    let tokenUsed = this.accessToken;
    if (!tokenUsed) {
      throw new ApiError("Authentication is required", 401, "UNAUTHORIZED");
    }

    let response = await this.fetchWithToken(input, init, tokenUsed);
    if (response.status !== 401) return response;

    try {
      await this.refreshIfCurrent(tokenUsed);
      tokenUsed = this.accessToken;
      if (!tokenUsed) throw new ApiError("Authentication is required", 401, "UNAUTHORIZED");
      response = await this.fetchWithToken(input, init, tokenUsed);
    } catch (error) {
      this.expireAuthentication();
      if (error instanceof ApiError && error.status === 401) return response;
      throw error;
    }

    if (response.status === 401) this.expireAuthentication();
    return response;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, QueryValue>,
    options: {
      bearer?: boolean;
      retry?: boolean;
      waitForAuth?: boolean;
    } = {},
  ): Promise<ApiEnvelope<T>> {
    if (options.bearer && options.waitForAuth !== false) {
      await this.authInitializedPromise;
    }

    if (!this.baseUrl) {
      throw new ApiError(
        "NEXT_PUBLIC_API_URL is not configured",
        0,
        "API_CONFIGURATION_ERROR",
      );
    }

    const isHealthCheck = path === "/health";
    const normalizedPath = path.replace(/^\/+/, "");
    const apiPath =
      isHealthCheck || normalizedPath.startsWith("api/v1/")
        ? normalizedPath
        : `api/v1/${normalizedPath}`;
    const url = this.createUrl(apiPath);

    for (const [key, value] of Object.entries(params ?? {})) {
      if (value !== null && value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    const tokenUsed = options.bearer ? this.accessToken : null;
    if (options.bearer && !tokenUsed) {
      throw new ApiError("Authentication is required", 401, "UNAUTHORIZED");
    }

    const headers = new Headers();
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (tokenUsed) headers.set("Authorization", `Bearer ${tokenUsed}`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;

    try {
      response = await fetch(url, {
        method,
        credentials: "include",
        signal: controller.signal,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new ApiError("The request timed out", 0, "TIMEOUT");
      }
      throw new ApiError(
        error instanceof Error ? error.message : "Could not reach the API",
        0,
        "NETWORK_ERROR",
      );
    } finally {
      clearTimeout(timeout);
    }

    let payload: ApiEnvelope<T> & ApiErrorBody;
    try {
      payload = (await response.json()) as ApiEnvelope<T> & ApiErrorBody;
    } catch {
      throw new ApiError(
        "The API returned an invalid response",
        response.status,
        "INVALID_RESPONSE",
      );
    }

    if (response.status === 401 && options.bearer && !options.retry && tokenUsed) {
      try {
        await this.refreshIfCurrent(tokenUsed);
        return this.request<T>(method, path, body, params, {
          ...options,
          retry: true,
        });
      } catch (error) {
        this.expireAuthentication();
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
      }
    }

    if (!response.ok) {
      throw new ApiError(
        payload.error?.message ?? payload.message ?? "The request failed",
        response.status,
        payload.error?.code ?? "REQUEST_FAILED",
        payload.error?.details,
      );
    }

    return payload;
  }

  private async refreshIfCurrent(tokenUsed: string) {
    if (this.accessToken !== tokenUsed) return;
    await this.refreshAccessToken();
  }

  private expireAuthentication() {
    this.setAccessToken(null);
    this.authFailureHandler?.();
  }

  private async fetchWithToken(input: RequestInfo | URL, init: RequestInit, token: string) {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, {
      ...init,
      credentials: init.credentials ?? "same-origin",
      headers,
    });
  }

  private createUrl(path: string) {
    if (!this.baseUrl) {
      throw new ApiError(
        "NEXT_PUBLIC_API_URL is not configured",
        0,
        "API_CONFIGURATION_ERROR",
      );
    }

    if (this.baseUrl.startsWith("/")) {
      if (typeof window === "undefined") {
        throw new ApiError(
          "A relative NEXT_PUBLIC_API_URL can only be used in the browser",
          0,
          "API_CONFIGURATION_ERROR",
        );
      }
      return new URL(`${this.baseUrl}/${path}`, window.location.origin);
    }

    return new URL(`${this.baseUrl}/${path}`);
  }
}

export const api = new ApiClient();
