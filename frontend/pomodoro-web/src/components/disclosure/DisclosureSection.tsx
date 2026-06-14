import { useState, type ReactNode } from "react";
import styles from "./DisclosureSection.module.scss";

type DisclosureSectionProps = {
  title: string;
  hint: string;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  variant?: "light" | "dark";
  summaryAside?: ReactNode;
  className?: string;
  contentClassName?: string;
};

export function DisclosureSection({
  title,
  hint,
  children,
  open,
  defaultOpen = false,
  onToggle,
  variant = "light",
  summaryAside,
  className,
  contentClassName,
}: DisclosureSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  function handleToggle(nextOpen: boolean) {
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }

    onToggle?.(nextOpen);
  }

  return (
    <details
      className={[styles.root, styles[variant], className].filter(Boolean).join(" ")}
      open={isOpen}
      onToggle={(event) => handleToggle((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className={styles.summary}>
        <div className={styles.copy}>
          <div className={styles.titleRow}>
            <div className={styles.title}>{title}</div>
            {summaryAside ? <div className={styles.summaryAside}>{summaryAside}</div> : null}
          </div>
          <p className={styles.hint}>{hint}</p>
        </div>
        <span className={styles.indicator} aria-hidden="true">
          {isOpen ? "−" : "+"}
        </span>
      </summary>

      <div className={[styles.content, contentClassName].filter(Boolean).join(" ")}>{children}</div>
    </details>
  );
}
