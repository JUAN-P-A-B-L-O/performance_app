import { AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authStorageMocks = vi.hoisted(() => ({
  clearAuth: vi.fn(),
  getAuth: vi.fn(),
}));

const authServiceMocks = vi.hoisted(() => ({
  ensureValidAccessToken: vi.fn(async () => null),
  handleRejectedSessionError: vi.fn(),
}));

vi.mock("@/services/authStorage", () => authStorageMocks);
vi.mock("@/services/authService", () => authServiceMocks);

async function importHttpClient() {
  return import("@/api/httpClient");
}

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

describe("httpClient request interceptor", () => {
  beforeEach(() => {
    authStorageMocks.clearAuth.mockReset();
    authStorageMocks.getAuth.mockReset();
    authServiceMocks.ensureValidAccessToken.mockReset();
    authServiceMocks.handleRejectedSessionError.mockReset();
    authServiceMocks.ensureValidAccessToken.mockResolvedValue(null);
    vi.resetModules();
  });

  it("adds the bearer token when axios provides AxiosHeaders", async () => {
    authStorageMocks.getAuth.mockReturnValue({
      token: "valid-token",
      user: {
        id: "user-1",
        name: "Jane",
        email: "jane@example.com",
      },
      expiresAt: "2099-01-01T00:00:00.000Z",
    });

    const { http } = await importHttpClient();

    let requestHeaders: AxiosHeaders | undefined;

    await http.get("/pomodoros/start", {
      adapter: async (config) => {
        requestHeaders = config.headers as AxiosHeaders;

        return {
          config,
          data: {},
          headers: {},
          status: 200,
          statusText: "OK",
        };
      },
      headers: new AxiosHeaders({
        "Content-Type": "application/json",
      }),
    });

    expect(requestHeaders).toBeInstanceOf(AxiosHeaders);
    expect(requestHeaders?.get("Authorization")).toBe("Bearer valid-token");
  });

  it("removes stale authorization headers when no token is stored", async () => {
    authStorageMocks.getAuth.mockReturnValue(null);

    const { http } = await importHttpClient();

    let requestHeaders: AxiosHeaders | undefined;

    await http.get("/pomodoros/start", {
      adapter: async (config) => {
        requestHeaders = config.headers as AxiosHeaders;

        return {
          config,
          data: {},
          headers: {},
          status: 200,
          statusText: "OK",
        };
      },
      headers: {
        Authorization: "Bearer stale-token",
        "Content-Type": "application/json",
      },
    });

    expect(requestHeaders).toBeInstanceOf(AxiosHeaders);
    expect(requestHeaders?.has("Authorization")).toBe(false);
    expect(requestHeaders?.get("Content-Type")).toBe("application/json");
  });

  it("handles pending-verification 403 responses with the stored user email", async () => {
    authStorageMocks.getAuth.mockReturnValue({
      token: "valid-token",
      refreshToken: "refresh-token",
      user: {
        id: "user-1",
        name: "Jane",
        email: "pending@example.com",
      },
      expiresAt: "2099-01-01T00:00:00.000Z",
    });

    const { http } = await importHttpClient();
    const error = axiosError(403, "ACCOUNT_PENDING_VERIFICATION");

    await expect(
      http.get("/auth/me", {
        adapter: async () => {
          throw error;
        },
      })
    ).rejects.toBe(error);

    expect(authServiceMocks.handleRejectedSessionError).toHaveBeenCalledWith(
      error,
      "pending@example.com",
      { reason: "SESSION_EXPIRED" }
    );
    expect(authStorageMocks.clearAuth).not.toHaveBeenCalled();
  });

  it("handles unauthenticated 401 responses even when no stored email is available", async () => {
    authStorageMocks.getAuth.mockReturnValue(null);

    const { http } = await importHttpClient();
    const error = axiosError(401, "AUTHENTICATION_REQUIRED");

    await expect(
      http.get("/pomodoros/start", {
        adapter: async () => {
          throw error;
        },
      })
    ).rejects.toBe(error);

    expect(authServiceMocks.handleRejectedSessionError).toHaveBeenCalledWith(
      error,
      undefined,
      { reason: "SESSION_EXPIRED" }
    );
    expect(authStorageMocks.clearAuth).not.toHaveBeenCalled();
  });
});
