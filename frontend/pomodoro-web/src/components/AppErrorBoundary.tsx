import { Component, ErrorInfo, ReactNode } from "react";
import { I18nContext, type I18nContextValue } from "@/i18n/I18nProvider";

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<Props, State> {
  public static contextType = I18nContext;
  public state: State = { hasError: false };
  declare context: I18nContextValue | null;

  public static getDerivedStateFromError() {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Unhandled render error", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const t = this.context?.t;
      return (
        <main style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
          <h1>{t ? t("errorBoundary.title") : "Something went wrong"}</h1>
          <p>
            {t
              ? t("errorBoundary.body")
              : "Refresh the page. If this keeps happening, check the browser console."}
          </p>
        </main>
      );
    }

    return this.props.children;
  }
}
