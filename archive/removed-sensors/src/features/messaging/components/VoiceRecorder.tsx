import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { ChatModal } from "./Shared";
import { removeMedia } from "../services/mediaStorage";
import { saveRecording } from "../services/mediaService";
import type { MessageMedia } from "../types";
export function VoiceRecorder({
  close,
  done,
}: {
  close: () => void;
  done: (m: MessageMedia) => void;
}) {
  const r = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const s = useAudioRecorderState(r);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const stopping = useRef(false);
  const active = useRef(true);
  useEffect(
    () => () => {
      active.current = false;
      void r.stop().catch(() => {});
      void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    },
    [r],
  );
  async function stop() {
    if (stopping.current) return;
    stopping.current = true;
    setBusy(true);
    try {
      await r.stop();
      await setAudioModeAsync({ allowsRecording: false });
      if (!r.uri) throw new Error("Enregistrement indisponible.");
      const media = await saveRecording(r.uri, s.durationMillis);
      if (active.current) done(media);
      else await removeMedia(media.uri);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
      stopping.current = false;
    }
  }
  useEffect(() => {
    if (s.isRecording && s.durationMillis >= 60000) void stop();
  }, [s.durationMillis]);
  return (
    <ChatModal title="Message vocal" close={close}>
      <Text>Enregistrement local · 60 secondes maximum</Text>
      <Text>{Math.floor(s.durationMillis / 1000)} s</Text>
      {!!error && <Text>{error}</Text>}
      <Pressable
        disabled={busy}
        onPress={async () => {
          if (s.isRecording) {
            await stop();
            return;
          }
          setBusy(true);
          try {
            const permission =
              await AudioModule.requestRecordingPermissionsAsync();
            if (!active.current) return;
            if (!permission.granted)
              throw new Error(
                "Autorise le microphone pour enregistrer un vocal.",
              );
            await setAudioModeAsync({
              allowsRecording: true,
              playsInSilentMode: true,
            });
            await r.prepareToRecordAsync();
            if (!active.current) {
              await r.stop();
              await setAudioModeAsync({ allowsRecording: false });
              return;
            }
            r.record();
          } catch (e) {
            setError(String(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Text style={{ color: "#3A0CA3", padding: 15 }}>
          {s.isRecording
            ? "Terminer et prévisualiser"
            : "Commencer l’enregistrement"}
        </Text>
      </Pressable>
    </ChatModal>
  );
}
