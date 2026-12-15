import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import type { User } from "@/services/types";
import {
  authErrorMessage,
  getAuthToken,
  login,
  logout,
  register,
  restoreSession,
} from "@/services/auth";

const user: User = {
  id: "u1",
  name: "Alice",
  email: "alice@example.com",
  role: "customer",
  active: true,
};

function fakeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

function success(body: unknown, status = 200): Response {
  return fakeResponse({ success: true, data: body, message: "ok" }, status);
}

function failure(message: string, status: number, code = "ERROR"): Response {
  return fakeResponse({ success: false, error: { code, message } }, status);
}

function mockFetch() {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function firstRequest(fetchMock: ReturnType<typeof mockFetch>) {
  const call = fetchMock.mock.calls[0];
  if (!call) throw new Error("Expected a fetch call");

  return {
    url: call[0] as string,
    init: call[1] as RequestInit,
  };
}

describe("auth service", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("logs in, stores the token and returns the user", async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(success({ token: "token-1", user }));

    const result = await login({ email: user.email, password: "Password123" });
    const request = firstRequest(fetchMock);

    expect(result).toEqual(user);
    expect(getAuthToken()).toBe("token-1");
    expect(request.url).toBe("http://localhost:3000/api/v1/auth/login");
    expect(request.init.method).toBe("POST");
    expect(JSON.parse(String(request.init.body))).toEqual({
      email: user.email,
      password: "Password123",
    });
  });

  it("registers a customer and stores the token", async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(success({ token: "token-2", user }, 201));

    const result = await register({
      name: user.name,
      email: user.email,
      password: "Password123",
    });
    const request = firstRequest(fetchMock);

    expect(result).toEqual(user);
    expect(getAuthToken()).toBe("token-2");
    expect(request.url).toBe("http://localhost:3000/api/v1/auth/register");
    expect(request.init.method).toBe("POST");
  });

  it("restores the session with a bearer token", async () => {
    localStorage.setItem("auth_token", "token-3");
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(success({ user }));

    const result = await restoreSession();
    const request = firstRequest(fetchMock);

    expect(result).toEqual(user);
    expect(request.url).toBe("http://localhost:3000/api/v1/auth/me");
    expect(request.init.headers).toMatchObject({ Authorization: "Bearer token-3" });
  });

  it("clears an invalid token when session restore is unauthorized", async () => {
    localStorage.setItem("auth_token", "expired");
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(failure("Invalid session", 401, "UNAUTHORIZED"));

    await expect(restoreSession()).resolves.toBeNull();
    expect(getAuthToken()).toBeNull();
  });

  it("keeps the token when session restore fails because the server is unavailable", async () => {
    localStorage.setItem("auth_token", "token-4");
    const fetchMock = mockFetch();
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(restoreSession()).rejects.toThrow("Não foi possível conectar ao servidor.");
    expect(getAuthToken()).toBe("token-4");
  });

  it("sends logout with the bearer token and clears it", async () => {
    localStorage.setItem("auth_token", "token-5");
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(success(null));

    await logout();
    const request = firstRequest(fetchMock);

    expect(request.url).toBe("http://localhost:3000/api/v1/auth/logout");
    expect(request.init.headers).toMatchObject({ Authorization: "Bearer token-5" });
    expect(getAuthToken()).toBeNull();
  });

  it("clears the local token even when logout fails", async () => {
    localStorage.setItem("auth_token", "token-6");
    const fetchMock = mockFetch();
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(logout()).resolves.toBeUndefined();
    expect(getAuthToken()).toBeNull();
  });

  it("maps common auth failures to user-facing messages", () => {
    expect(authErrorMessage(new ApiError(401, "UNAUTHORIZED", "Invalid"), "login")).toBe(
      "E-mail ou senha inválidos.",
    );
    expect(authErrorMessage(new ApiError(409, "CONFLICT", "Duplicate"), "register")).toBe(
      "Este e-mail já está cadastrado.",
    );
    expect(authErrorMessage(new ApiError(429, "RATE_LIMITED", "Slow down"), "login")).toBe(
      "Muitas tentativas. Aguarde e tente novamente.",
    );
  });
});
