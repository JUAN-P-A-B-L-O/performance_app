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

export async function login(email: string, password: string): Promise<AuthPayload> {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const { data } = await http.post<{ accessToken: string }>("/auth", {
      email: normalizedEmail,
      password,
    });

    return {
      token: data.accessToken,
      user: {
        id: normalizedEmail,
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
