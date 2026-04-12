import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LoadingScreen } from "../components/ui/LoadingScreen";
import { ActivityPage } from "../pages/ActivityPage";
import { AuthErrorPage } from "../pages/AuthErrorPage";
import { ChangePinPage } from "../pages/ChangePinPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DuoPage } from "../pages/DuoPage";
import { InsightsPage } from "../pages/InsightsPage";
import { LoginPage } from "../pages/LoginPage";
import { OnboardingPage } from "../pages/OnboardingPage";
import { ProfilePage } from "../pages/ProfilePage";
import { RequestPage } from "../pages/RequestPage";
import { SendPage } from "../pages/SendPage";
import { SpendingLimitPage } from "../pages/SpendingLimitPage";

// ---------------------------------------------------------------------------
// Route guards
// ---------------------------------------------------------------------------

/**
 * Redirects unauthenticated users to /login.
 * If onboarding is not complete, redirects to /onboarding.
 */
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { loading, student } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!student) {
    return <Navigate to="/login" replace />;
  }

  if (!student.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

/**
 * Redirects authenticated + onboarded users away from public-only pages
 * (login, duo).
 */
function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { loading, student } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (student) {
    return (
      <Navigate
        to={student.onboardingCompleted ? "/dashboard" : "/onboarding"}
        replace
      />
    );
  }

  return <>{children}</>;
}

/**
 * Requires a valid session but does NOT require onboarding completion.
 * Used for the /onboarding route itself.
 */
function RequireSession({ children }: { children: React.ReactNode }) {
  const { loading, student } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!student) {
    return <Navigate to="/login" replace />;
  }

  if (student.onboardingCompleted) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Root redirect — mirrors the Next.js app/page.tsx behavior
// ---------------------------------------------------------------------------

function RootRedirect() {
  const { loading, student } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!student) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={student.onboardingCompleted ? "/dashboard" : "/onboarding"}
      replace
    />
  );
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route
        path="/login"
        element={
          <RedirectIfAuthed>
            <LoginPage />
          </RedirectIfAuthed>
        }
      />

      <Route
        path="/duo"
        element={
          <RedirectIfAuthed>
            <DuoPage />
          </RedirectIfAuthed>
        }
      />

      <Route
        path="/onboarding"
        element={
          <RequireSession>
            <OnboardingPage />
          </RequireSession>
        }
      />

      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <DashboardPage />
          </RequireAuth>
        }
      />

      <Route
        path="/send"
        element={
          <RequireAuth>
            <SendPage />
          </RequireAuth>
        }
      />

      <Route
        path="/request"
        element={
          <RequireAuth>
            <RequestPage />
          </RequireAuth>
        }
      />

      <Route
        path="/activity"
        element={
          <RequireAuth>
            <ActivityPage />
          </RequireAuth>
        }
      />

      <Route
        path="/profile"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />

      <Route
        path="/insights"
        element={
          <RequireAuth>
            <InsightsPage />
          </RequireAuth>
        }
      />

      <Route
        path="/change-pin"
        element={
          <RequireAuth>
            <ChangePinPage />
          </RequireAuth>
        }
      />

      <Route
        path="/spending-limit"
        element={
          <RequireAuth>
            <SpendingLimitPage />
          </RequireAuth>
        }
      />

      <Route path="/auth/error" element={<AuthErrorPage />} />
    </Routes>
  );
}
