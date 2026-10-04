import React from "react";
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  type ViewStyle,
  Modal,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { X, ChevronRight, type LucideIcon } from "lucide-react-native";
import { C, common, font } from "../theme";
export function Btn({
  children,
  onPress,
  icon: Icon,
  secondary,
  small,
  disabled,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  icon?: LucideIcon;
  secondary?: boolean;
  small?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({
        pressed,
        hovered,
      }: {
        pressed: boolean;
        hovered?: boolean;
      }) => [
        {
          backgroundColor: secondary ? C.white : C.coral,
          borderWidth: 1,
          borderColor: secondary ? C.line : C.coral,
          paddingHorizontal: small ? 13 : 18,
          paddingVertical: small ? 10 : 15,
          borderRadius: 16,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.7 : hovered ? 0.88 : 1,
        },
        style,
      ]}
    >
      {Icon && (
        <Icon size={small ? 15 : 18} color={secondary ? C.iris : C.butter} />
      )}
      <Text
        style={{
          fontFamily: font.bold,
          color: secondary ? C.iris : C.butter,
          fontSize: small ? 12 : 14,
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}
export function IconButton({
  icon: Icon,
  onPress,
  label,
  color = C.ink,
  active,
}: {
  icon: LucideIcon;
  onPress: () => void;
  label: string;
  color?: string;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: active ? C.coralLight : "transparent",
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <Icon size={20} color={color} fill={active ? color : "none"} />
    </Pressable>
  );
}
export function Avatar({
  name,
  color = "#E8DCCF",
  size = 38,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.38,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{ fontFamily: font.bold, fontSize: size * 0.3, color: C.ink }}
      >
        {name}
      </Text>
    </View>
  );
}
export function Chip({
  label,
  active,
  onPress,
  count,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  count?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-selected={!!active}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: active ? C.ink : hovered ? C.pale : C.white,
        borderColor: active ? C.ink : C.line,
        borderWidth: 1,
        flexDirection: "row",
        gap: 6,
      })}
    >
      <Text
        style={{
          fontFamily: active ? font.bold : font.medium,
          fontSize: 12,
          color: active ? C.white : C.ink,
        }}
      >
        {label}
        {count !== undefined ? `  ${count}` : ""}
      </Text>
    </Pressable>
  );
}
export function SectionHead({
  title,
  link,
  onPress,
}: {
  title: string;
  link?: string;
  onPress?: () => void;
}) {
  return (
    <View
      style={[
        common.row,
        { justifyContent: "space-between", marginBottom: 18 },
      ]}
    >
      <Text style={common.sectionTitle}>{title}</Text>
      {link && (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={[common.row, { gap: 4 }]}
        >
          <Text
            style={{ fontFamily: font.medium, fontSize: 12, color: C.muted }}
          >
            {link}
          </Text>
          <ChevronRight size={14} color={C.muted} />
        </Pressable>
      )}
    </View>
  );
}
export function Dialog({
  title,
  children,
  close,
  wide,
}: {
  title: string;
  children: React.ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#13241ECB",
          justifyContent: "center",
          alignItems: "center",
          padding: 18,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: wide ? 800 : 590,
            maxHeight: height - 40,
            borderRadius: 24,
            backgroundColor: C.white,
            overflow: "hidden",
          }}
        >
          <View
            style={[
              common.row,
              {
                padding: 20,
                borderBottomWidth: 1,
                borderBottomColor: C.line,
                justifyContent: "space-between",
              },
            ]}
          >
            <Text style={[common.sectionTitle, { flex: 1 }]}>{title}</Text>
            <IconButton icon={X} onPress={close} label="Fermer" />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 24 }}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
export function Notice({
  children,
  icon: Icon,
  warning = false,
}: {
  children: React.ReactNode;
  icon?: LucideIcon;
  warning?: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: warning ? "#FFF3DA" : C.paleGreen,
        padding: 14,
        borderRadius: 12,
        flexDirection: "row",
        gap: 10,
        alignItems: "flex-start",
      }}
    >
      {Icon && <Icon size={18} color={C.green} />}
      <Text
        style={{
          flex: 1,
          fontFamily: font.regular,
          color: C.ink,
          fontSize: 12,
          lineHeight: 19,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={{ padding: 45, alignItems: "center", gap: 10 }}>
      <Text style={common.sectionTitle}>{title}</Text>
      <Text style={[common.subtitle, { textAlign: "center" }]}>{detail}</Text>
    </View>
  );
}
