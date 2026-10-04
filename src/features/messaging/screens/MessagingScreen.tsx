import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import {
  ArrowLeft,
  SquarePen,
  Sun,
  Moon,
  MessageCircle,
  Info,
} from "lucide-react-native";
import { useStore } from "../../../store";
import { MessagingTheme, useChatTheme } from "../theme";
import { useMessaging, useNetworkState } from "../hooks/useMessaging";
import { ChatIcon, ChatModal, RoundAvatar } from "../components/Shared";
import { ConversationItem } from "../components/ConversationItem";
import { MessageBubble } from "../components/MessageBubble";
import { ChatInput } from "../components/ChatInput";
import { dayLabel, groupWithPrevious } from "../data/messageMapper";
import type { Message } from "../types";
type Props = {
  selected: string | null;
  select: (id: string | null) => void;
  report: (id: string) => void;
  notify: (text: string) => void;
};
export function Messages(props: Props) {
  return (
    <MessagingTheme>
      <Screen {...props} />
    </MessagingTheme>
  );
}
function Screen({ selected, select, report, notify }: Props) {
  const { state, update, error } = useStore();
  const repo = useMessaging();
  const online = useNetworkState();
  const t = useChatTheme();
  const wide = useWindowDimensions().width >= 850;
  const [search, setSearch] = useState("");
  const [unread, setUnread] = useState(false);
  const [create, setCreate] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [info, setInfo] = useState(false);
  const [reply, setReply] = useState<Message>();
  const [actions, setActions] = useState<Message>();
  const [count, setCount] = useState(40);
  const conversations = repo.listConversations();
  const c = conversations.find((c) => c.id === selected);
  const all = c?.messages.filter((m) => !m.hiddenForMe) ?? [];
  const visible = all.slice(-count).reverse();
  const run = (p: Promise<void>) => {
    void p.catch((e) => notify(e instanceof Error ? e.message : String(e)));
  };
  useEffect(() => {
    setReply(undefined);
    setActions(undefined);
    setCount(40);
    if (selected) run(repo.markRead(selected));
  }, [selected, repo]);
  const toggleTheme = () =>
    update((s) => ({
      ...s,
      messaging: {
        version: 2,
        drafts: s.messaging?.drafts ?? {},
        theme: t.dark ? "light" : "dark",
      },
    }));
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: t.bg, minHeight: 0 }}
    >
      <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
        {(wide || !c) && (
          <View
            style={{
              width: wide ? 330 : "100%",
              borderRightWidth: wide ? 1 : 0,
              borderColor: t.line,
            }}
          >
            <View
              style={{
                padding: 20,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 25, fontWeight: "800" }}>
                  Messages
                </Text>
                <Text style={{ color: t.muted, fontSize: 12, marginTop: 4 }}>
                  {state.name} · sur cet appareil
                </Text>
              </View>
              <ChatIcon
                icon={t.dark ? Sun : Moon}
                label="Changer le thème de la messagerie"
                onPress={toggleTheme}
              />
              <ChatIcon
                icon={SquarePen}
                label="Nouvelle conversation"
                onPress={() => setCreate(true)}
              />
            </View>
            <TextInput
              accessibilityLabel="Rechercher une conversation"
              placeholder="Rechercher"
              placeholderTextColor={t.muted}
              value={search}
              onChangeText={setSearch}
              style={{
                marginHorizontal: 18,
                backgroundColor: t.input,
                borderRadius: 14,
                padding: 13,
                color: t.ink,
              }}
            />
            <View style={{ flexDirection: "row", padding: 18, gap: 12 }}>
              {["Tous", "Non lus"].map((label, i) => (
                <Pressable
                  key={label}
                  onPress={() => setUnread(!!i)}
                  style={{
                    backgroundColor: unread === !!i ? t.accentLight : t.surface,
                    paddingHorizontal: 17,
                    paddingVertical: 8,
                    borderRadius: 20,
                  }}
                >
                  <Text
                    style={{
                      color: unread === !!i ? t.accent : t.muted,
                      fontWeight: "600",
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <FlatList
              data={conversations.filter(
                (c) =>
                  (!unread || c.unread > 0) &&
                  c.title.toLowerCase().includes(search.toLowerCase()),
              )}
              keyExtractor={(c) => c.id}
              renderItem={({ item }) => (
                <ConversationItem
                  conversation={item}
                  active={item.id === selected}
                  onPress={() => select(item.id)}
                />
              )}
              ListEmptyComponent={
                <Text style={{ padding: 25, color: t.muted }}>
                  Aucune conversation. Commence avec un ami.
                </Text>
              }
            />
          </View>
        )}
        {(wide || c) && (
          <View style={{ flex: 1, minWidth: 0 }}>
            {c ? (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 14,
                    borderBottomWidth: 1,
                    borderColor: t.line,
                  }}
                >
                  {!wide && (
                    <ChatIcon
                      icon={ArrowLeft}
                      label="Retour aux conversations"
                      onPress={() => select(null)}
                    />
                  )}
                  <RoundAvatar
                    initials={c.initials}
                    color={c.color}
                    size={40}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{ color: t.ink, fontWeight: "700", fontSize: 16 }}
                    >
                      {c.title}
                    </Text>
                    <Text style={{ color: t.muted, fontSize: 11 }}>
                      Conversation locale
                    </Text>
                  </View>
                  <ChatIcon
                    icon={Info}
                    label="Informations de la conversation"
                    onPress={() => setInfo(true)}
                  />
                </View>
                <Text
                  style={{
                    textAlign: "center",
                    fontSize: 11,
                    color: t.muted,
                    padding: 9,
                  }}
                >
                  {online
                    ? "Les messages restent sur cet appareil."
                    : "Hors ligne · tu peux continuer à écrire ici."}
                </Text>
                {!!error && (
                  <Text style={{ color: t.danger, padding: 10 }}>{error}</Text>
                )}
                <FlatList
                  inverted
                  data={visible}
                  keyExtractor={(m) => m.id}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingVertical: 12 }}
                  onEndReached={() => {
                    if (count < all.length) setCount((n) => n + 40);
                  }}
                  onEndReachedThreshold={0.3}
                  initialNumToRender={20}
                  windowSize={7}
                  renderItem={({ item, index }) => {
                    const previous = visible[index + 1];
                    const newDay =
                      !previous ||
                      new Date(previous.createdAt).toDateString() !==
                        new Date(item.createdAt).toDateString();
                    return (
                      <View>
                        {newDay && (
                          <Text
                            style={{
                              textAlign: "center",
                              color: t.muted,
                              fontSize: 11,
                              marginTop: 20,
                              marginBottom: 8,
                            }}
                          >
                            {dayLabel(item.createdAt)}
                          </Text>
                        )}
                        {c.memberIds.length > 2 &&
                          item.authorId !== "me" &&
                          (!previous || !groupWithPrevious(previous, item)) && (
                            <Text
                              style={{
                                color: t.muted,
                                fontSize: 11,
                                marginLeft: 24,
                                marginTop: 10,
                              }}
                            >
                              {state.people.find((p) => p.id === item.authorId)
                                ?.name ?? "Membre"}
                            </Text>
                          )}
                        <MessageBubble
                          message={item}
                          quote={c.messages.find(
                            (m) => m.id === item.replyToId,
                          )}
                          grouped={
                            !!previous && groupWithPrevious(previous, item)
                          }
                          onReact={() => run(repo.react(c.id, item.id, "❤️"))}
                          onReply={() => {
                            if (!item.deletedAt) setReply(item);
                          }}
                          onActions={() => setActions(item)}
                          onRetry={() =>
                            run(
                              repo.send(c.id, {
                                id: item.id,
                                text: item.text,
                                media: item.media,
                                replyToId: item.replyToId,
                              }),
                            )
                          }
                        />
                      </View>
                    );
                  }}
                  ListEmptyComponent={
                    <Text
                      style={{
                        color: t.muted,
                        padding: 30,
                        transform: [{ scaleY: -1 }],
                      }}
                    >
                      Votre conversation commence ici.
                    </Text>
                  }
                />
                <ChatInput
                  key={c.id}
                  id={c.id}
                  reply={reply}
                  cancelReply={() => setReply(undefined)}
                  notify={notify}
                  send={(text, media) =>
                    repo.send(c.id, {
                      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                      text,
                      media,
                      replyToId: reply?.id,
                    })
                  }
                />
              </>
            ) : (
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <MessageCircle size={64} color={t.accent} strokeWidth={1} />
                <Text style={{ color: t.ink, fontSize: 24, fontWeight: "700" }}>
                  Tes conversations
                </Text>
                <Text style={{ color: t.muted }}>
                  Un message, et on se retrouve.
                </Text>
                <Pressable
                  onPress={() => setCreate(true)}
                  style={{
                    backgroundColor: t.accent,
                    padding: 14,
                    borderRadius: 18,
                  }}
                >
                  <Text style={{ color: "white" }}>Écrire à un ami</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>
      {info && (
        <ChatModal
          title="À propos de cette conversation"
          close={() => setInfo(false)}
        >
          <Text style={{ color: t.ink }}>
            Cette version conserve les messages et médias sur cet appareil. Ils
            ne sont pas transmis à tes amis. Les statuts « Vu », la présence, la
            saisie et les notifications push nécessitent un serveur.
          </Text>
          {c?.sheetId && (
            <Text style={{ color: t.muted }}>
              Conversation liée à une fiche. Son accès suit les droits de la
              fiche.
            </Text>
          )}
          <Pressable onPress={toggleTheme}>
            <Text style={{ color: t.accent, padding: 12 }}>
              Passer en mode {t.dark ? "clair" : "sombre"}
            </Text>
          </Pressable>
        </ChatModal>
      )}
      {actions && c && (
        <ChatModal title="Message" close={() => setActions(undefined)}>
          {!actions.deletedAt && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                {["❤️", "😂", "🔥", "😮", "😢", "👍"].map((e) => (
                  <Pressable
                    key={e}
                    onPress={() => {
                      run(repo.react(c.id, actions.id, e));
                      setActions(undefined);
                    }}
                  >
                    <Text style={{ fontSize: 28 }}>{e}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => {
                  setReply(actions);
                  setActions(undefined);
                }}
              >
                <Text style={{ color: t.ink, padding: 12 }}>Répondre</Text>
              </Pressable>
            </>
          )}
          <Pressable
            onPress={() => {
              run(repo.remove(c.id, actions.id, false));
              setActions(undefined);
            }}
          >
            <Text style={{ color: t.ink, padding: 12 }}>Masquer pour moi</Text>
          </Pressable>
          {actions.authorId === "me" && !actions.deletedAt && (
            <Pressable
              onPress={() => {
                run(repo.remove(c.id, actions.id, true));
                setActions(undefined);
              }}
            >
              <Text style={{ color: t.danger, padding: 12 }}>
                Annuler ce message local
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              report(actions.id);
              setActions(undefined);
            }}
          >
            <Text style={{ color: t.muted, padding: 12 }}>Signaler</Text>
          </Pressable>
        </ChatModal>
      )}
      {create && (
        <ChatModal
          title="Nouvelle conversation"
          close={() => {
            setCreate(false);
            setMembers([]);
          }}
        >
          <TextInput
            placeholder="Nom du groupe (facultatif)"
            placeholderTextColor={t.muted}
            value={title}
            onChangeText={setTitle}
            style={{
              padding: 12,
              backgroundColor: t.input,
              color: t.ink,
              borderRadius: 12,
            }}
          />
          {state.people
            .filter(
              (p) =>
                p.friendship === "accepted" && !state.blocked.includes(p.id),
            )
            .map((p) => (
              <Pressable
                key={p.id}
                onPress={() =>
                  setMembers((ids) =>
                    ids.includes(p.id)
                      ? ids.filter((id) => id !== p.id)
                      : [...ids, p.id],
                  )
                }
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  padding: 9,
                  backgroundColor: members.includes(p.id)
                    ? t.accentLight
                    : t.bg,
                  borderRadius: 12,
                }}
              >
                <RoundAvatar initials={p.initials} color={p.color} size={36} />
                <Text style={{ color: t.ink }}>
                  {p.name} {members.includes(p.id) ? "✓" : ""}
                </Text>
              </Pressable>
            ))}
          <Pressable
            disabled={!members.length}
            onPress={() => {
              const people = state.people.filter((p) => members.includes(p.id));
              const existing =
                members.length === 1
                  ? conversations.find(
                      (c) =>
                        !c.sheetId &&
                        c.memberIds.length === 2 &&
                        c.memberIds.includes(members[0]),
                    )
                  : undefined;
              const id = existing?.id ?? `conversation-${Date.now()}`;
              if (!existing)
                update((s) => ({
                  ...s,
                  conversations: [
                    ...s.conversations,
                    {
                      id,
                      title:
                        title.trim() || people.map((p) => p.name).join(", "),
                      memberIds: ["me", ...members],
                      initials: people.length === 1 ? people[0].initials : "GR",
                      color: people[0].color,
                      unread: 0,
                      messages: [],
                    },
                  ],
                }));
              select(id);
              setCreate(false);
              setMembers([]);
              setTitle("");
            }}
            style={{
              backgroundColor: t.accent,
              opacity: members.length ? 1 : 0.4,
              padding: 14,
              borderRadius: 15,
            }}
          >
            <Text style={{ color: "white", textAlign: "center" }}>
              Ouvrir la conversation
            </Text>
          </Pressable>
        </ChatModal>
      )}
    </KeyboardAvoidingView>
  );
}
