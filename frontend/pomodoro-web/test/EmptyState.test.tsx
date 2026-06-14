import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EmptyState } from "@/modules/gym/components/common/EmptyState";

const statePanelMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/state/StatePanel", () => ({
  StatePanel: (props: Record<string, unknown>) => {
    statePanelMock(props);
    return <div>{props.children as string}</div>;
  },
}));

describe("EmptyState", () => {
  beforeEach(() => {
    statePanelMock.mockReset();
  });

  it("renders through the shared state panel with the empty-state presentation defaults", () => {
    renderToStaticMarkup(
      <EmptyState title="Nothing here" body="Add a record to continue.">
        <button type="button">Back</button>
      </EmptyState>,
    );

    expect(statePanelMock).toHaveBeenCalledTimes(1);
    expect(statePanelMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Nothing here",
        body: "Add a record to continue.",
        tone: "empty",
        appearance: "light",
        align: "center",
      }),
    );

    const [{ children }] = statePanelMock.mock.calls[0] as [{ children: unknown }];
    expect(renderToStaticMarkup(<>{children}</>)).toContain(">Back<");
  });
});
