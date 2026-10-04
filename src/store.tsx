import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { initialState } from "./data";
import type { State } from "./domain/types";
import { removeLocalAttachment } from "./files";
import { migrateMessaging } from "./features/messaging/data/migrations";
import { removeMedia } from "./features/messaging/services/mediaStorage";

type Updater = (s: State) => State;
const Context = createContext<{
  state: State;
  update: (fn: Updater) => void;
  commit: (fn: Updater) => Promise<void>;
  getState: () => State;
  ready: boolean;
  error: string;
  reset: () => Promise<void>;
} | null>(null);
export function StoreProvider({
  children,
  userId,
  displayName,
}: {
  children: React.ReactNode;
  userId: string;
  displayName?: string;
}) {
  const KEY = `oemp-user-v1:${userId}`;
  const fresh = () =>
    migrateMessaging({
      ...JSON.parse(JSON.stringify(initialState)),
      name: typeof displayName === "string" ? displayName : "Mon compte",
      sheets: [],
      people: [],
      conversations: [],
      reports: [],
      blocked: [],
    });
  const [state, setState] = useState<State>(() => fresh());
  const current = useRef(state);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const data = JSON.parse(raw);
        if (
          data.version !== 1 ||
          !Array.isArray(data.sheets) ||
          !Array.isArray(data.people) ||
          !Array.isArray(data.blocked) ||
          !Array.isArray(data.conversations) ||
          !Array.isArray(data.reports) ||
          typeof data.name !== "string"
        )
          throw new Error("invalid state");
        const next = migrateMessaging({
          ...initialState,
          ...data,
          visibility: "private",
          ghost: false,
          revealAfter: null,
        });
        current.current = next;
        setState(next);
      })
      .catch(() =>
        setError(
          "Les données locales n’ont pas pu être restaurées. Le stockage existant est conservé jusqu’à ta prochaine modification.",
        ),
      )
      .finally(() => setReady(true));
  }, []);
  const commit = useCallback((fn: Updater): Promise<void> => {
    // Calculate outside React's state updater: no duplicate writes under Strict Mode.
    let next: State;
    try {
      next = fn(current.current);
    } catch (e) {
      return Promise.reject(e);
    }
    if (next === current.current) return writes.current;
    current.current = next;
    setState(next);
    const serialized = JSON.stringify(next);
    const job = writes.current
      .catch(() => {})
      .then(() => AsyncStorage.setItem(KEY, serialized));
    writes.current = job;
    return job.then(
      () => {
        setError("");
      },
      (e) => {
        setError(
          "Sauvegarde impossible sur cet appareil. Libère de l’espace et réessaie.",
        );
        throw e;
      },
    );
  }, []);
  const update = useCallback(
    (fn: Updater) => {
      void commit(fn).catch(() => {});
    },
    [commit],
  );
  const getState = useCallback(() => current.current, []);
  return (
    <Context.Provider
      value={{
        state,
        update,
        commit,
        getState,
        ready,
        error,
        reset: async () => {
          await writes.current.catch(() => {});
          for (const sheet of current.current.sheets)
            removeLocalAttachment(sheet.attachment?.uri);
          for (const c of current.current.conversations)
            for (const m of c.messages)
              if (m.media) await removeMedia(m.media.uri);
          await commit(() => fresh());
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error("StoreProvider missing");
  return value;
}
