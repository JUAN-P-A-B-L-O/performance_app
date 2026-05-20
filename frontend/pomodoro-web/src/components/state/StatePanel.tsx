import { PropsWithChildren, ReactNode } from "react";
import styles from "./StatePanel.module.scss";

type StatePanelProps = PropsWithChildren<{
  status?: string;
  title: string;
  body?: string;
  actions?: ReactNode;
  tone?: "neutral" | "loading" | "empty" | "error" | "success";
  appearance?: "light" | "dark";
  align?: "left" | "center";
  className?: string;
}>;

export function StatePanel({
  status,
  title,
  body,
  actions,
  tone = "neutral",
  appearance = "light",
  align = "left",
  className = "",
  children,
}: StatePanelProps) {
  return (
    <section
      className={[
        styles.panel,
        styles[appearance],
        styles[tone],
        align === "center" ? styles.center : "",
        className,
      ].filter(Boolean).join(" ")}
    >
      <div className={styles.copy}>
        {status ? <span className={styles.status}>{status}</span> : null}
        <h2 className={styles.title}>{title}</h2>
        {body ? <p className={styles.body}>{body}</p> : null}
      </div>

      {children ? <div className={styles.content}>{children}</div> : null}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </section>
  );
}
