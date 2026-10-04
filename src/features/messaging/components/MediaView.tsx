import React, { useEffect, useState } from "react";
import { Image, Text, Pressable, View } from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useVideoPlayer, VideoView } from "expo-video";
import { resolveMedia, releaseMedia } from "../services/mediaStorage";
import type { MessageMedia } from "../types";
function Audio({ uri }: { uri: string }) {
  const p = useAudioPlayer(uri);
  const s = useAudioPlayerStatus(p);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Lire ou mettre en pause le vocal"
      onPress={() => (s.playing ? p.pause() : p.play())}
      style={{ padding: 18 }}
    >
      <Text style={{ color: "#3A0CA3" }}>
        {s.playing ? "Ⅱ" : "▶"} Message vocal · {Math.round(s.currentTime)} s
      </Text>
    </Pressable>
  );
}
function Video({ uri }: { uri: string }) {
  const p = useVideoPlayer(uri);
  return (
    <VideoView player={p} style={{ width: 240, height: 180 }} nativeControls />
  );
}
export function MediaView({ media }: { media: MessageMedia }) {
  const [uri, setUri] = useState<string>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    let resolved: string | undefined;
    setUri(undefined);
    setError(false);
    resolveMedia(media.uri)
      .then((u) => {
        resolved = u;
        if (active) setUri(u);
        else releaseMedia(u);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      if (resolved) releaseMedia(resolved);
    };
  }, [media.uri]);
  if (error) return <Text>Média indisponible sur cet appareil.</Text>;
  if (!uri) return <Text>Chargement…</Text>;
  return (
    <View
      style={{
        borderRadius: 15,
        overflow: "hidden",
        backgroundColor: "#F0F0F3",
      }}
    >
      {media.kind === "audio" ? (
        <Audio uri={uri} />
      ) : media.kind === "video" ? (
        <Video uri={uri} />
      ) : (
        <Image
          accessibilityLabel={media.name}
          source={{ uri }}
          style={{ width: 240, height: 200 }}
          resizeMode="contain"
          onError={() => setError(true)}
        />
      )}
    </View>
  );
}
