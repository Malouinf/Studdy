import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { useStore } from "../../store";
const light = {
  bg: "#FFFFFF",
  surface: "#FAF8FF",
  bubble: "#F0EAFF",
  ink: "#241247",
  muted: "#756A88",
  line: "#E8E0F3",
  accent: "#3A0CA3",
  accentLight: "#FFF9C2",
  input: "#F3EFFA",
  danger: "#D64363",
  dark: false,
};
const dark = {
  bg: "#160D29",
  surface: "#211338",
  bubble: "#33204F",
  ink: "#F2F2F7",
  muted: "#9696A8",
  line: "#30303D",
  accent: "#FFF275",
  accentLight: "#49336A",
  input: "#24242F",
  danger: "#FF829C",
  dark: true,
};
export type ChatTheme = typeof light;
const Context = createContext<ChatTheme>(light);
export function MessagingTheme({ children }: { children: React.ReactNode }) {
  const { state } = useStore();
  const system = useColorScheme();
  const mode = state.messaging?.theme ?? "system";
  return (
    <Context.Provider
      value={
        mode === "dark" || (mode === "system" && system === "dark")
          ? dark
          : light
      }
    >
      {children}
    </Context.Provider>
  );
}
export const useChatTheme = () => useContext(Context);
