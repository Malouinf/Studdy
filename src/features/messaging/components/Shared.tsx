import React from "react";
import {
  Pressable,
  Text,
  View,
  Modal,
  useWindowDimensions,
  ScrollView,
} from "react-native";
import { X, type LucideIcon } from "lucide-react-native";
import { font } from "../../../theme";
import { useChatTheme } from "../theme";
export function RoundAvatar({
  initials,
  color,
  size = 48,
}: {
  initials: string;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: font.bold,
          fontSize: size * 0.27,
          color: "#353345",
        }}
      >
        {initials}
      </Text>
    </View>
  );
}
export function ChatIcon({
  icon: Icon,
  label,
  onPress,
  active = false,
  disabled = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  const t = useChatTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: active ? t.accentLight : "transparent",
        opacity: disabled ? 0.35 : pressed ? 0.55 : 1,
      })}
    >
      <Icon size={21} color={active ? t.accent : t.ink} strokeWidth={1.8} />
    </Pressable>
  );
}
export function ChatModal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const t = useChatTheme();
  const { height } = useWindowDimensions();
  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#00000080",
          padding: 18,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 480,
            maxHeight: height - 70,
            backgroundColor: t.bg,
            borderRadius: 24,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 18,
              borderBottomWidth: 1,
              borderBottomColor: t.line,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontFamily: font.bold,
                color: t.ink,
                fontSize: 18,
              }}
            >
              {title}
            </Text>
            <ChatIcon icon={X} label="Fermer la fenêtre" onPress={close} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 22, gap: 14 }}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
