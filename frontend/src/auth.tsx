import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import * as Linking from "expo-linking";
import { Platform } from "react-native";
import { api, getToken, setToken } from "./api";

export type Role = "student" | "teacher" | "admin";

export interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  role: Role;
  department: string;
  college: string;
  institution_slug?: string;
  programme?: string;
  semester?: number;
  phone?: string;
  student_id?: string;
  employee_id?: string;
  bio?: string;
  xp?: number;
  level?: string;
  streak?: number;
  profile_complete?: boolean;
}

interface AuthCtx {
  user: User | null;
  loading: boolean;
  signIn: (sessionId: string) => Promise<{ profile_complete: boolean }>;
  signInDemo: (role: Role) => Promise<void>;
  completeProfile: (data: Partial<User>) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const tok = await getToken();
    if (!tok) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const r = await api<{ user: User }>("/auth/me");
      setUser(r.user);
    } catch {
      await setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Cold start + hot deep-link session_id handling (mobile Google OAuth fallback).
  useEffect(() => {
    const handleUrl = async (url: string | null) => {
      if (!url) return;
      const m = url.match(/[#?&]session_id=([^&]+)/);
      if (!m) return;
      try {
        const r = await api<{ session_token: string; user: User; profile_complete: boolean }>(
          "/auth/session",
          { method: "POST", body: JSON.stringify({ session_id: decodeURIComponent(m[1]) }) }
        );
        await setToken(r.session_token);
        setUser(r.user);
      } catch (e) {
        console.log("deep-link login failed", e);
      }
    };
    if (Platform.OS !== "web") {
      Linking.getInitialURL().then(handleUrl);
    }
    const sub = Linking.addEventListener("url", (ev) => handleUrl(ev.url));
    return () => sub.remove();
  }, []);

  const signIn: AuthCtx["signIn"] = async (session_id) => {
    const r = await api<{ session_token: string; user: User; profile_complete: boolean }>(
      "/auth/session",
      { method: "POST", body: JSON.stringify({ session_id }) }
    );
    await setToken(r.session_token);
    setUser(r.user);
    return { profile_complete: r.profile_complete };
  };

  const signInDemo: AuthCtx["signInDemo"] = async (role) => {
    // demo flow — hits backend to get an existing demo user without OAuth
    const demoTokenMap: Record<Role, string> = {
      student: "demo_token_student",
      teacher: "demo_token_teacher",
      admin: "demo_token_admin",
    };
    const demoEmailMap: Record<Role, string> = {
      student: "student@questpod.ai",
      teacher: "teacher@questpod.ai",
      admin: "admin@questpod.ai",
    };
    // Use dev-only demo login endpoint that returns a session for a preset demo user
    const r = await api<{ session_token: string; user: User }>("/auth/demo", {
      method: "POST",
      body: JSON.stringify({ email: demoEmailMap[role] }),
    });
    await setToken(r.session_token);
    setUser(r.user);
  };

  const completeProfile: AuthCtx["completeProfile"] = async (data) => {
    const r = await api<{ user: User }>("/auth/complete-profile", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setUser(r.user);
  };

  const signOut = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {}
    await setToken(null);
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, loading, signIn, signInDemo, completeProfile, signOut, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
