import React from "react";
import { Pressable, View, Text } from "react-native";
import type { Conversation } from "../types";
import { RoundAvatar } from "./Shared";
import { useChatTheme } from "../theme";
import { messagePreview, shortTime } from "../data/messageMapper";
export function ConversationItem({
  conversation: c,
  active,
  onPress,
}: {
  conversation: Conversation;
  active: boolean;
  onPress: () => void;
}) {
  const t = useChatTheme();
  const last = c.messages.filter((m) => !m.hiddenForMe).at(-1);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 13,
        padding: 17,
        backgroundColor: active ? t.accentLight : pressed ? t.surface : t.bg,
      })}
    >
      <RoundAvatar initials={c.initials} color={c.color} size={54} />
      <View style={{ flex: 1, gap: 5 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontWeight: c.unread ? "700" : "600",
              fontSize: 15,
              color: t.ink,
            }}
          >
            {c.title}
          </Text>
          <Text style={{ fontSize: 11, color: t.muted }}>
            {last ? shortTime(last.createdAt) : ""}
          </Text>
        </View>
        <Text
          numberOfLines={1}
          style={{ fontSize: 13, color: c.unread ? t.ink : t.muted }}
        >
          {last
            ? (last.authorId === "me" ? "Toi : " : "") + messagePreview(last)
            : "Commence la conversation"}
        </Text>
      </View>
      {c.unread > 0 && (
        <View
          accessibilityLabel="Non lu"
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: t.accent,
          }}
        />
      )}
    </Pressable>
  );
}
