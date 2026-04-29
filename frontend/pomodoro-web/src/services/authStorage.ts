export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthPayload = {
  token: string;
  user: AuthUser;
  expiresAt: string;
};

export const AUTH_TOKEN_KEY = "auth.token";
export const AUTH_USER_KEY = "auth.user";
export const AUTH_EXPIRES_AT_KEY = "auth.expiresAt";
export const AUTH_CHANGED_EVENT = "performance-app-auth-changed";

export function getAuth(): AuthPayload | null {
  const sessionAuth = readAuth(window.sessionStorage);

  if (sessionAuth != null) {
    if (isExpired(sessionAuth)) {
      clearStoredAuth(window.sessionStorage);
      return null;
    }

    return sessionAuth;
  }

  const legacyAuth = readAuth(window.localStorage);

  if (legacyAuth == null) {
    return null;
  }

  if (isExpired(legacyAuth)) {
    clearStoredAuth(window.localStorage);
    return null;
  }

  writeAuth(window.sessionStorage, legacyAuth);
  clearStoredAuth(window.localStorage);

  return legacyAuth;
}

export function setAuth(payload: AuthPayload) {
  writeAuth(window.sessionStorage, payload);
  clearStoredAuth(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearAuth() {
  clearStoredAuth(window.sessionStorage);
  clearStoredAuth(window.localStorage);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

function readAuth(storage: Storage): AuthPayload | null {
  const token = storage.getItem(AUTH_TOKEN_KEY);
  const rawUser = storage.getItem(AUTH_USER_KEY);
  const expiresAt = storage.getItem(AUTH_EXPIRES_AT_KEY) ?? getTokenExpiry(token);

  if (token == null || rawUser == null || expiresAt == null) {
    return null;
  }

  try {
    const user = JSON.parse(rawUser) as AuthUser;
    return { token, user, expiresAt };
  } catch {
    return null;
  }
}

function writeAuth(storage: Storage, payload: AuthPayload) {
  storage.setItem(AUTH_TOKEN_KEY, payload.token);
  storage.setItem(AUTH_USER_KEY, JSON.stringify(payload.user));
  storage.setItem(AUTH_EXPIRES_AT_KEY, payload.expiresAt);
}

function clearStoredAuth(storage: Storage) {
  storage.removeItem(AUTH_TOKEN_KEY);
  storage.removeItem(AUTH_USER_KEY);
  storage.removeItem(AUTH_EXPIRES_AT_KEY);
}

function isExpired(payload: AuthPayload) {
  const expiresAt = Date.parse(payload.expiresAt);

  return Number.isNaN(expiresAt) || Date.now() >= expiresAt;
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
