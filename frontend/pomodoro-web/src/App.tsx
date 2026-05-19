import { AuthProvider } from "./components/auth/AuthProvider";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { LanguageSelector } from "./components/LanguageSelector";
import { AppShell } from "./components/navigation/AppShell";
import { NavigationHistoryTracker } from "./components/navigation/NavigationHistoryTracker";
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
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<AppShell />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/pomodoro/analytics"
              element={
                <ProtectedRoute>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/pomodoro/history" element={<PomodoroHistoryPage />} />
            <Route path="/pomodoro" element={<HomePage />} />
            <Route
              path="/gym"
              element={
                <ProtectedRoute>
                  <GymRoutes />
                </ProtectedRoute>
              }
            />
            <Route
              path="/gym/*"
              element={
                <ProtectedRoute>
                  <GymRoutes />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
