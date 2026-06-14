import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const originalWindow = globalThis.window;

function createStorage(initialEntries: Record<string, string> = {}) {
  const store = new Map(Object.entries(initialEntries));

  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

describe("authStorage redirect persistence", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
      return;
    }

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
      writable: true,
    });
  });

  it("stores a normalized in-app redirect in session storage", async () => {
    const sessionStorage = createStorage();

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        sessionStorage,
      },
      writable: true,
    });

    const {
      AUTH_REDIRECT_AFTER_LOGIN_KEY,
      getRedirectAfterLogin,
      setRedirectAfterLogin,
    } = await import("@/services/authStorage");

    setRedirectAfterLogin("/gym/workouts?plan=pull#today");

    expect(sessionStorage.setItem).toHaveBeenCalledWith(
      AUTH_REDIRECT_AFTER_LOGIN_KEY,
      "/gym/workouts?plan=pull#today",
    );
    expect(getRedirectAfterLogin()).toBe("/gym/workouts?plan=pull#today");
  });

  it("clears stored redirects that point back to auth screens", async () => {
    const sessionStorage = createStorage({
      "auth.redirectAfterLogin": "/gym",
    });

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        sessionStorage,
      },
      writable: true,
    });

    const {
      AUTH_REDIRECT_AFTER_LOGIN_KEY,
      getRedirectAfterLogin,
      setRedirectAfterLogin,
    } = await import("@/services/authStorage");

    setRedirectAfterLogin("/login?next=/gym");

    expect(sessionStorage.removeItem).toHaveBeenCalledWith(AUTH_REDIRECT_AFTER_LOGIN_KEY);
    expect(getRedirectAfterLogin()).toBeNull();
  });

  it("consumes the stored redirect once and removes it from session storage", async () => {
    const sessionStorage = createStorage({
      "auth.redirectAfterLogin": "/gym/workouts/today",
    });

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        sessionStorage,
      },
      writable: true,
    });

    const {
      AUTH_REDIRECT_AFTER_LOGIN_KEY,
      consumeRedirectAfterLogin,
      getRedirectAfterLogin,
    } = await import("@/services/authStorage");

    expect(consumeRedirectAfterLogin()).toBe("/gym/workouts/today");
    expect(sessionStorage.removeItem).toHaveBeenCalledWith(AUTH_REDIRECT_AFTER_LOGIN_KEY);
    expect(getRedirectAfterLogin()).toBeNull();
  });
});
