import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  canNavigateBack: vi.fn(),
  navigate: vi.fn(),
  readNavigationState: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mocks.navigate,
}));

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: () => "Back",
  }),
}));

vi.mock("@/components/navigation/navigationHistory", () => ({
  canNavigateBack: mocks.canNavigateBack,
  readNavigationState: mocks.readNavigationState,
}));

import { BackButton } from "@/components/navigation/BackButton";

function clickBackButton(fallbackTo = "/") {
  const element = BackButton({ fallbackTo }) as ReactElement<{
    onClick: () => void;
  }>;

  element.props.onClick();
}

describe("BackButton", () => {
  beforeEach(() => {
    mocks.canNavigateBack.mockReset();
    mocks.navigate.mockReset();
    mocks.readNavigationState.mockReset();
  });

  it("falls back when no stored navigation state is available", () => {
    mocks.readNavigationState.mockReturnValue(null);

    clickBackButton("/pomodoro");

    expect(mocks.canNavigateBack).not.toHaveBeenCalled();
    expect(mocks.navigate).toHaveBeenCalledWith("/pomodoro", { replace: true });
  });

  it("navigates back when the stored history still has an in-app entry", () => {
    const navigationState = {
      entries: ["home", "analytics"],
      index: 1,
    };

    mocks.readNavigationState.mockReturnValue(navigationState);
    mocks.canNavigateBack.mockReturnValue(true);

    clickBackButton("/pomodoro");

    expect(mocks.canNavigateBack).toHaveBeenCalledWith(navigationState);
    expect(mocks.navigate).toHaveBeenCalledWith(-1);
  });
});
