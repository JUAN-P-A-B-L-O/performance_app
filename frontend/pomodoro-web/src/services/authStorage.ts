export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthPayload = {
  token: string;
  user: AuthUser;
  expiresAt: string;
  refreshToken: string | null;
  refreshExpiresAt: string | null;
};

export type PendingVerificationPayload = {
  email: string;
  state: "PENDING_VERIFICATION";
};

export type AuthRecoveryState = {
  reason: "LOGIN_REQUIRED" | "SESSION_EXPIRED" | "PENDING_VERIFICATION";
  errorCode: string;
  email?: string;
};

export const AUTH_TOKEN_KEY = "auth.token";
export const AUTH_USER_KEY = "auth.user";
export const AUTH_EXPIRES_AT_KEY = "auth.expiresAt";
export const AUTH_REFRESH_TOKEN_KEY = "auth.refreshToken";
export const AUTH_REFRESH_EXPIRES_AT_KEY = "auth.refreshExpiresAt";
export const AUTH_PENDING_VERIFICATION_KEY = "auth.pendingVerification";
export const AUTH_RECOVERY_STATE_KEY = "auth.recovery";
export const AUTH_REDIRECT_AFTER_LOGIN_KEY = "auth.redirectAfterLogin";
export const AUTH_CHANGED_EVENT = "performance-app-auth-changed";
export const DEFAULT_AUTHENTICATED_ROUTE = "/gym";

export function getAuth(): AuthPayload | null {
  const storedAuth = readAuth(window.localStorage) ?? readAuth(window.sessionStorage);

  if (storedAuth == null) {
    return null;
  }

  if (!canKeepSession(storedAuth)) {
    clearStoredAuth(window.localStorage);
    clearStoredAuth(window.sessionStorage);
    return null;
  }

  writeAuth(window.localStorage, storedAuth);
  writeAuth(window.sessionStorage, storedAuth);

  return storedAuth;
}

export function setAuth(payload: AuthPayload) {
  writeAuth(window.localStorage, payload);
  writeAuth(window.sessionStorage, payload);
  clearPendingVerificationStorage(window.sessionStorage);
  clearPendingVerificationStorage(window.localStorage);
  clearAuthRecoveryStorage(window.sessionStorage);
  clearAuthRecoveryStorage(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearAuth(options?: { preserveRecoveryState?: boolean }) {
  clearStoredAuth(window.sessionStorage);
  clearStoredAuth(window.localStorage);
  clearPendingVerificationStorage(window.sessionStorage);
  clearPendingVerificationStorage(window.localStorage);

  if (options?.preserveRecoveryState !== true) {
    clearAuthRecoveryStorage(window.sessionStorage);
    clearAuthRecoveryStorage(window.localStorage);
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function getPendingVerification(): PendingVerificationPayload | null {
  const sessionPendingVerification = readPendingVerification(window.sessionStorage);

  if (sessionPendingVerification != null) {
    return sessionPendingVerification;
  }

  const legacyPendingVerification = readPendingVerification(window.localStorage);

  if (legacyPendingVerification == null) {
    return null;
  }

  writePendingVerification(window.sessionStorage, legacyPendingVerification);
  clearPendingVerificationStorage(window.localStorage);

  return legacyPendingVerification;
}

export function setPendingVerification(payload: PendingVerificationPayload) {
  clearStoredAuth(window.sessionStorage);
  clearStoredAuth(window.localStorage);
  writePendingVerification(window.sessionStorage, payload);
  clearPendingVerificationStorage(window.localStorage);
  clearAuthRecoveryStorage(window.sessionStorage);
  clearAuthRecoveryStorage(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearPendingVerification() {
  clearPendingVerificationStorage(window.sessionStorage);
  clearPendingVerificationStorage(window.localStorage);
  clearAuthRecoveryStorage(window.sessionStorage);
  clearAuthRecoveryStorage(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function getAuthRecoveryState(): AuthRecoveryState | null {
  const sessionRecoveryState = readAuthRecoveryState(window.sessionStorage);

  if (sessionRecoveryState != null) {
    return sessionRecoveryState;
  }

  const legacyRecoveryState = readAuthRecoveryState(window.localStorage);

  if (legacyRecoveryState == null) {
    return null;
  }

  writeAuthRecoveryState(window.sessionStorage, legacyRecoveryState);
  clearAuthRecoveryStorage(window.localStorage);

  return legacyRecoveryState;
}

export function setAuthRecoveryState(payload: AuthRecoveryState) {
  writeAuthRecoveryState(window.sessionStorage, payload);
  clearAuthRecoveryStorage(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearAuthRecoveryState() {
  clearAuthRecoveryStorage(window.sessionStorage);
  clearAuthRecoveryStorage(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function getRedirectAfterLogin(): string | null {
  return readRedirectAfterLogin(window.sessionStorage);
}

export function setRedirectAfterLogin(path: string) {
  const normalizedPath = normalizeRedirectPath(path);

  if (normalizedPath == null) {
    clearRedirectAfterLogin();
    return;
  }

  writeRedirectAfterLogin(window.sessionStorage, normalizedPath);
}

export function consumeRedirectAfterLogin(): string | null {
  const redirectPath = getRedirectAfterLogin();
  clearRedirectAfterLogin();
  return redirectPath;
}

export function clearRedirectAfterLogin() {
  clearRedirectAfterLoginStorage(window.sessionStorage);
}

function readAuth(storage: Storage): AuthPayload | null {
  const token = storage.getItem(AUTH_TOKEN_KEY);
  const rawUser = storage.getItem(AUTH_USER_KEY);
  const expiresAt = storage.getItem(AUTH_EXPIRES_AT_KEY) ?? getTokenExpiry(token);
  const refreshToken = storage.getItem(AUTH_REFRESH_TOKEN_KEY);
  const refreshExpiresAt =
    storage.getItem(AUTH_REFRESH_EXPIRES_AT_KEY) ?? getTokenExpiry(refreshToken);

  if (token == null || rawUser == null || expiresAt == null) {
    return null;
  }

  try {
    const user = JSON.parse(rawUser) as AuthUser;
    return {
      token,
      user,
      expiresAt,
      refreshToken,
      refreshExpiresAt,
    };
  } catch {
    return null;
  }
}

function writeAuth(storage: Storage, payload: AuthPayload) {
  storage.setItem(AUTH_TOKEN_KEY, payload.token);
  storage.setItem(AUTH_USER_KEY, JSON.stringify(payload.user));
  storage.setItem(AUTH_EXPIRES_AT_KEY, payload.expiresAt);

  if (payload.refreshToken != null) {
    storage.setItem(AUTH_REFRESH_TOKEN_KEY, payload.refreshToken);
  } else {
    storage.removeItem(AUTH_REFRESH_TOKEN_KEY);
  }

  if (payload.refreshExpiresAt != null) {
    storage.setItem(AUTH_REFRESH_EXPIRES_AT_KEY, payload.refreshExpiresAt);
  } else {
    storage.removeItem(AUTH_REFRESH_EXPIRES_AT_KEY);
  }
}

function clearStoredAuth(storage: Storage) {
  storage.removeItem(AUTH_TOKEN_KEY);
  storage.removeItem(AUTH_USER_KEY);
  storage.removeItem(AUTH_EXPIRES_AT_KEY);
  storage.removeItem(AUTH_REFRESH_TOKEN_KEY);
  storage.removeItem(AUTH_REFRESH_EXPIRES_AT_KEY);
}

function readPendingVerification(storage: Storage): PendingVerificationPayload | null {
  const rawValue = storage.getItem(AUTH_PENDING_VERIFICATION_KEY);

  if (rawValue == null) {
    return null;
  }

  try {
    const parsedValue = JSON.parse(rawValue) as PendingVerificationPayload;

    if (typeof parsedValue.email !== "string" || parsedValue.state !== "PENDING_VERIFICATION") {
      return null;
    }

    return parsedValue;
  } catch {
    return null;
  }
}

function writePendingVerification(storage: Storage, payload: PendingVerificationPayload) {
  storage.setItem(AUTH_PENDING_VERIFICATION_KEY, JSON.stringify(payload));
}

function clearPendingVerificationStorage(storage: Storage) {
  storage.removeItem(AUTH_PENDING_VERIFICATION_KEY);
}

function readAuthRecoveryState(storage: Storage): AuthRecoveryState | null {
  const rawValue = storage.getItem(AUTH_RECOVERY_STATE_KEY);

  if (rawValue == null) {
    return null;
  }

  try {
    const parsedValue = JSON.parse(rawValue) as AuthRecoveryState;

    if (
      typeof parsedValue.errorCode !== "string"
      || !["LOGIN_REQUIRED", "SESSION_EXPIRED", "PENDING_VERIFICATION"].includes(parsedValue.reason)
    ) {
      return null;
    }

    if (parsedValue.email != null && typeof parsedValue.email !== "string") {
      return null;
    }

    return parsedValue;
  } catch {
    return null;
  }
}

function writeAuthRecoveryState(storage: Storage, payload: AuthRecoveryState) {
  storage.setItem(AUTH_RECOVERY_STATE_KEY, JSON.stringify(payload));
}

function clearAuthRecoveryStorage(storage: Storage) {
  storage.removeItem(AUTH_RECOVERY_STATE_KEY);
}

function readRedirectAfterLogin(storage: Storage): string | null {
  const rawValue = storage.getItem(AUTH_REDIRECT_AFTER_LOGIN_KEY);

  if (rawValue == null) {
    return null;
  }

  return normalizeRedirectPath(rawValue);
}

function writeRedirectAfterLogin(storage: Storage, path: string) {
  storage.setItem(AUTH_REDIRECT_AFTER_LOGIN_KEY, path);
}

function clearRedirectAfterLoginStorage(storage: Storage) {
  storage.removeItem(AUTH_REDIRECT_AFTER_LOGIN_KEY);
}

function normalizeRedirectPath(path: string): string | null {
  const value = path.trim();

  if (!value.startsWith("/") || value.startsWith("//")) {
    return null;
  }

  const pathname = value.split(/[?#]/, 1)[0] ?? value;

  if (pathname === "/login" || pathname === "/signup") {
    return null;
  }

  return value;
}

function canKeepSession(payload: AuthPayload) {
  if (!isValidDate(payload.expiresAt)) {
    return false;
  }

  if (!isExpired(payload.expiresAt)) {
    return true;
  }

  return payload.refreshToken != null
    && payload.refreshExpiresAt != null
    && isValidDate(payload.refreshExpiresAt)
    && !isExpired(payload.refreshExpiresAt);
}

export function isTokenExpired(expiresAt: string | null) {
  if (!isValidDate(expiresAt)) {
    return true;
  }

  return isExpired(expiresAt as string);
}

function isValidDate(value: string | null) {
  return value != null && !Number.isNaN(Date.parse(value));
}

function isExpired(expiresAt: string) {
  return Date.now() >= Date.parse(expiresAt);
}

function getTokenExpiry(token: string | null): string | null {
  if (token == null) {
    return null;
  }

  try {
    const [, payload] = token.split(".");

    if (payload == null) {
      return null;
    }

    const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decodedPayload = JSON.parse(window.atob(normalizedPayload)) as { exp?: number };

    if (typeof decodedPayload.exp !== "number") {
      return null;
    }

    return new Date(decodedPayload.exp * 1000).toISOString();
  } catch {
    return null;
  }
}
