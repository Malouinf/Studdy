import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { supabase } from "../auth/client";
import { useStore } from "../store";
import type { Person } from "../domain/types";
export type SocialPerson = {
  id: string;
  username: string;
  name: string;
  friendship: Person["friendship"];
  incoming: boolean;
};
type Snapshot = {
  profile: { username: string; name: string } | null;
  people: SocialPerson[];
  blocked: SocialPerson[];
};
export function asPerson(p: SocialPerson): Person {
  return {
    ...p,
    initials: p.name.slice(0, 2).toUpperCase(),
    color: "#FFF275",
    level: "Première",
    className: `@${p.username}`,
    bio: "",
  };
}
export async function socialCall<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  if (!supabase) throw new Error("Connexion indisponible.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const { data, error } = await supabase
      .rpc("oemp_social", { action, payload })
      .abortSignal(controller.signal);
    if (error) throw new Error(error.message || "Connexion indisponible.");
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}
const Context = createContext<{
  data: Snapshot;
  error: string;
  loading: boolean;
  busy: boolean;
  refresh: () => Promise<void>;
  act: (action: string, payload?: Record<string, unknown>) => Promise<void>;
} | null>(null);
export function SocialProvider({ children }: { children: React.ReactNode }) {
  const { update, ready } = useStore();
  const [data, setData] = useState<Snapshot>({
    profile: null,
    people: [],
    blocked: [],
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const revision = useRef(0);
  const changing = useRef(false);
  const reading = useRef(false);
  function apply(next: Snapshot) {
    setData(next);
    setError("");
    update((s) => ({
      ...s,
      people: [
        ...next.people.map(asPerson),
        ...next.blocked.map((p) =>
          asPerson({ ...p, friendship: "none", incoming: false }),
        ),
      ],
      blocked: next.blocked.map((p) => p.id),
      ...(next.profile ? { name: next.profile.name } : {}),
    }));
  }
  async function refresh() {
    if (reading.current || changing.current) return;
    reading.current = true;
    const rev = revision.current;
    try {
      const next = await socialCall<Snapshot>("snapshot");
      if (alive.current && rev === revision.current) apply(next);
    } catch {
      if (alive.current && rev === revision.current) {
        setError("Amis indisponibles. Vérifie ta connexion puis réessaie.");
        update((s) => ({
          ...s,
          people: s.people.map((p) => ({ ...p, friendship: "none" })),
        }));
      }
    } finally {
      reading.current = false;
      if (alive.current) setLoading(false);
    }
  }
  async function act(action: string, payload: Record<string, unknown> = {}) {
    if (changing.current) throw new Error("Une action est déjà en cours.");
    changing.current = true;
    revision.current++;
    setBusy(true);
    try {
      const next = await socialCall<Snapshot>(action, payload);
      if (alive.current) apply(next);
    } finally {
      changing.current = false;
      if (alive.current) setBusy(false);
    }
  }
  useEffect(() => {
    alive.current = true;
    if (!ready) return;
    void refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, 10000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void refresh();
    });
    return () => {
      alive.current = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [ready]);
  return (
    <Context.Provider value={{ data, error, loading, busy, refresh, act }}>
      {children}
    </Context.Provider>
  );
}
export function useSocial() {
  const value = useContext(Context);
  if (!value) throw new Error("SocialProvider missing");
  return value;
}
