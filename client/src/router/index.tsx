import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthErrorPage } from "../pages/AuthErrorPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DuoPage } from "../pages/DuoPage";
import { LoginPage } from "../pages/LoginPage";
import { OnboardingPage } from "../pages/OnboardingPage";
import { SendPage } from "../pages/SendPage";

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
    return null;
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
    return null;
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
    return null;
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
    return null;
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
        path="/send"
        element={
          <RequireAuth>
            <SendPage />
          </RequireAuth>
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

      <Route path="/auth/error" element={<AuthErrorPage />} />
    </Routes>
  );
}
