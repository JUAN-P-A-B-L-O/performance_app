import axios from "axios";
import {
  clearAuth,
  setAuthRecoveryState,
  getAuth,
  getPendingVerification,
  setPendingVerification,
  setAuth,
  type AuthRecoveryState,
  type AuthPayload,
  type AuthUser,
  type PendingVerificationPayload,
} from "./authStorage";

export type AuthErrorCode =
  | "AUTHENTICATION_REQUIRED"
  | "INVALID_CREDENTIALS"
  | "INVALID_TOKEN"
  | "REFRESH_TOKEN_INVALID"
  | "ACCOUNT_PENDING_VERIFICATION"
  | "EMAIL_ALREADY_IN_USE"
  | "VERIFICATION_TOKEN_INVALID"
  | "VERIFICATION_TOKEN_EXPIRED"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "EMAIL_DELIVERY_FAILED"
  | "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE"
  | "NETWORK_ERROR";

export class AuthServiceError extends Error {
  code: AuthErrorCode;
  retryAfterSeconds?: number;

  constructor(code: AuthErrorCode, message: string, options?: { retryAfterSeconds?: number }) {
    super(message);
    this.code = code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

type LoginResponse = {
  accessToken: string;
  accessTokenExpiresInSeconds: number;
  refreshToken: string;
  refreshTokenExpiresInSeconds: number;
};

type AccountLifecycleResponse = {
  email: string;
  state: "PENDING_VERIFICATION" | "VERIFIED";
};

type CurrentUserResponse = AuthUser;
type RefreshRequest = {
  refreshToken: string;
};

export type AuthSessionResolution =
  | { status: "authenticated"; auth: AuthPayload }
  | { status: "pending-verification"; pendingVerification: PendingVerificationPayload }
  | { status: "unauthenticated" };

type ErrorResponse = {
  errorCode?: string;
  action?: string;
  retryAfterSeconds?: number;
};

const authHttp = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<AuthPayload | null> | null = null;

export async function login(email: string, password: string): Promise<AuthPayload> {
  try {
    const normalizedEmail = normalizeEmail(email);
    const { data } = await authHttp.post<LoginResponse>("/auth", {
      email: normalizedEmail,
      password,
    });

    return buildAuthPayload(normalizedEmail, data);
  } catch (error) {
    throw mapAuthError(error, {
      401: { code: "INVALID_CREDENTIALS", message: "Invalid credentials." },
      403: {
        code: "ACCOUNT_PENDING_VERIFICATION",
        message: "Account verification is required before signing in.",
      },
    });
  }
}

export async function signup(email: string, password: string): Promise<PendingVerificationPayload> {
  try {
    const normalizedEmail = normalizeEmail(email);
    const { data } = await authHttp.post<AccountLifecycleResponse>("/auth/signup", {
      email: normalizedEmail,
      password,
    });

    return {
      email: data.email,
      state: "PENDING_VERIFICATION",
    };
  } catch (error) {
    throw mapAuthError(error, {
      400: { code: "VALIDATION_ERROR", message: "The submitted data is invalid." },
      409: { code: "EMAIL_ALREADY_IN_USE", message: "An account with this email already exists." },
      429: { code: "RATE_LIMITED", message: "Too many signup attempts. Please try again later." },
      502: { code: "EMAIL_DELIVERY_FAILED", message: "We could not deliver the verification email." },
      503: {
        code: "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE",
        message: "Verification email delivery is temporarily unavailable.",
      },
    });
  }
}

export async function getCurrentUser(): Promise<AuthUser> {
  return getCurrentUserWithToken(getAuth()?.token ?? null);
}

export async function hydrateAuthSession(): Promise<AuthSessionResolution> {
  const currentAuth = getAuth();

  if (currentAuth == null) {
    const pendingVerification = getPendingVerification();

    if (pendingVerification != null) {
      return {
        status: "pending-verification",
        pendingVerification,
      };
    }

    return { status: "unauthenticated" };
  }

  const nextAuth = await ensureValidAccessToken();

  if (nextAuth == null) {
    const pendingVerification = getPendingVerification();

    if (pendingVerification != null) {
      return {
        status: "pending-verification",
        pendingVerification,
      };
    }

    return { status: "unauthenticated" };
  }

  try {
    const user = await getCurrentUserWithToken(nextAuth.token);
    const hydratedAuth: AuthPayload = {
      ...nextAuth,
      user,
    };
    setAuth(hydratedAuth);
    return {
      status: "authenticated",
      auth: hydratedAuth,
    };
  } catch (error) {
    return handleRejectedSessionError(error, nextAuth.user.email);
  }
}

async function getCurrentUserWithToken(token: string | null): Promise<AuthUser> {
  try {
    const { data } = await authHttp.get<CurrentUserResponse>("/auth/me", {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return data;
  } catch (error) {
    throw mapAuthError(error, {
      401: { code: "AUTHENTICATION_REQUIRED", message: "Authentication required." },
      403: {
        code: "ACCOUNT_PENDING_VERIFICATION",
        message: "Account verification is required before signing in.",
      },
    });
  }
}

export async function ensureValidAccessToken(options?: { forceRefresh?: boolean }) {
  const auth = getAuth();

  if (auth == null) {
    return null;
  }

  const shouldRefresh =
    options?.forceRefresh === true || isExpiringSoon(auth.expiresAt, ACCESS_TOKEN_REFRESH_WINDOW_MS);

  if (!shouldRefresh) {
    return auth;
  }

  return refreshAuthSession();
}

export async function refreshAuthSession(): Promise<AuthPayload | null> {
  if (refreshPromise != null) {
    return refreshPromise;
  }

  refreshPromise = refreshAuthSessionInternal().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function buildAuthPayload(email: string, response: LoginResponse): AuthPayload {
  return {
    token: response.accessToken,
    expiresAt: new Date(Date.now() + response.accessTokenExpiresInSeconds * 1000).toISOString(),
    refreshToken: response.refreshToken,
    refreshExpiresAt: new Date(
      Date.now() + response.refreshTokenExpiresInSeconds * 1000
    ).toISOString(),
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
    const errorCode = readErrorCode(error.response?.data);
    const retryAfterSeconds = readRetryAfterSeconds(error.response?.data);

    if (errorCode === "AUTHENTICATION_REQUIRED") {
      return new AuthServiceError("AUTHENTICATION_REQUIRED", "Authentication required.");
    }

    if (errorCode === "INVALID_CREDENTIALS") {
      return new AuthServiceError("INVALID_CREDENTIALS", "Invalid credentials.");
    }

    if (errorCode === "INVALID_TOKEN") {
      return new AuthServiceError("INVALID_TOKEN", "Your session token is invalid or expired.");
    }

    if (errorCode === "REFRESH_TOKEN_INVALID") {
      return new AuthServiceError(
        "REFRESH_TOKEN_INVALID",
        "Refresh token is invalid or expired."
      );
    }

    if (errorCode === "ACCOUNT_PENDING_VERIFICATION") {
      return new AuthServiceError(
        "ACCOUNT_PENDING_VERIFICATION",
        "Account verification is required before signing in."
      );
    }

    if (errorCode === "EMAIL_ALREADY_IN_USE") {
      return new AuthServiceError(
        "EMAIL_ALREADY_IN_USE",
        "An account with this email already exists."
      );
    }

    if (
      errorCode === "SIGNUP_RATE_LIMITED"
      || errorCode === "LOGIN_RATE_LIMITED"
      || errorCode === "VERIFICATION_RATE_LIMITED"
      || errorCode === "REFRESH_RATE_LIMITED"
    ) {
      return new AuthServiceError(
        "RATE_LIMITED",
        mapRateLimitedMessage(errorCode),
        { retryAfterSeconds }
      );
    }

    if (errorCode === "VALIDATION_ERROR" || errorCode === "BAD_REQUEST") {
      return new AuthServiceError("VALIDATION_ERROR", "The submitted data is invalid.");
    }

    if (errorCode === "VERIFICATION_TOKEN_INVALID") {
      return new AuthServiceError("VERIFICATION_TOKEN_INVALID", "Verification token is invalid.");
    }

    if (errorCode === "VERIFICATION_TOKEN_EXPIRED") {
      return new AuthServiceError("VERIFICATION_TOKEN_EXPIRED", "Verification token has expired.");
    }

    if (errorCode === "EMAIL_DELIVERY_FAILED") {
      return new AuthServiceError(
        "EMAIL_DELIVERY_FAILED",
        "We could not deliver the verification email."
      );
    }

    if (errorCode === "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE") {
      return new AuthServiceError(
        "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE",
        "Verification email delivery is temporarily unavailable."
      );
    }

    const mappedError = error.response?.status != null ? statusMap[error.response.status] : undefined;

    if (mappedError != null) {
      return new AuthServiceError(mappedError.code, mappedError.message, { retryAfterSeconds });
    }
  }

  return new AuthServiceError("NETWORK_ERROR", "Network error.");
}

function readErrorCode(data: unknown) {
  if (data == null || typeof data !== "object") {
    return null;
  }

  const errorCode = (data as ErrorResponse).errorCode;
  return typeof errorCode === "string" ? errorCode : null;
}

function readRetryAfterSeconds(data: unknown) {
  if (data == null || typeof data !== "object") {
    return undefined;
  }

  const retryAfterSeconds = (data as ErrorResponse).retryAfterSeconds;
  return typeof retryAfterSeconds === "number" ? retryAfterSeconds : undefined;
}

function mapRateLimitedMessage(errorCode: string) {
  switch (errorCode) {
    case "LOGIN_RATE_LIMITED":
      return "Too many sign-in attempts. Please try again later.";
    case "VERIFICATION_RATE_LIMITED":
      return "Too many verification attempts. Please try again later.";
    case "REFRESH_RATE_LIMITED":
      return "Too many session refresh attempts. Please try again later.";
    default:
      return "Too many signup attempts. Please try again later.";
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

const ACCESS_TOKEN_REFRESH_WINDOW_MS = 30_000;

async function refreshAuthSessionInternal(): Promise<AuthPayload | null> {
  const currentAuth = getAuth();

  if (currentAuth?.refreshToken == null || isExpired(currentAuth.refreshExpiresAt)) {
    clearAuth();
    return null;
  }

  try {
    const { data } = await authHttp.post<LoginResponse, { data: LoginResponse }, RefreshRequest>(
      "/auth/refresh",
      {
        refreshToken: currentAuth.refreshToken,
      }
    );

    const nextAuth = buildAuthPayload(currentAuth.user.email, data);
    setAuth({
      ...nextAuth,
      user: currentAuth.user,
    });

    return getAuth();
  } catch (error) {
    const authError = mapAuthError(error, {
      401: { code: "REFRESH_TOKEN_INVALID", message: "Refresh token is invalid or expired." },
      403: {
        code: "ACCOUNT_PENDING_VERIFICATION",
        message: "Account verification is required before signing in.",
      },
      429: { code: "RATE_LIMITED", message: "Too many session refresh attempts. Please try again later." },
    });

    if (authError.code === "RATE_LIMITED" && !isExpired(currentAuth.expiresAt)) {
      return currentAuth;
    }

    handleRejectedSessionError(authError, currentAuth.user.email);
    return null;
  }
}

export function handleRejectedSessionError(
  error: unknown,
  email: string,
  options?: {
    reason?: Extract<AuthRecoveryState["reason"], "LOGIN_REQUIRED" | "SESSION_EXPIRED">;
  }
): Extract<AuthSessionResolution, { status: "pending-verification" | "unauthenticated" }> {
  const authError = error instanceof AuthServiceError
    ? error
    : mapAuthError(error, {
      401: { code: "AUTHENTICATION_REQUIRED", message: "Authentication required." },
      403: {
        code: "ACCOUNT_PENDING_VERIFICATION",
        message: "Account verification is required before signing in.",
      },
    });

  clearAuth();

  if (authError.code === "ACCOUNT_PENDING_VERIFICATION") {
    const pendingVerification = {
      email: normalizeEmail(email),
      state: "PENDING_VERIFICATION",
    } satisfies PendingVerificationPayload;
    setPendingVerification(pendingVerification);
    setAuthRecoveryState({
      reason: "PENDING_VERIFICATION",
      errorCode: authError.code,
      email: pendingVerification.email,
    });
    return {
      status: "pending-verification",
      pendingVerification,
    };
  }

  setAuthRecoveryState({
    reason: options?.reason ?? "SESSION_EXPIRED",
    errorCode: authError.code,
    email: normalizeEmail(email),
  });

  return { status: "unauthenticated" };
}

function isExpiringSoon(expiresAt: string, thresholdMs: number) {
  const expirationTime = Date.parse(expiresAt);

  return Number.isNaN(expirationTime) || expirationTime - Date.now() <= thresholdMs;
}

function isExpired(expiresAt: string | null) {
  if (expiresAt == null) {
    return true;
  }

  const expirationTime = Date.parse(expiresAt);
  return Number.isNaN(expirationTime) || expirationTime <= Date.now();
}
