import axios from "axios";
import { http } from "@/api/httpClient";
import type { AuthPayload } from "./authStorage";

export type AuthErrorCode = "INVALID_CREDENTIALS" | "NETWORK_ERROR";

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

export async function login(email: string, password: string): Promise<AuthPayload> {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const { data } = await http.post<LoginResponse>("/auth", {
      email: normalizedEmail,
      password,
    });

    return {
      token: data.accessToken,
      expiresAt: new Date(
        Date.now() + data.accessTokenExpiresInSeconds * 1000
      ).toISOString(),
      user: {
        id: readTokenSubject(data.accessToken) ?? normalizedEmail,
        name: normalizedEmail.split("@")[0] || normalizedEmail,
        email: normalizedEmail,
      },
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      throw new AuthServiceError("INVALID_CREDENTIALS", "Credenciais invalidas.");
    }

    throw new AuthServiceError("NETWORK_ERROR", "Erro de rede.");
  }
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
