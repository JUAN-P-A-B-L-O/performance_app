const trackerMocks = vi.hoisted(() => ({
  readNavigationState: vi.fn(),
  resolveNavigationState: vi.fn(),
  writeNavigationState: vi.fn(),
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");

  return {
    ...actual,
    useEffect: (effect: () => void) => {
      effect();
    },
  };
});

vi.mock("react-router-dom", () => ({
  useLocation: () => ({ key: "analytics-entry" }),
  useNavigationType: () => "PUSH",
}));

vi.mock("@/components/navigation/navigationHistory", () => ({
  readNavigationState: trackerMocks.readNavigationState,
  resolveNavigationState: trackerMocks.resolveNavigationState,
  writeNavigationState: trackerMocks.writeNavigationState,
}));

import { beforeEach, describe, expect, it, vi } from "vitest";
import { NavigationHistoryTracker } from "@/components/navigation/NavigationHistoryTracker";

describe("NavigationHistoryTracker", () => {
  beforeEach(() => {
    trackerMocks.readNavigationState.mockReset();
    trackerMocks.resolveNavigationState.mockReset();
    trackerMocks.writeNavigationState.mockReset();
  });

  it("persists the resolved navigation state for each routed location", () => {
    const previousState = {
      entries: ["pomodoro-home"],
      index: 0,
    };
    const resolvedState = {
      entries: ["pomodoro-home", "analytics-entry"],
      index: 1,
    };

    trackerMocks.readNavigationState.mockReturnValue(previousState);
    trackerMocks.resolveNavigationState.mockReturnValue(resolvedState);

    expect(NavigationHistoryTracker()).toBeNull();
    expect(trackerMocks.readNavigationState).toHaveBeenCalledTimes(1);
    expect(trackerMocks.resolveNavigationState).toHaveBeenCalledWith(
      "analytics-entry",
      "PUSH",
      previousState,
    );
    expect(trackerMocks.writeNavigationState).toHaveBeenCalledWith(resolvedState);
  });
});
