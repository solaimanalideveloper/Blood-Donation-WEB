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

const REQUEST_TIMEOUT_MS = 30_000;

class ApiClient {
  private readonly baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

  get<T>(path: string, params?: Record<string, QueryValue>) {
    return this.request<T>("GET", path, undefined, params);
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>("POST", path, body);
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>("PATCH", path, body);
  }

  delete<T>(path: string) {
    return this.request<T>("DELETE", path);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, QueryValue>,
  ): Promise<ApiEnvelope<T>> {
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
    const url = new URL(`${this.baseUrl}/${apiPath}`);

    for (const [key, value] of Object.entries(params ?? {})) {
      if (value !== null && value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;

    try {
      response = await fetch(url, {
        method,
        credentials: "include",
        signal: controller.signal,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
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
}

export const api = new ApiClient();
