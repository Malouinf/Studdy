import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { Btn, Notice } from "../components/ui";
import { gathered, liveCall, rtcConfig } from "./rtc";
type Session = {
  id: string;
  email: string;
  offer: RTCSessionDescriptionInit;
  answered: boolean;
};
function StreamCard({
  session: s,
  expanded,
  hidden,
  sound,
  onExpand,
  onClose,
}: {
  session: Session;
  expanded: boolean;
  hidden: boolean;
  sound: boolean;
  onExpand: () => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const [watching, setWatching] = useState(false);
  const [message, setMessage] = useState("");
  const [audioBlocked, setAudioBlocked] = useState(false);
  const audioAllowed = useRef(sound && !hidden);
  audioAllowed.current = sound && !hidden;
  const active = useRef(true);
  const busy = useRef(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  function close() {
    generation.current++;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    peer.current?.close();
    peer.current = null;
    if (video.current) video.current.srcObject = null;
    if (active.current) setWatching(false);
  }
  useEffect(() => {
    active.current = true;
    // Defer one task so React's development effect replay cannot answer twice.
    const start = setTimeout(() => void watch(), 0);
    return () => {
      clearTimeout(start);
      active.current = false;
      close();
    };
  }, []);
  async function playVideo() {
    const element = video.current;
    if (!element) return;
    element.muted = !audioAllowed.current;
    try {
      await element.play();
      if (active.current) setAudioBlocked(false);
    } catch {
      if (!active.current) return;
      setAudioBlocked(audioAllowed.current);
      element.muted = true;
      void element.play().catch(() => {});
    }
  }
  useEffect(() => {
    void playVideo();
  }, [sound, hidden]);
  const closeButton = useRef<HTMLButtonElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    closeButton.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      openButton.current?.focus();
    };
  }, [expanded]);
  async function watch() {
    if (busy.current || peer.current) return;
    busy.current = true;
    const token = ++generation.current;
    setMessage("Connexion…");
    try {
      const pc = new RTCPeerConnection(rtcConfig);
      peer.current = pc;
      pc.ontrack = (e) => {
        if (video.current)
          video.current.srcObject = e.streams[0] ?? new MediaStream([e.track]);
        void playVideo();
      };
      pc.onconnectionstatechange = () => {
        if (token !== generation.current) return;
        if (pc.connectionState === "connected") setMessage("Direct connecté");
        if (["failed", "disconnected"].includes(pc.connectionState)) {
          close();
          setMessage(
            "Direct interrompu. Le participant doit relancer son partage.",
          );
        }
      };
      await pc.setRemoteDescription(s.offer);
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      if (token !== generation.current) return;
      await liveCall("answer", {
        id: s.id,
        answer: pc.localDescription?.toJSON(),
      });
      if (token !== generation.current) return;
      setWatching(true);
      const began = Date.now();
      let polling = false;
      timer.current = setInterval(async () => {
        if (polling || token !== generation.current) return;
        polling = true;
        try {
          if (pc.connectionState !== "connected" && Date.now() - began > 30000)
            throw new Error();
          await liveCall("viewer_poll", { id: s.id });
        } catch {
          if (token === generation.current) {
            close();
            setMessage("Session arrêtée ou réseau incompatible.");
          }
        } finally {
          polling = false;
        }
      }, 2000);
    } catch {
      close();
      setMessage("Direct indisponible ou déjà ouvert dans une autre fenêtre.");
    } finally {
      busy.current = false;
    }
  }
  return (
    <section
      aria-label={`Direct de ${s.email}`}
      style={{
        display: hidden ? "none" : "flex",
        flexDirection: "column",
        gap: 12,
        padding: 16,
        border: "1px solid #E8E0F3",
        borderRadius: 24,
        minWidth: 0,
        background: expanded ? "#160D29" : "#fff",
        color: expanded ? "#fff" : "#241247",
        ...(expanded
          ? {
              position: "fixed" as const,
              inset: 0,
              zIndex: 10000,
              borderRadius: 0,
            }
          : {}),
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <strong style={{ overflowWrap: "anywhere" }}>{s.email}</strong>
        {expanded && (
          <button
            ref={closeButton}
            onClick={onClose}
            aria-label="Fermer le grand écran"
            style={{ fontSize: 28, cursor: "pointer" }}
          >
            ×
          </button>
        )}
      </header>
      <div
        style={{
          position: "relative",
          flex: expanded ? 1 : undefined,
          minHeight: 0,
        }}
      >
        <video
          ref={video}
          autoPlay
          playsInline
          muted={!sound || hidden}
          onLoadedMetadata={() => void playVideo()}
          style={{
            width: "100%",
            height: expanded ? "100%" : 240,
            objectFit: "contain",
            background: "#211338",
            borderRadius: 12,
          }}
        />
        {!expanded && (
          <button
            ref={openButton}
            onClick={onExpand}
            aria-label={`Agrandir le direct de ${s.email}`}
            style={{
              position: "absolute",
              inset: 0,
              background: "transparent",
              border: 0,
              cursor: "zoom-in",
            }}
          />
        )}
      </div>
      <span role="status">{message || "Connexion au direct…"}</span>
      {audioBlocked && sound && (
        <button onClick={() => void playVideo()}>
          Activer le son de ce direct
        </button>
      )}
      {watching && (
        <button
          onClick={() => {
            close();
            void liveCall("stop", { id: s.id }).catch(() =>
              setMessage("Impossible de confirmer l’arrêt au serveur."),
            );
          }}
        >
          Terminer cette session
        </button>
      )}
      {expanded && (
        <small>
          Échap ou × pour revenir à la galerie. Seul le son de ce participant
          est audible.
        </small>
      )}
    </section>
  );
}

export function LiveMonitor() {
  const [selected, setSelected] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const gallery = useRef<HTMLDivElement>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    let loading = false;
    async function load() {
      if (loading) return;
      if (document.hidden) {
        setSessions([]);
        return;
      }
      loading = true;
      try {
        const data = await liveCall<Session[]>("list");
        if (alive && !document.hidden) {
          setSessions(data);
          setSelected((current) =>
            data.some((s) => s.id === current) ? current : null,
          );
          setError("");
        }
      } catch {
        if (alive) {
          setSessions([]);
          setError(
            "Direct indisponible : vérifie tes droits et le mode développement.",
          );
        }
      } finally {
        loading = false;
      }
    }
    void load();
    const interval = setInterval(load, 2000);
    const hide = () => {
      if (document.hidden) setSessions([]);
      else void load();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      alive = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 18 }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>
        Directs volontaires · {sessions.length}
      </Text>
      <Text>
        Les participants ayant lancé leur partage apparaissent automatiquement.
        Clique sur une vidéo pour l’agrandir. Aucun enregistrement.
      </Text>
      <Btn
        onPress={() => {
          setSound(true);
          gallery.current?.querySelectorAll("video").forEach((v) => {
            if (
              !v.closest("section") ||
              v.closest("section")?.style.display === "none"
            )
              return;
            v.muted = false;
            void v.play().catch(() => {
              v.muted = true;
            });
          });
        }}
      >
        Activer le son des directs
      </Btn>
      <Btn onPress={() => setSound(false)}>Couper tous les sons</Btn>
      {!!error && <Notice warning>{error}</Notice>}
      {!sessions.length && !error && (
        <Text>
          Aucun participant ne diffuse actuellement. Sur son iPhone : Profil →
          Test de diffusion en direct.
        </Text>
      )}
      <div
        ref={gallery}
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
          gap: 16,
        }}
      >
        {sessions.map((s) => (
          <StreamCard
            key={s.id}
            session={s}
            sound={sound}
            expanded={selected === s.id}
            hidden={selected !== null && selected !== s.id}
            onExpand={() => setSelected(s.id)}
            onClose={() => setSelected(null)}
          />
        ))}
      </div>
    </ScrollView>
  );
}
