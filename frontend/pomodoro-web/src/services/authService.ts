import axios from "axios";
import { http } from "@/api/httpClient";
import type { AuthPayload, AuthUser } from "./authStorage";

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "EMAIL_ALREADY_IN_USE"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "NETWORK_ERROR";

export class AuthServiceError extends Error {
  code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

type LoginResponse = {
  accessToken: string;
  accessTokenExpiresInSeconds: number;
};

type CurrentUserResponse = AuthUser;

export async function login(email: string, password: string): Promise<AuthPayload> {
  try {
    const normalizedEmail = normalizeEmail(email);
    const { data } = await http.post<LoginResponse>("/auth", { email: normalizedEmail, password });

    return buildAuthPayload(normalizedEmail, data);
  } catch (error) {
    throw mapAuthError(error, {
      401: { code: "INVALID_CREDENTIALS", message: "Invalid credentials." },
    });
  }
}

export async function signup(email: string, password: string): Promise<AuthPayload> {
  try {
    const normalizedEmail = normalizeEmail(email);
    const { data } = await http.post<LoginResponse>("/auth/signup", {
      email: normalizedEmail,
      password,
    });

    return buildAuthPayload(normalizedEmail, data);
  } catch (error) {
    throw mapAuthError(error, {
      400: { code: "VALIDATION_ERROR", message: "The submitted data is invalid." },
      409: { code: "EMAIL_ALREADY_IN_USE", message: "An account with this email already exists." },
      429: { code: "RATE_LIMITED", message: "Too many signup attempts. Please try again later." },
    });
  }
}

export async function getCurrentUser(): Promise<AuthUser> {
  try {
    const { data } = await http.get<CurrentUserResponse>("/auth/me");
    return data;
  } catch (error) {
    throw mapAuthError(error, {
      401: { code: "INVALID_CREDENTIALS", message: "Authentication required." },
    });
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function buildAuthPayload(email: string, response: LoginResponse): AuthPayload {
  return {
    token: response.accessToken,
    expiresAt: new Date(Date.now() + response.accessTokenExpiresInSeconds * 1000).toISOString(),
    user: {
      id: readTokenSubject(response.accessToken) ?? email,
      name: email.split("@")[0] || email,
      email,
    },
  };
}

function mapAuthError(
  error: unknown,
  statusMap: Partial<Record<number, { code: AuthErrorCode; message: string }>>
) {
  if (axios.isAxiosError(error)) {
    const mappedError = error.response?.status != null ? statusMap[error.response.status] : undefined;

    if (mappedError != null) {
      return new AuthServiceError(mappedError.code, mappedError.message);
    }
  }

  return new AuthServiceError("NETWORK_ERROR", "Network error.");
}

function readTokenSubject(token: string): string | null {
  try {
    const [, payload] = token.split(".");

    if (payload == null) {
      return null;
    }

    const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decodedPayload = JSON.parse(window.atob(normalizedPayload)) as { sub?: string };

    return typeof decodedPayload.sub === "string" ? decodedPayload.sub : null;
  } catch {
    return null;
  }
}
