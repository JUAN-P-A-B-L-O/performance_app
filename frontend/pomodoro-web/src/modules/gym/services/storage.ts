import { getAuth } from "@/services/authStorage";

export function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(resolveStorageKey(key));
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error("Failed to read storage", error);
    return fallback;
  }
}

export function write<T>(key: string, value: T) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(resolveStorageKey(key), JSON.stringify(value));
  } catch (error) {
    console.error("Failed to write storage", error);
  }
}

export function ensureSeeded(seedFn: () => void) {
  if (typeof window === "undefined") {
    return;
  }
  const markerKey = resolveStorageKey("gym:seeded");
  const marker = window.localStorage.getItem(markerKey);
  if (!marker) {
    seedFn();
    window.localStorage.setItem(markerKey, "true");
  }
}

function resolveStorageKey(key: string) {
  if (!key.startsWith("gym:")) {
    return key;
  }

  const scope = getAuth()?.user.id || "anonymous";
  return `gym:${scope}:${key.slice(4)}`;
}
