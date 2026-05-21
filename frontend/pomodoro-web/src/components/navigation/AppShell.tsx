import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { useI18n } from "@/i18n/useI18n";
import { BackButton } from "./BackButton";
import styles from "./AppShell.module.scss";

const HOME_PATHS = new Set(["/pomodoro", "/gym"]);

type AppShellProps = {
  navigationMode?: "public" | "private";
};

type ShellNavigationItem = {
  to: string;
  label: string;
  icon?: string;
  requiresAuth?: boolean;
};

function normalizePathname(pathname: string) {
  const normalized = pathname.replace(/\/+$/, "");

  return normalized === "" ? "/" : normalized;
}

function getPomodoroTitle(pathname: string, t: (key: string) => string) {
  if (pathname === "/pomodoro/history") {
    return t("pomodoro.header.history");
  }

  if (pathname === "/pomodoro/analytics") {
    return t("pomodoro.header.report");
  }

  return t("pomodoro.header.brand");
}

function getGymTitle(pathname: string, t: (key: string) => string) {
  if (pathname === "/gym") {
    return t("gym.nav.dashboard");
  }

  if (pathname.startsWith("/gym/workout/") || pathname.startsWith("/gym/workouts")) {
    return t("gym.nav.workouts");
  }

  if (pathname.startsWith("/gym/exercises")) {
    return t("gym.nav.exercises");
  }

  if (pathname.startsWith("/gym/nutrition")) {
    return t("gym.nav.nutrition");
  }

  if (pathname.startsWith("/gym/body")) {
    return t("gym.nav.body");
  }

  if (pathname.startsWith("/gym/recovery")) {
    return t("gym.nav.recovery");
  }

  if (pathname.startsWith("/gym/goals")) {
    return t("gym.nav.goals");
  }

  if (pathname.startsWith("/gym/programs")) {
    return t("gym.nav.programs");
  }

  if (pathname.startsWith("/gym/settings")) {
    return t("gym.nav.settings");
  }

  return t("gym.nav.analytics");
}

function getFallbackPath(pathname: string) {
  if (pathname.startsWith("/gym/")) {
    return "/gym";
  }

  if (pathname.startsWith("/pomodoro/")) {
    return "/pomodoro";
  }

  return "/";
}

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getNavigationTarget(item: ShellNavigationItem, isAuthenticated: boolean) {
  if (!item.requiresAuth || isAuthenticated) {
    return item.to;
  }

  return "/login";
}

function getNavigationState(item: ShellNavigationItem, isAuthenticated: boolean) {
  if (!item.requiresAuth || isAuthenticated) {
    return undefined;
  }

  return {
    reason: "login-required",
    redirectTo: item.to,
  };
}

export function AppShell({ navigationMode: _navigationMode = "private" }: AppShellProps) {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const pathname = normalizePathname(location.pathname);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const hasPrivateAccess = isAuthenticated;
  const isGymRoute = pathname.startsWith("/gym");
  const showBackButton = !HOME_PATHS.has(pathname);
  const bottomNavClassName = [
    styles.bottomNav,
    !isGymRoute && !hasPrivateAccess ? styles.compactBottomNav : "",
  ]
    .filter(Boolean)
    .join(" ");
  const shellClassName = [
    styles.shell,
    showBackButton ? styles.withBack : "",
    isGymRoute ? styles.gymShell : styles.pomodoroShell,
  ]
    .filter(Boolean)
    .join(" ");
  const title = isGymRoute ? getGymTitle(pathname, t) : getPomodoroTitle(pathname, t);
  const topLink: ShellNavigationItem = isGymRoute
    ? { to: "/pomodoro", label: t("shell.pomodoro") }
    : {
        to: "/gym",
        label: t("shell.gym"),
        requiresAuth: true,
      };
  const bottomNavItems: ShellNavigationItem[] = isGymRoute
    ? [
        { to: "/gym", label: t("gym.nav.dashboard"), icon: "dashboard" },
        { to: "/gym/workouts", label: t("gym.nav.workouts"), icon: "workouts" },
        { to: "/gym/exercises", label: t("gym.nav.exercises"), icon: "exercises" },
        { to: "/gym/analytics", label: t("gym.nav.analytics"), icon: "analytics" },
      ]
    : [
        { to: "/pomodoro", label: t("shell.nav.timer"), icon: "timer" },
        { to: "/pomodoro/history", label: t("pomodoro.header.history"), icon: "history" },
        { to: "/pomodoro/analytics", label: t("pomodoro.header.report"), icon: "analytics" },
        { to: "/gym", label: t("shell.gym"), icon: "module", requiresAuth: true },
      ];
  const menuItems: ShellNavigationItem[] = isGymRoute
    ? [
        { to: "/gym/nutrition", label: t("gym.nav.nutrition") },
        { to: "/gym/body", label: t("gym.nav.body") },
        { to: "/gym/recovery", label: t("gym.nav.recovery") },
        { to: "/gym/goals", label: t("gym.nav.goals") },
        { to: "/gym/programs", label: t("gym.nav.programs") },
        { to: "/gym/settings", label: t("gym.nav.settings") },
      ]
    : [
        { to: "/pomodoro/history", label: t("pomodoro.header.history") },
        { to: "/pomodoro/analytics", label: t("pomodoro.header.report") },
        {
          to: "/gym",
          label: t("gym.nav.dashboard"),
          requiresAuth: true,
        },
        {
          to: "/gym/workouts",
          label: t("gym.nav.workouts"),
          requiresAuth: true,
        },
        {
          to: "/gym/exercises",
          label: t("gym.nav.exercises"),
          requiresAuth: true,
        },
        {
          to: "/gym/nutrition",
          label: t("gym.nav.nutrition"),
          requiresAuth: true,
        },
        {
          to: "/gym/body",
          label: t("gym.nav.body"),
          requiresAuth: true,
        },
        {
          to: "/gym/recovery",
          label: t("gym.nav.recovery"),
          requiresAuth: true,
        },
        {
          to: "/gym/goals",
          label: t("gym.nav.goals"),
          requiresAuth: true,
        },
        {
          to: "/gym/programs",
          label: t("gym.nav.programs"),
          requiresAuth: true,
        },
        {
          to: "/signup",
          label: t("signup.title"),
        },
        ...(hasPrivateAccess
          ? [
              {
                to: "/",
                label: t("pomodoro.header.account"),
              },
            ]
          : [
              {
                to: "/login",
                label: t("pomodoro.header.signIn"),
              },
            ]),
      ];
  const isMoreActive = isGymRoute
    ? menuItems.some((item) => isRouteActive(pathname, item.to))
    : false;

  useEffect(() => {
    setIsMoreMenuOpen(false);
  }, [pathname]);

  return (
    <div className={shellClassName}>
      <header className={styles.header}>
        <div className={styles.headerRow}>
          <div className={styles.leading}>
            {showBackButton ? (
              <div className={styles.backButton}>
                <BackButton fallbackTo={getFallbackPath(pathname)} />
              </div>
            ) : null}
            <div className={styles.headerCopy}>
              <span className={styles.eyebrow}>
                {isGymRoute ? t("shell.gym") : t("shell.pomodoro")}
              </span>
              <h1 className={styles.title}>{title}</h1>
            </div>
          </div>

          <div className={styles.headerActions}>
            <Link
              className={`${styles.switchLink} ${topLink.requiresAuth && !hasPrivateAccess ? styles.lockedLink : ""}`}
              to={getNavigationTarget(topLink, hasPrivateAccess)}
              state={getNavigationState(topLink, hasPrivateAccess)}
              aria-disabled={topLink.requiresAuth && !hasPrivateAccess}
            >
              {topLink.label}
              {topLink.requiresAuth && !hasPrivateAccess ? (
                <span className={styles.inlineLock}>{t("common.locked")}</span>
              ) : null}
            </Link>
            <button
              type="button"
              className={styles.menuButton}
              aria-expanded={isMoreMenuOpen}
              aria-haspopup="menu"
              aria-label={t("shell.more")}
              onClick={() => setIsMoreMenuOpen((current) => !current)}
            >
              <span aria-hidden="true">•••</span>
              <span>{t("shell.more")}</span>
            </button>
          </div>
        </div>

        {isMoreMenuOpen ? (
          <div className={styles.menuPanel} role="menu">
            {menuItems.map((item) => (
              <Link
                key={item.to}
                className={`${styles.menuItem} ${item.requiresAuth && !hasPrivateAccess ? styles.lockedLink : ""}`}
                to={getNavigationTarget(item, hasPrivateAccess)}
                state={getNavigationState(item, hasPrivateAccess)}
                role="menuitem"
                aria-disabled={item.requiresAuth && !hasPrivateAccess}
              >
                {item.label}
                {item.requiresAuth && !hasPrivateAccess ? (
                  <span className={styles.menuMeta}>{t("shell.loginRequiredShort")}</span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      <div className={styles.content}>
        <main className={styles.mainContent}>
          <Outlet />
        </main>
      </div>

      <nav className={bottomNavClassName} aria-label={t("shell.primaryNavigation")}>
        {bottomNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={getNavigationTarget(item, hasPrivateAccess)}
            state={getNavigationState(item, hasPrivateAccess)}
            aria-disabled={item.requiresAuth && !hasPrivateAccess}
            className={({ isActive }) =>
              [
                styles.navItem,
                isActive || isRouteActive(pathname, item.to) ? styles.navItemActive : "",
                item.requiresAuth && !hasPrivateAccess ? styles.lockedNavItem : "",
              ]
                .filter(Boolean)
                .join(" ")
            }
          >
            <span className={styles.navIcon} aria-hidden="true">
              <ShellIcon name={item.icon ?? "module"} />
            </span>
            <span>{item.label}</span>
            {item.requiresAuth && !hasPrivateAccess ? (
              <span className={styles.navMeta}>{t("common.locked")}</span>
            ) : null}
          </NavLink>
        ))}

        {isGymRoute ? (
          <button
            type="button"
            className={isMoreActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem}
            aria-expanded={isMoreMenuOpen}
            onClick={() => setIsMoreMenuOpen((current) => !current)}
          >
            <span className={styles.navIcon} aria-hidden="true">
              <ShellIcon name="more" />
            </span>
            <span>{t("shell.more")}</span>
          </button>
        ) : null}
      </nav>
    </div>
  );
}

function ShellIcon({ name }: { name: string }) {
  switch (name) {
    case "dashboard":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" fill="currentColor" />
        </svg>
      );
    case "workouts":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M4 10h2V8h2v8H6v-2H4zm12 0h2V8h2v8h-2v-2h-2zm-7 1h6v2H9z"
            fill="currentColor"
          />
        </svg>
      );
    case "exercises":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M6.5 5 4 7.5l3 3L9.5 8zm8 8L12 15.5l3 3 2.5-2.5zM9 7l8 8-2 2-8-8z"
            fill="currentColor"
          />
        </svg>
      );
    case "history":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M12 6v6l4 2M6.6 8H3V4.4M4 12a8 8 0 1 0 2.3-5.7L3 9.6"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
      );
    case "account":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.33 0-6 1.79-6 4v1h12v-1c0-2.21-2.67-4-6-4Z"
            fill="currentColor"
          />
        </svg>
      );
    case "analytics":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M5 19V9m7 10V5m7 14v-7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case "module":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M5 7.5 12 4l7 3.5-7 3.5zm0 4.5L12 8.5l7 3.5M5 12l7 3.5 7-3.5M5 16.5 12 20l7-3.5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.7"
          />
        </svg>
      );
    case "more":
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M6 12h.01M12 12h.01M18 12h.01" fill="none" stroke="currentColor" strokeWidth="2.4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" focusable="false">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
  }
}
