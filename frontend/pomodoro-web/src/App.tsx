import { AuthProvider } from "./components/auth/AuthProvider";
import { AuthRecoveryBanner } from "./components/auth/AuthRecoveryBanner";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { PublicOnlyRoute } from "./components/auth/PublicOnlyRoute";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { LanguageSelector } from "./components/LanguageSelector";
import { AppShell } from "./components/navigation/AppShell";
import { NavigationHistoryTracker } from "./components/navigation/NavigationHistoryTracker";
import { PublicAuthShell } from "./components/navigation/PublicAuthShell";
import { GymRoutes } from "./modules/gym";
import { AnalyticsPage } from "./pages/analytics/AnalyticsPage";
import { HomePage } from "./pages/home/HomePage";
import { PomodoroHistoryPage } from "./pages/history/PomodoroHistoryPage";
import { LandingPage } from "./pages/landing/LandingPage";
import { LoginPage } from "./pages/login/LoginPage";
import { SignupPage } from "./pages/signup/SignupPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <LanguageSelector />
        <NavigationHistoryTracker />
        <AuthRecoveryBanner />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<PublicAuthShell />}>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <PublicOnlyRoute>
                  <SignupPage />
                </PublicOnlyRoute>
              }
            />
          </Route>
          <Route element={<AppShell navigationMode="public" />}>
            <Route path="/pomodoro/history" element={<PomodoroHistoryPage />} />
            <Route path="/pomodoro/analytics" element={<AnalyticsPage />} />
            <Route path="/pomodoro" element={<HomePage />} />
          </Route>
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route
              path="/gym"
              element={<GymRoutes />}
            />
            <Route
              path="/gym/*"
              element={<GymRoutes />}
            />
          </Route>
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
