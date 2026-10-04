import { Platform, StyleSheet } from "react-native";
export const C = {
  butter: "#FFF275",
  iris: "#3A0CA3",
  lavender: "#F0EAFF",
  bg: "#FAF8FF",
  white: "#FFFFFF",
  ink: "#241247",
  muted: "#756A88",
  line: "#E8E0F3",
  coral: "#3A0CA3",
  coralLight: "#FFF275",
  green: "#3A0CA3",
  paleGreen: "#F0EAFF",
  dark: "#271064",
  pale: "#F3EFFA",
};
export const font = {
  regular: "DMSans_400Regular",
  medium: "DMSans_500Medium",
  bold: "DMSans_700Bold",
};
export const common = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  title: {
    fontFamily: font.bold,
    fontSize: 32,
    color: C.ink,
    letterSpacing: -1,
  },
  subtitle: {
    fontFamily: font.regular,
    fontSize: 14,
    color: C.muted,
    lineHeight: 22,
  },
  sectionTitle: {
    fontFamily: font.bold,
    fontSize: 20,
    color: C.ink,
    letterSpacing: -0.5,
  },
  panel: {
    backgroundColor: C.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: C.line,
    padding: 24,
  },
  input: {
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 15,
    fontSize: 14,
    fontFamily: font.regular,
    color: C.ink,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },
  label: { fontFamily: font.bold, fontSize: 13, color: C.ink, marginBottom: 9 },
});
