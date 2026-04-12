import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "../lib/api";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Student = {
  id: string;
  email: string;
  schoolName: string;
  firstName: string;
  lastName: string;
  mealPlanType: string;
  flexBalance: number;
  duoEnabled: boolean;
  status: string;
  onboardingCompleted: boolean;
  pinHash: string | null;
  sendingLimit: number | null;
  weeklyLimit: number | null;
  monthlyLimit: number | null;
  createdAt: string;
};

type AuthState =
  | { loading: true; student: null }
  | { loading: false; student: Student | null };

type AuthContextValue = AuthState & {
  /** Re-fetches /api/auth/me to refresh the auth state. */
  refresh: () => Promise<void>;
};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, student: null });

  const refresh = useCallback(async () => {
    const data = await api.get<{ student: Student | null }>("/api/auth/me");
    setState({ loading: false, student: data.student });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <AuthContext.Provider value={{ ...state, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }

  return ctx;
}
