import React, { useEffect, useRef, useState } from "react";
import { View, Text, Switch } from "react-native";
import { Btn, Notice } from "../components/ui";
import { gathered, liveCall, rtcConfig } from "./rtc";
export function LiveShare() {
  const [recipient, setRecipient] = useState<{ id: string; email: string }>();
  const [camera, setCamera] = useState(false);
  const [micro, setMicro] = useState(false);
  const [phase, setPhase] = useState<"idle" | "starting" | "sharing">("idle");
  const [message, setMessage] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const id = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const generation = useRef(0);
  const mounted = useRef(true);
  const pending = useRef(false);
  const began = useRef(0);
  function stop() {
    generation.current++;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    pc.current?.close();
    pc.current = null;
    if (video.current) video.current.srcObject = null;
    const old = id.current;
    id.current = null;
    if (old) void liveCall("stop", { id: old }).catch(() => {});
    if (mounted.current) setPhase("idle");
  }
  useEffect(() => {
    mounted.current = true;
    void liveCall<{ id: string; email: string }>("recipient")
      .then((r) => {
        if (mounted.current) setRecipient(r);
      })
      .catch(() => {
        if (mounted.current)
          setMessage(
            "Direct indisponible : période de test désactivée ou connexion absente.",
          );
      });
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      mounted.current = false;
      stop();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  async function start() {
    if (
      pending.current ||
      phase !== "idle" ||
      !recipient ||
      (!camera && !micro)
    )
      return;
    pending.current = true;
    setMessage("");
    setPhase("starting");
    const token = ++generation.current;
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
        throw new Error("Ouvre cette page en HTTPS dans Safari.");
      const media = await navigator.mediaDevices.getUserMedia({
        video: camera
          ? {
              facingMode: "user",
              width: { ideal: 640 },
              height: { ideal: 480 },
              frameRate: { ideal: 15, max: 20 },
            }
          : false,
        audio: micro
          ? { echoCancellation: true, noiseSuppression: true }
          : false,
      });
      if (token !== generation.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      if (video.current) video.current.srcObject = media;
      const peer = new RTCPeerConnection(rtcConfig);
      pc.current = peer;
      media.getTracks().forEach((t) => {
        peer.addTrack(t, media);
        t.onended = () => {
          stop();
          if (mounted.current) setMessage("Le capteur a été arrêté.");
        };
      });
      peer.onconnectionstatechange = () => {
        if (token !== generation.current) return;
        if (["failed", "disconnected"].includes(peer.connectionState)) {
          stop();
          setMessage(
            "Connexion interrompue : caméra et micro arrêtés. Réessaie sur le même Wi-Fi.",
          );
        } else if (peer.connectionState === "connected")
          setMessage("L’administrateur reçoit le direct.");
      };
      await peer.setLocalDescription(await peer.createOffer());
      await gathered(peer);
      if (token !== generation.current) return;
      const result = await liveCall<{ id: string }>("start", {
        admin_id: recipient.id,
        offer: peer.localDescription?.toJSON(),
      });
      if (token !== generation.current) {
        await liveCall("stop", { id: result.id });
        return;
      }
      id.current = result.id;
      began.current = Date.now();
      setPhase("sharing");
      setMessage(
        "En attente de l’administrateur. Tu peux arrêter à tout moment.",
      );
      let polling = false;
      timer.current = setInterval(async () => {
        if (polling || token !== generation.current) return;
        polling = true;
        try {
          if (Date.now() - began.current > 15 * 60 * 1000) throw new Error();
          if (
            peer.connectionState !== "connected" &&
            Date.now() - began.current > 90000
          )
            throw new Error();
          const data = await liveCall<{
            answer: RTCSessionDescriptionInit | null;
          }>("sender_poll", { id: result.id });
          if (token !== generation.current) return;
          if (data.answer && !peer.remoteDescription)
            await peer.setRemoteDescription(data.answer);
        } catch {
          if (token === generation.current) {
            stop();
            setMessage(
              "Session arrêtée : délai expiré, administrateur déconnecté ou connexion perdue.",
            );
          }
        } finally {
          polling = false;
        }
      }, 2000);
    } catch (e) {
      if (token === generation.current) {
        stop();
        setMessage(e instanceof Error ? e.message : "Impossible de démarrer.");
      }
    } finally {
      pending.current = false;
    }
  }
  return (
    <View
      style={{
        padding: 18,
        gap: 12,
        backgroundColor: "#F3EEFF",
        borderRadius: 18,
        borderWidth: phase === "idle" ? 1 : 3,
        borderColor: phase === "idle" ? "#DCD0F2" : "#D32F2F",
      }}
    >
      <Text style={{ fontSize: 20, fontWeight: "700" }}>
        Test de diffusion en direct
      </Text>
      <Text>
        Destinataire : {recipient?.email ?? "chargement…"} (administrateur). Les
        capteurs choisis seront transmis en direct à ce compte. Aucun
        enregistrement n’est réalisé par l’application. Durée maximale : 15
        minutes. Utilise le même Wi-Fi que l’administrateur pour cette démo.
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Switch
          accessibilityLabel="J’accepte de transmettre ma caméra à l’administrateur"
          value={camera}
          onValueChange={setCamera}
          disabled={phase !== "idle"}
        />
        <Text>J’accepte de transmettre ma caméra</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Switch
          accessibilityLabel="J’accepte de transmettre mon micro à l’administrateur"
          value={micro}
          onValueChange={setMicro}
          disabled={phase !== "idle"}
        />
        <Text>J’accepte de transmettre mon micro</Text>
      </View>
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        style={{
          width: "100%",
          maxHeight: 260,
          background: "#171717",
          display: phase === "idle" || !camera ? "none" : "block",
          borderRadius: 14,
        }}
      />
      {phase !== "idle" && (
        <Text
          accessibilityLiveRegion="assertive"
          style={{ fontWeight: "800", color: "#B71C1C" }}
        >
          ●{" "}
          {phase === "starting"
            ? "Activation des capteurs"
            : "Session de direct active"}{" "}
          · {camera ? "Caméra " : ""}
          {micro ? "Micro" : ""}
        </Text>
      )}
      {!!message && <Notice>{message}</Notice>}
      {phase === "idle" ? (
        <Btn
          disabled={!recipient || (!camera && !micro)}
          onPress={() => void start()}
        >
          Démarrer le partage avec l’administrateur
        </Btn>
      ) : (
        <Btn
          onPress={() => {
            stop();
            setMessage("Tous les capteurs sont arrêtés.");
          }}
        >
          Tout arrêter
        </Btn>
      )}
      <Text style={{ fontSize: 12 }}>
        Quitter cet écran ou mettre Safari en arrière-plan coupe la diffusion.
        Aucun démarrage à distance.
      </Text>
    </View>
  );
}
