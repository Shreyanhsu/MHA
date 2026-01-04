import { createContext, useContext, useState } from "react";
import { login as loginApi, getCurrentUser } from "@/services/auth.service";
import { setAuthToken } from "@/lib/api";

/* ================= TYPES ================= */

type User = {
  id?: string;
  email: string;
  full_name?: string;
  isDemo?: boolean;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => void;
};

/* ================= CONTEXT ================= */

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/* ================= PROVIDER ================= */

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /* ---------- REAL LOGIN ---------- */
  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const data = await loginApi(email, password);

      setAccessToken(data.access_token);
      setAuthToken(data.access_token);

      const me = await getCurrentUser();
      setUser(me);
    } finally {
      setLoading(false);
    }
  };

  /* ---------- DEMO LOGIN (FRONTEND ONLY) ---------- */
  const loginDemo = async () => {
    setUser({
      email: "demo@student.mha",
      full_name: "Demo Student",
      isDemo: true,
    });
  };

  /* ---------- LOGOUT ---------- */
  const logout = () => {
    setUser(null);
    setAccessToken(null);
    setAuthToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/* ================= HOOK ================= */

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
