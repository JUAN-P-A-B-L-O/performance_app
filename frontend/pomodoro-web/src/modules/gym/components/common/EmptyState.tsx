import { PropsWithChildren } from "react";
import { StatePanel } from "@/components/state/StatePanel";

type EmptyStateProps = PropsWithChildren<{ title: string; body?: string }>;

export function EmptyState({ title, body, children }: EmptyStateProps) {
  return (
    <StatePanel
      title={title}
      body={body}
      tone="empty"
      appearance="light"
      align="center"
    >
      {children}
    </StatePanel>
  );
}
