import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiRequest } from "../api/client";
import type { User } from "../types/auth";

const tokenKey = "auth_token";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<void>;
  login(email: string, password: string): Promise<void>;
  logout(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(tokenKey)),
  );

  useEffect(() => {
    const token = localStorage.getItem(tokenKey);
    if (!token) return;

    apiRequest<{ data: { user: User } }>("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((result) => setUser(result.data.user))
      .catch(() => localStorage.removeItem(tokenKey))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const clearExpiredSession = () => {
      localStorage.removeItem(tokenKey);
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("tixora:unauthorized", clearExpiredSession);
    return () =>
      window.removeEventListener("tixora:unauthorized", clearExpiredSession);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    async function establishSession(path: string, body: unknown) {
      const result = await apiRequest<{
        data: { user: User; token: string };
      }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      localStorage.setItem(tokenKey, result.data.token);
      setUser(result.data.user);
    }

    return {
      user,
      loading,
      register(input) {
        return establishSession("/auth/register", input);
      },
      login(email, password) {
        return establishSession("/auth/login", { email, password });
      },
      logout() {
        localStorage.removeItem(tokenKey);
        setUser(null);
      },
    };
  }, [loading, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
