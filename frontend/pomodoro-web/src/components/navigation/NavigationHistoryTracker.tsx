import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import {
  readNavigationState,
  resolveNavigationState,
  writeNavigationState,
} from "./navigationHistory";

export function NavigationHistoryTracker() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    const nextNavigationState = resolveNavigationState(
      location.key,
      navigationType,
      readNavigationState(),
    );

    writeNavigationState(nextNavigationState);
  }, [location.key, navigationType]);

  return null;
}
