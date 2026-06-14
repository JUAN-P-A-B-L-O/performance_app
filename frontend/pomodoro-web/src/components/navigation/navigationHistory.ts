import type { NavigationType } from "react-router-dom";

const STORAGE_KEY = "app.navigation.history";

export type StoredNavigationState = {
  entries: string[];
  index: number;
};

function isStoredNavigationState(value: unknown): value is StoredNavigationState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as StoredNavigationState;

  return (
    Array.isArray(candidate.entries) &&
    candidate.entries.every((entry) => typeof entry === "string") &&
    Number.isInteger(candidate.index)
  );
}

export function createNavigationState(locationKey: string): StoredNavigationState {
  return {
    entries: [locationKey],
    index: 0,
  };
}

export function resolveNavigationState(
  currentLocationKey: string,
  navigationType: NavigationType,
  previousState?: StoredNavigationState | null,
): StoredNavigationState {
  const fallbackState = createNavigationState(currentLocationKey);

  if (!isStoredNavigationState(previousState)) {
    return fallbackState;
  }

  if (previousState.entries.length === 0) {
    return fallbackState;
  }

  switch (navigationType) {
    case "PUSH": {
      const entries = previousState.entries.slice(0, previousState.index + 1);

      if (entries.at(-1) === currentLocationKey) {
        return {
          entries,
          index: entries.length - 1,
        };
      }

      entries.push(currentLocationKey);

      return {
        entries,
        index: entries.length - 1,
      };
    }
    case "REPLACE": {
      const entries = previousState.entries.slice();
      const currentIndex = Math.min(previousState.index, entries.length - 1);

      entries[currentIndex] = currentLocationKey;

      return {
        entries,
        index: currentIndex,
      };
    }
    case "POP":
    default: {
      const currentIndex = previousState.entries.lastIndexOf(currentLocationKey);

      if (currentIndex === -1) {
        return fallbackState;
      }

      return {
        entries: previousState.entries.slice(),
        index: currentIndex,
      };
    }
  }
}

export function canNavigateBack(navigationState: StoredNavigationState) {
  return navigationState.index > 0;
}

export function readNavigationState() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storedValue = window.sessionStorage.getItem(STORAGE_KEY);

    if (!storedValue) {
      return null;
    }

    const parsedValue = JSON.parse(storedValue) as unknown;

    return isStoredNavigationState(parsedValue) ? parsedValue : null;
  } catch {
    return null;
  }
}

export function writeNavigationState(navigationState: StoredNavigationState) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(navigationState));
  } catch {
    // Ignore storage write failures so navigation remains usable.
  }
}
