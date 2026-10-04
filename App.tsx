import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import {
  BookOpen,
  Map,
  MessageCircle,
  Users,
  UserRound,
  Plus,
  ChevronDown,
  ArrowUpRight,
  ShieldCheck,
  Code2,
  X,
  Check,
  Heart,
  MapPin,
} from "lucide-react-native";
import { StoreProvider, useStore } from "./src/store";
import { C, common, font } from "./src/theme";
import { Logo } from "./src/components/illustrations";
import { Avatar, Btn, IconButton, Notice } from "./src/components/ui";
import { Sheets } from "./src/screens/Sheets";
import { Friends } from "./src/screens/Social";
import { Messages } from "./src/features/messaging/screens/MessagingScreen";
import { SocialProvider } from "./src/social/SocialProvider";
import { Profile } from "./src/screens/Profile";

import {
  PublishDialog,
  ReportDialog,
  SheetDetail,
} from "./src/components/SheetDialogs";
import type { Person, Sheet, Tab } from "./src/domain/types";
import { canOpenConversation, canReadSheet } from "./src/domain/privacy";
import { AuthProvider, useAuth } from "./src/auth/AuthProvider";

import { AuthScreen } from "./src/auth/AuthScreen";
const tabs = [
  { id: "fiches" as Tab, title: "Les fiches", icon: BookOpen },
  { id: "messages" as Tab, title: "Messages", icon: MessageCircle },
  { id: "amis" as Tab, title: "Mes amis", icon: Users },
];
export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });
  if (!fontsLoaded && !fontError)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color={C.coral} />
      </View>
    );
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
function AuthenticatedApp() {
  const { session, ready, recovery } = useAuth();
  if (!ready)
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator color={C.coral} />
      </View>
    );
  if (!session || recovery) return <AuthScreen />;
  return (
    <StoreProvider
      key={session.user.id}
      userId={session.user.id}
      displayName={session.user.user_metadata.display_name}
    >
      <SocialProvider>
        <Shell />
      </SocialProvider>
    </StoreProvider>
  );
}
function Shell() {
  const { width } = useWindowDimensions();
  const desktop = width >= 1050;
  const { state, update, ready, error } = useStore();
  const [tab, setTab] = useState<Tab>("fiches");

  const [sheetId, setSheetId] = useState<string | null>(null);
  const [publish, setPublish] = useState(false);
  const [report, setReport] = useState<{
    id: string;
    type: "sheet" | "user" | "message";
  } | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroll = useRef<ScrollView>(null);
  const unread = state.conversations
    .filter((c) => canOpenConversation(c, state))
    .reduce((n, c) => n + c.unread, 0);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [tab]);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (Platform.OS === "web") {
      document.title = "Studdy · Saint-Érembert";
    }
  }, []);
  const notify = (s: string) => {
    setToast(s);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  };
  function message(p: Person) {
    if (state.blocked.includes(p.id) || p.friendship !== "accepted") return;
    const existing = state.conversations.find(
      (c) =>
        !c.sheetId && c.memberIds.length === 2 && c.memberIds.includes(p.id),
    );
    const id = existing?.id ?? `c-${Date.now()}`;
    if (!existing)
      update((s) => ({
        ...s,
        conversations: [
          {
            id,
            title: p.name,
            initials: p.initials,
            color: p.color,
            memberIds: ["me", p.id],
            messages: [],
            unread: 0,
          },
          ...s.conversations,
        ],
      }));
    setConversationId(id);
    setTab("messages");
  }
  function discuss(sheet: Sheet) {
    if (!canReadSheet(sheet, state)) return;
    const existing = state.conversations.find((c) => c.sheetId === sheet.id);
    const id = existing?.id ?? `c-${Date.now()}`;
    if (!existing)
      update((s) => ({
        ...s,
        conversations: [
          {
            id,
            title: sheet.title,
            initials: "FI",
            color: "#EDE8F9",
            sheetId: sheet.id,
            memberIds: [...new Set(["me", sheet.authorId])],
            messages: [],
            unread: 0,
          },
          ...s.conversations,
        ],
      }));
    setSheetId(null);
    setConversationId(id);
    setTab("messages");
  }
  if (!ready)
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator color={C.coral} />
      </View>
    );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ flex: 1, flexDirection: "row" }}>
        {desktop && (
          <View
            style={{
              width: 248,
              paddingHorizontal: 21,
              paddingTop: 31,
              backgroundColor: C.white,
              borderRightWidth: 1,
              borderRightColor: C.line,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Accueil"
              onPress={() => setTab("fiches")}
              style={[
                common.row,
                { gap: 10, paddingLeft: 4, marginBottom: 38 },
              ]}
            >
              <Logo />
              <Text
                style={{
                  color: C.ink,
                  fontFamily: font.bold,
                  fontSize: 17,
                  letterSpacing: -0.6,
                  lineHeight: 21,
                }}
              >
                Studdy
              </Text>
            </Pressable>
            <Text
              style={{
                color: "#756A88",
                fontFamily: font.bold,
                fontSize: 9,
                letterSpacing: 1.9,
                paddingLeft: 15,
                marginBottom: 13,
              }}
            >
              TON QUOTIDIEN
            </Text>
            <View style={{ gap: 7 }}>
              {tabs.map((t) => (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  accessibilityLabel={t.title}
                  onPress={() => setTab(t.id)}
                  style={({
                    hovered,
                  }: {
                    pressed: boolean;
                    hovered?: boolean;
                  }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 13,
                    paddingVertical: 14,
                    paddingHorizontal: 15,
                    borderRadius: 18,
                    backgroundColor:
                      tab === t.id ? C.coralLight : hovered ? C.bg : C.white,
                  })}
                >
                  <t.icon
                    size={19}
                    color={tab === t.id ? C.coral : "#756A88"}
                    strokeWidth={tab === t.id ? 2.3 : 1.7}
                  />
                  <Text
                    style={{
                      fontFamily: tab === t.id ? font.bold : font.medium,
                      color: tab === t.id ? C.coral : "#798374",
                      fontSize: 13,
                      flex: 1,
                    }}
                  >
                    {t.title}
                  </Text>
                  {t.id === "messages" && unread > 0 && (
                    <View
                      style={{
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        backgroundColor: C.pale,
                        borderRadius: 5,
                      }}
                    >
                      <Text
                        style={{
                          color: C.muted,
                          fontSize: 10,
                          fontFamily: font.bold,
                        }}
                      >
                        {unread}
                      </Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
            <View style={{ marginTop: 28 }}>
              <Btn icon={Plus} onPress={() => setPublish(true)}>
                Partager une fiche
              </Btn>
            </View>
            <View style={{ flex: 1, minHeight: 50 }} />
            <View
              style={{
                padding: 17,
                borderRadius: 15,
                backgroundColor: "#F6F7F2",
                marginBottom: 24,
              }}
            >
              <View style={[common.row, { gap: 7, marginBottom: 9 }]}>
                <ShieldCheck size={16} color={C.green} />
                <Text
                  style={{
                    color: C.green,
                    fontFamily: font.bold,
                    fontSize: 11,
                  }}
                >
                  Entre nous, c’est tout.
                </Text>
              </View>
              <Text
                style={{
                  color: "#9A9F90",
                  fontFamily: font.regular,
                  fontSize: 11,
                  lineHeight: 18,
                }}
              >
                Un espace pour ton lycée.{`\n`}Ta vie privée reste la tienne.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTab("profil")}
              style={[
                common.row,
                {
                  paddingTop: 20,
                  paddingBottom: 26,
                  borderTopWidth: 1,
                  borderTopColor: C.line,
                  gap: 10,
                },
              ]}
            >
              <Avatar
                name={state.name.slice(0, 2).toUpperCase()}
                size={35}
                color="#FFF275"
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontFamily: font.bold, fontSize: 12, color: C.ink }}
                >
                  {state.name}
                </Text>
                <Text
                  style={{
                    fontFamily: font.regular,
                    fontSize: 10,
                    color: C.muted,
                    marginTop: 2,
                  }}
                >
                  Mon compte
                </Text>
              </View>
              <ChevronDown size={14} color={C.muted} />
            </Pressable>
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          {tab !== "messages" && (
            <View
              style={{
                height: 88,
                backgroundColor: C.white,
                borderBottomWidth: 1,
                borderBottomColor: C.line,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: desktop ? 37 : 20,
              }}
            >
              {!desktop && (
                <Pressable
                  accessibilityLabel="Accueil"
                  onPress={() => setTab("fiches")}
                >
                  <Logo size={36} />
                </Pressable>
              )}
              <View
                style={[common.row, { gap: 9, flex: desktop ? 1 : undefined }]}
              >
                <View
                  style={{
                    backgroundColor: C.paleGreen,
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <BookOpen size={15} color={C.green} />
                </View>
                <View>
                  <Text
                    style={{
                      fontFamily: font.bold,
                      fontSize: 12,
                      color: C.ink,
                    }}
                  >
                    Saint-Érembert
                  </Text>
                  {width > 580 && (
                    <Text
                      style={{
                        fontFamily: font.regular,
                        fontSize: 10,
                        color: C.muted,
                        marginTop: 3,
                      }}
                    >
                      Saint-Germain-en-Laye
                    </Text>
                  )}
                </View>
              </View>
              <View style={[common.row, { gap: width < 600 ? 8 : 23 }]}>
                <View
                  style={[
                    common.row,
                    {
                      gap: 6,
                      backgroundColor: "#FFF9C2",
                      borderRadius: 7,
                      paddingHorizontal: 9,
                      paddingVertical: 6,
                    },
                  ]}
                >
                  <View
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: 3,
                      backgroundColor: "#3A0CA3",
                    }}
                  />
                  <Text
                    style={{
                      color: "#3A0CA3",
                      fontFamily: font.medium,
                      fontSize: 10,
                    }}
                  >
                    Saint-Érembert
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mon profil"
                  onPress={() => setTab("profil")}
                >
                  <Avatar
                    name={state.name.slice(0, 2).toUpperCase()}
                    size={34}
                    color="#FFF275"
                  />
                </Pressable>
              </View>
            </View>
          )}
          {tab === "messages" ? (
            <Messages
              selected={conversationId}
              select={setConversationId}
              report={(id) => setReport({ id, type: "message" })}
              notify={notify}
            />
          ) : (
            <ScrollView
              ref={scroll}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: desktop ? 35 : width < 600 ? 18 : 28,
                paddingBottom: 34,
              }}
              style={{ flex: 1 }}
            >
              <View
                style={{ width: "100%", maxWidth: 1500, alignSelf: "center" }}
              >
                {error && (
                  <View style={{ marginBottom: 20 }}>
                    <Notice warning>{error}</Notice>
                  </View>
                )}
                {tab === "fiches" && (
                  <Sheets
                    onOpen={setSheetId}
                    onCreate={() => setPublish(true)}
                    onFriends={() => setTab("amis")}
                    notify={notify}
                  />
                )}
                {tab === "amis" && (
                  <Friends
                    message={message}
                    report={(id) => setReport({ id, type: "user" })}
                    notify={notify}
                  />
                )}
                {tab === "profil" && <Profile notify={notify} />}
              </View>
            </ScrollView>
          )}
          {!desktop && (
            <View
              style={{
                flexDirection: "row",
                backgroundColor: C.white,
                borderTopWidth: 1,
                borderTopColor: C.line,
                paddingVertical: 11,
                paddingBottom: 14,
              }}
            >
              {[
                ...tabs,
                { id: "profil" as Tab, title: "Profil", icon: UserRound },
              ].map((t, index) => (
                <React.Fragment key={t.id}>
                  {index === 2 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Créer une fiche"
                      accessibilityHint="Ouvre le formulaire de création d’une fiche"
                      onPress={() => setPublish(true)}
                      style={({ pressed }) => ({
                        flex: 1,
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                        transform: [{ scale: pressed ? 0.94 : 1 }],
                      })}
                    >
                      <View
                        style={{
                          width: 54,
                          height: 54,
                          marginTop: -21,
                          borderRadius: 19,
                          backgroundColor: C.iris,
                          borderWidth: 4,
                          borderColor: C.butter,
                          alignItems: "center",
                          justifyContent: "center",
                          shadowColor: C.iris,
                          shadowOffset: { width: 0, height: 4 },
                          shadowOpacity: 0.2,
                          shadowRadius: 8,
                          elevation: 5,
                        }}
                      >
                        <Plus size={28} strokeWidth={2.6} color={C.butter} />
                      </View>
                      <Text
                        style={{
                          fontFamily: font.bold,
                          color: C.iris,
                          fontSize: 10,
                        }}
                      >
                        Créer
                      </Text>
                    </Pressable>
                  )}
                  <Pressable
                    key={t.id}
                    accessibilityRole="button"
                    accessibilityLabel={t.title}
                    onPress={() => setTab(t.id)}
                    style={{
                      flex: 1,
                      alignItems: "center",
                      gap: 5,
                      paddingVertical: 8,
                      marginHorizontal: 3,
                      borderRadius: 16,
                      backgroundColor: tab === t.id ? C.butter : "transparent",
                    }}
                  >
                    <t.icon
                      size={22}
                      color={tab === t.id ? C.coral : "#756A88"}
                    />
                    <Text
                      style={{
                        color: tab === t.id ? C.coral : "#756A88",
                        fontFamily: tab === t.id ? font.bold : font.medium,
                        fontSize: 10,
                      }}
                    >
                      {t.title}
                    </Text>
                  </Pressable>
                </React.Fragment>
              ))}
            </View>
          )}
        </View>
      </View>
      {toast && (
        <View
          accessibilityRole="alert"
          style={{
            position: "absolute",
            bottom: desktop ? 25 : 85,
            alignSelf: "center",
            maxWidth: "90%",
            backgroundColor: C.ink,
            borderRadius: 13,
            paddingLeft: 18,
            paddingVertical: 8,
            paddingRight: 6,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Check size={17} color="#CEE0B8" />
          <Text
            style={{
              fontFamily: font.medium,
              color: C.white,
              fontSize: 12,
              flexShrink: 1,
            }}
          >
            {toast}
          </Text>
          <IconButton
            icon={X}
            label="Fermer la notification"
            onPress={() => setToast("")}
            color={C.white}
          />
        </View>
      )}
      {sheetId && !report && (
        <SheetDetail
          id={sheetId}
          close={() => setSheetId(null)}
          discuss={discuss}
          report={(id, type) => setReport({ id, type })}
          notify={notify}
        />
      )}
      {publish && (
        <PublishDialog close={() => setPublish(false)} notify={notify} />
      )}
      {report && (
        <ReportDialog
          target={report}
          close={() => setReport(null)}
          notify={notify}
        />
      )}
    </SafeAreaView>
  );
}
