import { beforeEach, describe, expect, it, vi } from "vitest";

const authStorageMocks = vi.hoisted(() => ({
  clearAuth: vi.fn(),
  getAuth: vi.fn(),
  getPendingVerification: vi.fn(),
  setAuth: vi.fn(),
  setAuthRecoveryState: vi.fn(),
  setPendingVerification: vi.fn(),
}));

const axiosMocks = vi.hoisted(() => {
  const instance = {
    get: vi.fn(),
    post: vi.fn(),
  };

  return {
    create: vi.fn(() => instance),
    instance,
    isAxiosError: (error: unknown) =>
      typeof error === "object" && error != null && "isAxiosError" in error,
  };
});

vi.mock("@/services/authStorage", () => authStorageMocks);
vi.mock("axios", () => ({
  default: axiosMocks,
  ...axiosMocks,
}));

function axiosError(status: number, errorCode: string) {
  return {
    isAxiosError: true,
    response: {
      status,
      data: {
        errorCode,
      },
    },
  };
}

async function importAuthService() {
  return import("@/services/authService");
}

describe("authService session recovery", () => {
  beforeEach(() => {
    vi.resetModules();
    authStorageMocks.clearAuth.mockReset();
    authStorageMocks.getAuth.mockReset();
    authStorageMocks.getPendingVerification.mockReset();
    authStorageMocks.setAuth.mockReset();
    authStorageMocks.setAuthRecoveryState.mockReset();
    authStorageMocks.setPendingVerification.mockReset();
    axiosMocks.instance.get.mockReset();
    axiosMocks.instance.post.mockReset();
  });

  it("moves hydration into pending-verification state when /auth/me denies the session", async () => {
    const auth = {
      token: "access-token",
      expiresAt: "2099-01-01T00:00:00.000Z",
      refreshToken: "refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "user-1",
        name: "Jane",
        email: "pending@example.com",
      },
    };
    authStorageMocks.getAuth.mockReturnValue(auth);
    authStorageMocks.getPendingVerification.mockReturnValue(null);
    axiosMocks.instance.get.mockRejectedValue(
      axiosError(403, "ACCOUNT_PENDING_VERIFICATION")
    );

    const { hydrateAuthSession } = await importAuthService();
    const result = await hydrateAuthSession();

    expect(authStorageMocks.clearAuth).toHaveBeenCalledTimes(1);
    expect(authStorageMocks.setPendingVerification).toHaveBeenCalledWith({
      email: "pending@example.com",
      state: "PENDING_VERIFICATION",
    });
    expect(authStorageMocks.setAuthRecoveryState).toHaveBeenCalledWith({
      reason: "PENDING_VERIFICATION",
      errorCode: "ACCOUNT_PENDING_VERIFICATION",
      email: "pending@example.com",
    });
    expect(result).toEqual({
      status: "pending-verification",
      pendingVerification: {
        email: "pending@example.com",
        state: "PENDING_VERIFICATION",
      },
    });
  });

  it("clears stale stored auth when refresh is rejected", async () => {
    const auth = {
      token: "access-token",
      expiresAt: "2000-01-01T00:00:00.000Z",
      refreshToken: "refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "user-1",
        name: "Jane",
        email: "stale@example.com",
      },
    };
    authStorageMocks.getAuth.mockReturnValue(auth);
    authStorageMocks.getPendingVerification.mockReturnValue(null);
    axiosMocks.instance.post.mockRejectedValue(axiosError(401, "REFRESH_TOKEN_INVALID"));

    const { refreshAuthSession } = await importAuthService();
    const result = await refreshAuthSession();

    expect(authStorageMocks.clearAuth).toHaveBeenCalledTimes(1);
    expect(authStorageMocks.setAuthRecoveryState).toHaveBeenCalledWith({
      reason: "SESSION_EXPIRED",
      errorCode: "REFRESH_TOKEN_INVALID",
      email: "stale@example.com",
    });
    expect(authStorageMocks.setPendingVerification).not.toHaveBeenCalled();
    expect(result).toBeNull();
  });

  it("keeps the current session when refresh is rate limited but access is still valid", async () => {
    const auth = {
      token: "access-token",
      expiresAt: "2099-01-01T00:00:00.000Z",
      refreshToken: "refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "user-1",
        name: "Jane",
        email: "stable@example.com",
      },
    };
    authStorageMocks.getAuth.mockReturnValue(auth);
    authStorageMocks.getPendingVerification.mockReturnValue(null);
    axiosMocks.instance.post.mockRejectedValue(axiosError(429, "REFRESH_RATE_LIMITED"));

    const { refreshAuthSession } = await importAuthService();
    const result = await refreshAuthSession();

    expect(authStorageMocks.clearAuth).not.toHaveBeenCalled();
    expect(authStorageMocks.setPendingVerification).not.toHaveBeenCalled();
    expect(result).toEqual(auth);
  });

  it("maps login auth rate limits to a rate-limited auth service error", async () => {
    axiosMocks.instance.post.mockRejectedValue(axiosError(429, "LOGIN_RATE_LIMITED"));

    const { AuthServiceError, login } = await importAuthService();

    await expect(login("User@Example.com", "secret123")).rejects.toEqual(
      new AuthServiceError("RATE_LIMITED", "Too many sign-in attempts. Please try again later.")
    );
    expect(axiosMocks.instance.post).toHaveBeenCalledWith("/auth", {
      email: "user@example.com",
      password: "secret123",
    });
  });

  it("hydrates the authenticated user by validating the returned token against /auth/me", async () => {
    axiosMocks.instance.post.mockResolvedValue({
      data: {
        accessToken: "access-token",
        accessTokenExpiresInSeconds: 900,
        refreshToken: "refresh-token",
        refreshTokenExpiresInSeconds: 3600,
        user: {
          id: "user-123",
          name: "Jane",
          email: "user@example.com",
        },
      },
    });
    axiosMocks.instance.get.mockResolvedValue({
      data: {
        id: "user-456",
        name: "Fresh Session",
        email: "fresh@example.com",
      },
    });

    const { login } = await importAuthService();
    const auth = await login("User@Example.com", "secret123");

    expect(auth.user).toEqual({
      id: "user-456",
      name: "Fresh Session",
      email: "fresh@example.com",
    });
    expect(auth.token).toBe("access-token");
    expect(auth.refreshToken).toBe("refresh-token");
    expect(axiosMocks.instance.get).toHaveBeenCalledWith("/auth/me", {
      headers: {
        Authorization: "Bearer access-token",
      },
    });
  });

  it("rejects login when the backend returns a token that does not authenticate /auth/me", async () => {
    axiosMocks.instance.post.mockResolvedValue({
      data: {
        accessToken: "access-token",
        accessTokenExpiresInSeconds: 900,
        refreshToken: "refresh-token",
        refreshTokenExpiresInSeconds: 3600,
        user: {
          id: "user-123",
          name: "Jane",
          email: "user@example.com",
        },
      },
    });
    axiosMocks.instance.get.mockRejectedValue(axiosError(401, "INVALID_TOKEN"));

    const { AuthServiceError, login } = await importAuthService();

    await expect(login("User@Example.com", "secret123")).rejects.toEqual(
      new AuthServiceError("INVALID_TOKEN", "Your session token is invalid or expired.")
    );
  });

  it("rejects login when the backend requires authentication during /auth/me hydration", async () => {
    axiosMocks.instance.post.mockResolvedValue({
      data: {
        accessToken: "access-token",
        accessTokenExpiresInSeconds: 900,
        refreshToken: "refresh-token",
        refreshTokenExpiresInSeconds: 3600,
        user: {
          id: "user-123",
          name: "Jane",
          email: "user@example.com",
        },
      },
    });
    axiosMocks.instance.get.mockRejectedValue(axiosError(401, "AUTHENTICATION_REQUIRED"));

    const { AuthServiceError, login } = await importAuthService();

    await expect(login("User@Example.com", "secret123")).rejects.toEqual(
      new AuthServiceError("AUTHENTICATION_REQUIRED", "Authentication required.")
    );
  });

  it("replaces the stored authenticated user with the backend refresh payload", async () => {
    authStorageMocks.getAuth.mockReturnValue({
      token: "old-access-token",
      expiresAt: "2000-01-01T00:00:00.000Z",
      refreshToken: "refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "stale-user",
        name: "Stale",
        email: "stale@example.com",
      },
    });
    authStorageMocks.getPendingVerification.mockReturnValue(null);
    axiosMocks.instance.post.mockResolvedValue({
      data: {
        accessToken: "new-access-token",
        accessTokenExpiresInSeconds: 900,
        refreshToken: "new-refresh-token",
        refreshTokenExpiresInSeconds: 3600,
        user: {
          id: "user-123",
          name: "Jane",
          email: "user@example.com",
        },
      },
    });
    authStorageMocks.getAuth.mockReturnValueOnce({
      token: "old-access-token",
      expiresAt: "2000-01-01T00:00:00.000Z",
      refreshToken: "refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "stale-user",
        name: "Stale",
        email: "stale@example.com",
      },
    });
    authStorageMocks.getAuth.mockReturnValueOnce({
      token: "new-access-token",
      expiresAt: "2099-01-01T00:00:00.000Z",
      refreshToken: "new-refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "user-123",
        name: "Jane",
        email: "user@example.com",
      },
    });

    const { refreshAuthSession } = await importAuthService();
    const auth = await refreshAuthSession();

    expect(authStorageMocks.setAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "new-access-token",
        refreshToken: "new-refresh-token",
        user: {
          id: "user-123",
          name: "Jane",
          email: "user@example.com",
        },
      })
    );
    expect(auth).toEqual({
      token: "new-access-token",
      expiresAt: "2099-01-01T00:00:00.000Z",
      refreshToken: "new-refresh-token",
      refreshExpiresAt: "2099-01-02T00:00:00.000Z",
      user: {
        id: "user-123",
        name: "Jane",
        email: "user@example.com",
      },
    });
  });
});
