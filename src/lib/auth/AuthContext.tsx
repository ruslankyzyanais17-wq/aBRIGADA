"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { UserProfile } from "@/types/document";

interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  position?: string;
  organization?: string;
  bin?: string;
  phone?: string;
  city?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  register: (input: RegisterInput) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        "fullName" | "position" | "organization" | "bin" | "phone" | "city"
      >
    >
  ) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  login: async () => ({}),
  register: async () => ({}),
  logout: async () => {},
  updateProfile: async () => ({}),
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: UserProfile | null };
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok) {
        return { error: data.error || "Ошибка входа" };
      }
      setUser(data.user ?? null);
      return {};
    } catch {
      return { error: "Ошибка соединения с сервером" };
    }
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as {
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok) {
        return { error: data.error || "Ошибка регистрации" };
      }
      setUser(data.user ?? null);
      return {};
    } catch {
      return { error: "Ошибка соединения с сервером" };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          "fullName" | "position" | "organization" | "bin" | "phone" | "city"
        >
      >
    ) => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = (await res.json()) as {
          user?: UserProfile;
          error?: string;
        };
        if (!res.ok) {
          return { error: data.error || "Ошибка сохранения профиля" };
        }
        if (data.user) setUser(data.user);
        return {};
      } catch {
        return { error: "Ошибка соединения с сервером" };
      }
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      refreshUser,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, loading, refreshUser, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
