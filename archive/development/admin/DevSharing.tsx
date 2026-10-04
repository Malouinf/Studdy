import React, { useEffect, useRef, useState } from "react";
import { View, Text, AppState, Platform } from "react-native";
import * as Location from "expo-location";
import { Btn, Notice } from "../components/ui";
import { devCall, type DevStatus } from "./api";
import { useStore } from "../store";
export function DevSharing() {
  const { state } = useStore();
  const [enabled, setEnabled] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const lease = useRef<string | undefined>(undefined);
  const watcher = useRef<Location.LocationSubscription | undefined>(undefined);
  const generation = useRef(0);
  const last = useRef(0);
  const uploading = useRef(false);
  const active = useRef(true);
  async function stop() {
    generation.current++;
    watcher.current?.remove();
    watcher.current = undefined;
    const previous = lease.current;
    lease.current = undefined;
    if (active.current) {
      setSharing(false);
      setBusy(false);
      setSent("");
    }
    if (previous)
      try {
        await devCall("stop", { lease: previous });
      } catch {
        if (active.current)
          setError(
            "Envoi arrêté sur cet appareil. Hors ligne : la dernière position disparaît du panneau sous une minute.",
          );
      }
  }
  useEffect(() => {
    active.current = true;
    async function status() {
      try {
        const s = await devCall<DevStatus>("status");
        if (active.current) {
          setEnabled(s.enabled);
          if (!s.enabled) void stop();
        }
      } catch {
        if (active.current) {
          setEnabled(false);
          void stop();
        }
      }
    }
    void status();
    const timer = setInterval(status, 10000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") void stop();
    });
    const hide = () => {
      if (document.hidden) void stop();
    };
    if (Platform.OS === "web")
      document.addEventListener("visibilitychange", hide);
    return () => {
      active.current = false;
      void stop();
      clearInterval(timer);
      sub.remove();
      if (Platform.OS === "web")
        document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (state.ghost || (state.revealAfter && state.revealAfter > Date.now()))
      void stop();
  }, [state.ghost, state.revealAfter]);
  async function start() {
    if (busy || sharing) return;
    setBusy(true);
    setError("");
    const token = ++generation.current;
    try {
      if (state.ghost || (state.revealAfter && state.revealAfter > Date.now()))
        throw new Error("Désactive le mode Fantôme avant de partager.");
      if (Platform.OS === "web" && !window.isSecureContext)
        throw new Error(
          "La géolocalisation sur téléphone exige une adresse HTTPS ou une application native.",
        );
      const permission = await Location.requestForegroundPermissionsAsync();
      if (token !== generation.current) return;
      if (!permission.granted)
        throw new Error("Autorise la localisation pour participer au test.");
      const result = await devCall<{ lease: string }>("start");
      if (token !== generation.current) {
        await devCall("stop", { lease: result.lease });
        return;
      }
      lease.current = result.lease;
      last.current = 0;
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 5000,
          distanceInterval: 3,
        },
        async (p) => {
          if (
            token !== generation.current ||
            !lease.current ||
            uploading.current ||
            Date.now() - last.current < 5000
          )
            return;
          if (!p.coords.accuracy || Date.now() - p.timestamp > 60000) return;
          last.current = Date.now();
          uploading.current = true;
          try {
            await devCall("position", {
              lease: lease.current,
              latitude: p.coords.latitude,
              longitude: p.coords.longitude,
              accuracy: p.coords.accuracy,
              captured_at: new Date(p.timestamp).toISOString(),
            });
            if (active.current && token === generation.current)
              setSent(new Date().toLocaleTimeString("fr-FR"));
          } catch {
            await stop();
            if (active.current)
              setError(
                "Partage arrêté : connexion perdue, période de test désactivée ou session de 30 minutes expirée.",
              );
          } finally {
            uploading.current = false;
          }
        },
      );
      if (token !== generation.current) {
        sub.remove();
        return;
      }
      watcher.current = sub;
      setSharing(true);
    } catch (e) {
      await stop();
      setError(
        e instanceof Error ? e.message : "Impossible de démarrer le partage.",
      );
    } finally {
      if (active.current) setBusy(false);
    }
  }
  if (!enabled && !error) return null;
  return (
    <View
      style={{
        padding: 18,
        gap: 12,
        backgroundColor: "#FFF3E8",
        borderRadius: 18,
      }}
    >
      <Text style={{ fontWeight: "700" }}>
        Test de localisation administrateur
      </Text>
      <Text>
        En activant ce test, tu transmets ta position GPS à l’administrateur,
        même hors du lycée. Le partage dure au maximum 30 minutes, uniquement
        sur cet écran au premier plan. Fermer cet écran ou activer Fantôme
        arrête l’envoi.
      </Text>
      {!!error && <Notice warning>{error}</Notice>}
      {sharing ? (
        <>
          <Text>
            ● Partage actif{" "}
            {sent ? `· dernière transmission ${sent}` : "· recherche GPS…"}
          </Text>
          <Btn onPress={() => void stop()}>Arrêter le partage</Btn>
        </>
      ) : (
        <Btn disabled={busy || !enabled} onPress={() => void start()}>
          {busy
            ? "Autorisation…"
            : "J’accepte de partager ma position pour ce test"}
        </Btn>
      )}
    </View>
  );
}
