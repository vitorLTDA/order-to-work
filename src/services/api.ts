const configuredBaseUrl = import.meta.env["VITE_API_URL"];
export const API_BASE_URL = (configuredBaseUrl ?? "http://localhost:3000/api/v1").replace(
  /\/+$/,
  "",
);

export interface ApiErrorDetail {
  path: string;
  message: string;
  code: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isErrorDetail(value: unknown): value is ApiErrorDetail {
  return (
    isRecord(value) &&
    typeof value["path"] === "string" &&
    typeof value["message"] === "string" &&
    typeof value["code"] === "string"
  );
}

function isApiSuccess(value: unknown): value is ApiSuccess<unknown> {
  return isRecord(value) && value["success"] === true && "data" in value;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    isRecord(value) &&
    value["success"] === false &&
    isRecord(value["error"]) &&
    typeof value["error"]["code"] === "string" &&
    typeof value["error"]["message"] === "string"
  );
}

function errorDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isErrorDetail);
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };

  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers["Authorization"] = `Bearer ${options.token}`;

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Não foi possível conectar ao servidor.");
  }

  const raw = await response.text();
  let payload: unknown = null;

  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (isApiErrorBody(payload)) {
      throw new ApiError(
        response.status,
        payload.error.code,
        payload.error.message,
        errorDetails(payload.error.details),
      );
    }

    throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível concluir a solicitação.");
  }

  if (!isApiSuccess(payload)) {
    throw new ApiError(response.status, "INVALID_RESPONSE", "Resposta inválida do servidor.");
  }

  return payload.data as T;
}
