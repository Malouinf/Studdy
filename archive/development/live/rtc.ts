import { supabase } from "../auth/client";
export async function liveCall<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  if (!supabase) throw new Error("Connexion indisponible");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const { data, error } = await supabase
      .rpc("oemp_live", { action, payload })
      .abortSignal(controller.signal);
    if (error) throw error;
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}
// This rehearsal uses direct LAN candidates. No media is relayed or recorded.
// A production deployment across restrictive networks requires authenticated TURN.
export const rtcConfig: RTCConfiguration = { iceServers: [] };
export async function gathered(pc: RTCPeerConnection) {
  if (pc.iceGatheringState === "complete") return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        done(
          new Error(
            "Connexion réseau non disponible. Réessaie sur le même Wi-Fi.",
          ),
        ),
      10000,
    );
    const change = () => {
      if (pc.iceGatheringState === "complete") done();
      else if (pc.signalingState === "closed")
        done(new Error("Session arrêtée"));
    };
    function done(error?: Error) {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", change);
      pc.removeEventListener("signalingstatechange", change);
      error ? reject(error) : resolve();
    }
    pc.addEventListener("icegatheringstatechange", change);
    pc.addEventListener("signalingstatechange", change);
    change();
  });
}
