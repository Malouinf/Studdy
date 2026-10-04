import React, { createContext, useContext, useEffect, useState } from "react";
import { AppState, Linking, Platform } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./client";
const Context = createContext<{
  session: Session | null;
  ready: boolean;
  recovery: boolean;
  finishRecovery: () => void;
  error: string;
  signOut: () => Promise<void>;
}>({
  session: null,
  ready: false,
  recovery: false,
  finishRecovery: () => {},
  error: "",
  signOut: async () => {},
});
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    const client = supabase;
    let active = true;
    let revision = 0;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, next) => {
      revision++;
      if (active) {
        setSession(next);
        setReady(true);
        if (event === "PASSWORD_RECOVERY") setRecovery(true);
        if (event === "SIGNED_OUT") setRecovery(false);
      }
    });
    const initialRevision = revision;
    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (active && revision === initialRevision) {
          setSession(data.session);
          if (error) setError("La session n’a pas pu être restaurée.");
          setReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setError("Connexion indisponible. Réessaie.");
          setReady(true);
        }
      });
    async function callback(url: string) {
      if (!url.startsWith("oemp://auth/callback")) return;
      try {
        const parsed = new URL(url);
        const code = parsed.searchParams.get("code");
        if (code) {
          const { error } = await client.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }
      } catch {
        if (active) setError("Ce lien est expiré ou a déjà été utilisé.");
      }
    }
    const link = Linking.addEventListener(
      "url",
      ({ url }) => void callback(url),
    );
    if (Platform.OS !== "web")
      void Linking.getInitialURL().then((url) => {
        if (url) void callback(url);
      });
    const app = AppState.addEventListener("change", (state) => {
      if (Platform.OS !== "web") {
        if (state === "active") client.auth.startAutoRefresh();
        else client.auth.stopAutoRefresh();
      }
    });
    if (Platform.OS !== "web" && AppState.currentState === "active")
      client.auth.startAutoRefresh();
    return () => {
      active = false;
      subscription.unsubscribe();
      link.remove();
      app.remove();
      if (Platform.OS !== "web") client.auth.stopAutoRefresh();
    };
  }, []);
  return (
    <Context.Provider
      value={{
        session,
        ready,
        recovery,
        error,
        finishRecovery: () => setRecovery(false),
        signOut: async () => {
          if (!supabase) return;
          const { error } = await supabase.auth.signOut({ scope: "local" });
          if (error) throw error;
          setSession(null);
          setRecovery(false);
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useAuth = () => useContext(Context);
