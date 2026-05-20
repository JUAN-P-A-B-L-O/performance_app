import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { clearAuth, getAuth } from "@/services/authStorage";
import { ensureValidAccessToken, handleRejectedSessionError } from "@/services/authService";

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

type RetryableConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  skipAuthRefresh?: boolean;
};

http.interceptors.request.use(async (config) => {
  if ((config as RetryableConfig).skipAuthRefresh !== true) {
    await ensureValidAccessToken();
  }

  const token = getAuth()?.token;
  const headers = config.headers;

  if (typeof headers?.set === "function") {
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    } else if (typeof headers.delete === "function") {
      headers.delete("Authorization");
    }

    return config;
  }

  const nextHeaders = new AxiosHeaders(headers);

  if (token) {
    nextHeaders.set("Authorization", `Bearer ${token}`);
  } else {
    nextHeaders.delete("Authorization");
  }

  config.headers = nextHeaders;

  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (
      axios.isAxiosError(error)
      && error.response?.status === 401
      && error.config != null
      && (error.config as RetryableConfig).skipAuthRefresh !== true
      && (error.config as RetryableConfig)._retry !== true
      && getAuth()?.refreshToken != null
    ) {
      (error.config as RetryableConfig)._retry = true;

      const refreshedAuth = await ensureValidAccessToken({ forceRefresh: true });

      if (refreshedAuth != null) {
        return http.request(error.config);
      }
    }

    if (
      axios.isAxiosError(error)
      && (
        error.response?.status === 401
        || (
          error.response?.status === 403
          && readErrorCode(error.response?.data) === "ACCOUNT_PENDING_VERIFICATION"
        )
      )
    ) {
      const email = getAuth()?.user.email;

      if (email != null) {
        handleRejectedSessionError(error, email, { reason: "SESSION_EXPIRED" });
      } else {
        clearAuth();
      }
    }

    return Promise.reject(error);
  }
);

function readErrorCode(data: unknown) {
  if (data == null || typeof data !== "object") {
    return null;
  }

  const errorCode = (data as { errorCode?: unknown }).errorCode;
  return typeof errorCode === "string" ? errorCode : null;
}
