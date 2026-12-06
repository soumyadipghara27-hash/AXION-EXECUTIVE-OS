"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getSupabaseBrowser, supabaseConfigured } from "./supabase";
import { DEMO_ACCOUNT, LEGACY_DEMO_ACCOUNT } from "./demo";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  mode: "supabase" | "demo";
}

interface AuthResult {
  error?: string;
  message?: string;
  needsEmailConfirmation?: boolean;
}

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  signInDemo: () => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
}

const KEY = "a3.session.v1";
const AuthContext = createContext<AuthCtx | null>(null);

function setCookie(on: boolean, demoMode = false) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = on
    ? `a3_session=1; path=/; max-age=2592000; samesite=lax${secure}`
    : "a3_session=; path=/; max-age=0; samesite=lax";
  document.cookie = on && demoMode
    ? `axion_demo_mode=true; path=/; max-age=2592000; samesite=lax${secure}`
    : "axion_demo_mode=; path=/; max-age=0; samesite=lax";
}

function storeUser(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(KEY, JSON.stringify(user));
    else localStorage.removeItem(KEY);
  } catch {
    console.error("Unable to persist the local Axion auth session.");
  }
}

function userFromSession(sessionUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): AuthUser {
  const metadataName = sessionUser.user_metadata?.name;
  return {
    id: sessionUser.id,
    name: (typeof metadataName === "string" && metadataName) || sessionUser.email?.split("@")[0] || "You",
    email: sessionUser.email || "",
    mode: "supabase",
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const modeRef = useRef<AuthUser["mode"] | null>(null);
  const configured = supabaseConfigured();

  const persist = useCallback((nextUser: AuthUser | null) => {
    modeRef.current = nextUser?.mode ?? null;
    setUser(nextUser);
    storeUser(nextUser);
    setCookie(Boolean(nextUser), nextUser?.mode === "demo");
  }, []);

  useEffect(() => {
    let active = true;
    const sb = getSupabaseBrowser();

    const loadLocalUser = () => {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const storedUser = JSON.parse(raw) as AuthUser;
        if (storedUser.mode !== "demo" && storedUser.mode !== "supabase") return null;
        if (
          storedUser.mode === "demo" &&
          (storedUser.name === LEGACY_DEMO_ACCOUNT.name || storedUser.email === LEGACY_DEMO_ACCOUNT.email)
        ) {
          storeUser(DEMO_ACCOUNT);
          return DEMO_ACCOUNT;
        }
        return storedUser;
      } catch {
        console.error("Unable to read the local Axion auth session.");
        return null;
      }
    };

    const applySession = (sessionUser: Parameters<typeof userFromSession>[0] | null) => {
      if (!active) return;
      if (sessionUser) {
        const nextUser = userFromSession(sessionUser);
        modeRef.current = nextUser.mode;
        setUser(nextUser);
        storeUser(nextUser);
        setCookie(true);
      } else if (modeRef.current !== "demo") {
        modeRef.current = null;
        setUser(null);
        storeUser(null);
        setCookie(false);
      }
    };

    const subscription = sb?.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user ?? null);
    }).data.subscription;

    const boot = async () => {
      try {
        if (sb) {
          const { data, error } = await sb.auth.getSession();
          if (error) console.error("Unable to restore the Supabase auth session:", error.message);
          if (data.session?.user) {
            applySession(data.session.user);
          } else {
            const localUser = loadLocalUser();
            if (localUser?.mode === "demo") {
              modeRef.current = "demo";
              setUser(localUser);
              setCookie(true, true);
            } else {
              persist(null);
            }
          }
        } else {
          const localUser = loadLocalUser();
          if (localUser) {
            modeRef.current = localUser.mode;
            setUser(localUser);
            setCookie(true, localUser.mode === "demo");
          }
        }
      } catch (error) {
        console.error("Unable to initialize Axion authentication:", error);
      }
      if (active) setLoading(false);
    };

    void boot();
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [persist]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const sb = getSupabaseBrowser();
    if (!sb) {
      if (!email.includes("@")) return { error: "Enter a valid email address." };
      if (password.length < 6) return { error: "Password must be at least 6 characters." };
      persist({ id: "demo-user", name: email.split("@")[0].replace(/[._]/g, " "), email, mode: "demo" });
      return {};
    }

    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (!data.user) return { error: "Supabase did not return an authenticated user." };
      persist(userFromSession(data.user));
      return {};
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Unable to sign in." };
    }
  }, [persist]);

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<AuthResult> => {
    const sb = getSupabaseBrowser();
    if (!sb) {
      if (!email.includes("@")) return { error: "Enter a valid email address." };
      if (password.length < 6) return { error: "Password must be at least 6 characters." };
      persist({ id: "demo-user", name: name || email.split("@")[0], email, mode: "demo" });
      return {};
    }

    try {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
      if (error) return { error: error.message };
      if (data.session?.user) persist(userFromSession(data.session.user));
      return {
        needsEmailConfirmation: !data.session,
        message: !data.session ? "Check your email to confirm your account, then sign in." : undefined,
      };
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Unable to create the account." };
    }
  }, [persist]);

  const resetPassword = useCallback(async (email: string): Promise<AuthResult> => {
    const sb = getSupabaseBrowser();
    if (!sb) return { message: "Demo mode: password reset email is unavailable without Supabase configuration." };
    try {
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      return error
        ? { error: error.message }
        : { message: "If that address exists, a reset link is on its way." };
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Unable to request a password reset." };
    }
  }, []);

  const signInDemo = useCallback(async (): Promise<AuthResult> => {
    const sb = getSupabaseBrowser();
    if (sb) {
      try {
        const { error } = await sb.auth.signOut();
        if (error) return { error: `Unable to switch to demo mode: ${error.message}` };
      } catch (error) {
        return { error: error instanceof Error ? error.message : "Unable to switch to demo mode." };
      }
    }
    persist(DEMO_ACCOUNT);
    return {};
  }, [persist]);

  const signOut = useCallback(async (): Promise<AuthResult> => {
    const sb = getSupabaseBrowser();
    if (sb) {
      try {
        const { error } = await sb.auth.signOut();
        if (error) return { error: error.message };
      } catch (error) {
        return { error: error instanceof Error ? error.message : "Unable to sign out." };
      }
    }
    persist(null);
    return {};
  }, [persist]);

  return (
    <AuthContext.Provider
      value={{ user, loading, configured, signIn, signUp, resetPassword, signInDemo, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
