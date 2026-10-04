import React, { useRef, useMemo, useEffect } from "react";
import { View, Text, Pressable, PanResponder, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { Message } from "../types";
import { useChatTheme } from "../theme";
import { useReducedMotion } from "../hooks/useMessaging";
import { MediaView } from "./MediaView";
import { messagePreview } from "../data/messageMapper";
export function MessageBubble({
  message: m,
  quote,
  grouped,
  onReact,
  onReply,
  onActions,
  onRetry,
}: {
  message: Message;
  quote?: Message;
  grouped: boolean;
  onReact: () => void;
  onReply: () => void;
  onActions: () => void;
  onRetry: () => void;
}) {
  const t = useChatTheme();
  const tap = useRef(0);
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced || Date.now() - m.createdAt > 1500) return;
    opacity.setValue(0);
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [m.id, reduced]);
  const own = m.authorId === "me";
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx > 18 && Math.abs(g.dy) < 12,
        onPanResponderRelease: (_, g) => {
          if (g.dx > 60) onReply();
        },
      }),
    [onReply],
  );
  const content = (
    <>
      {m.replyToId && (
        <View
          style={{
            borderLeftWidth: 3,
            borderLeftColor: own ? "#FFFFFF99" : t.accent,
            paddingLeft: 9,
            marginBottom: 7,
          }}
        >
          <Text
            numberOfLines={2}
            style={{ color: own ? "#FFFFFFBB" : t.muted, fontSize: 12 }}
          >
            {quote && !quote.hiddenForMe
              ? messagePreview(quote)
              : "Message indisponible"}
          </Text>
        </View>
      )}
      {m.media && !m.deletedAt && <MediaView media={m.media} />}
      {!!m.text || m.deletedAt ? (
        <Text
          style={{
            color: own ? "white" : t.ink,
            fontSize: 15,
            lineHeight: 22,
            fontStyle: m.deletedAt ? "italic" : "normal",
          }}
        >
          {m.deletedAt ? "Message annulé" : m.text}
        </Text>
      ) : null}
    </>
  );
  return (
    <Animated.View
      style={{
        opacity,
        alignItems: own ? "flex-end" : "flex-start",
        paddingHorizontal: 18,
        marginTop: grouped ? 3 : 13,
      }}
      {...pan.panHandlers}
    >
      <Pressable
        accessibilityLabel="Options du message"
        onLongPress={onActions}
        delayLongPress={350}
        onPress={() => {
          const now = Date.now();
          if (now - tap.current < 300) {
            onReact();
            tap.current = 0;
          } else tap.current = now;
        }}
        style={{ maxWidth: "88%" }}
      >
        {own ? (
          <LinearGradient
            colors={["#7148D4", "#3A0CA3"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              padding: 12,
              borderRadius: 21,
              borderBottomRightRadius: grouped ? 7 : 21,
            }}
          >
            {content}
          </LinearGradient>
        ) : (
          <View
            style={{
              backgroundColor: t.bubble,
              padding: 12,
              borderRadius: 21,
              borderBottomLeftRadius: grouped ? 7 : 21,
            }}
          >
            {content}
          </View>
        )}
      </Pressable>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          marginTop: 3,
        }}
      >
        {Object.entries(m.reactions ?? {})
          .filter(([, users]) => users.length)
          .map(([emoji, users]) => (
            <Pressable key={emoji} onPress={onReact}>
              <Text
                style={{
                  backgroundColor: t.bubble,
                  borderRadius: 10,
                  padding: 3,
                }}
              >
                {emoji} {users.length}
              </Text>
            </Pressable>
          ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Actions du message"
          onPress={onActions}
        >
          <Text style={{ color: t.muted, fontSize: 11, padding: 4 }}>···</Text>
        </Pressable>
        {own && (
          <Pressable disabled={m.localStatus !== "failed"} onPress={onRetry}>
            <Text
              style={{
                color: m.localStatus === "failed" ? t.danger : t.muted,
                fontSize: 10,
              }}
            >
              {m.localStatus === "failed"
                ? "Échec · Réessayer"
                : m.localStatus === "saving"
                  ? "Enregistrement…"
                  : "Enregistré ici"}
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}
