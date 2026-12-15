import { ApiError, apiRequest } from "./api";
import type { User } from "./types";

const TOKEN_KEY = "auth_token";

interface AuthPayload {
  token: string;
  user: User;
}

interface MePayload {
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function getAuthToken(): string | null {
  try {
    return storage()?.getItem(TOKEN_KEY) ?? null;
  } catch {
    return null;
  }
}

function storeAuthToken(token: string): void {
  try {
    storage()?.setItem(TOKEN_KEY, token);
  } catch {
    return;
  }
}

export function clearAuthToken(): void {
  try {
    storage()?.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
}

export function isAuthError(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function authErrorMessage(error: unknown, mode: "login" | "register"): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "E-mail ou senha inválidos.";
    if (error.status === 403) return "Conta inativa.";
    if (error.status === 409) return "Este e-mail já está cadastrado.";
    if (error.status === 429) return "Muitas tentativas. Aguarde e tente novamente.";
    if (error.status === 0) return error.message;
    if (error.status === 400) {
      return mode === "register" ? "Verifique os dados informados." : "E-mail ou senha inválidos.";
    }
  }

  return "Não foi possível concluir a solicitação.";
}

export async function login(input: LoginInput): Promise<User> {
  const result = await apiRequest<AuthPayload>("/auth/login", {
    method: "POST",
    body: input,
  });

  storeAuthToken(result.token);
  return result.user;
}

export async function register(input: RegisterInput): Promise<User> {
  const result = await apiRequest<AuthPayload>("/auth/register", {
    method: "POST",
    body: input,
  });

  storeAuthToken(result.token);
  return result.user;
}

export async function restoreSession(): Promise<User | null> {
  const token = getAuthToken();

  if (!token) return null;

  try {
    const result = await apiRequest<MePayload>("/auth/me", { token });
    return result.user;
  } catch (error) {
    if (isAuthError(error)) {
      clearAuthToken();
      return null;
    }

    throw error;
  }
}

export async function logout(): Promise<void> {
  const token = getAuthToken();

  if (!token) {
    clearAuthToken();
    return;
  }

  try {
    await apiRequest<null>("/auth/logout", { method: "POST", token });
  } catch {
    clearAuthToken();
    return;
  }

  clearAuthToken();
}
