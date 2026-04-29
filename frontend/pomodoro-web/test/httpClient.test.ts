import { AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authStorageMocks = vi.hoisted(() => ({
  clearAuth: vi.fn(),
  getAuth: vi.fn(),
}));

vi.mock("@/services/authStorage", () => authStorageMocks);

async function importHttpClient() {
  return import("@/api/httpClient");
}

describe("httpClient request interceptor", () => {
  beforeEach(() => {
    authStorageMocks.clearAuth.mockReset();
    authStorageMocks.getAuth.mockReset();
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
});
