import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { Plus, Send, Smile, Mic, X } from "lucide-react-native";
import { useStore } from "../../../store";
import { ChatIcon, ChatModal } from "./Shared";

import { MediaView } from "./MediaView";
import { pickMedia } from "../services/mediaService";
import { removeMedia } from "../services/mediaStorage";
import { useChatTheme } from "../theme";
import type { Message, MessageMedia } from "../types";
export function ChatInput({
  id,
  reply,
  cancelReply,
  send,
  notify,
}: {
  id: string;
  reply?: Message;
  cancelReply: () => void;
  send: (text: string, media?: MessageMedia) => Promise<void>;
  notify: (s: string) => void;
}) {
  const { state, update, getState } = useStore();
  const t = useChatTheme();
  const [text, setText] = useState(state.messaging?.drafts[id] ?? "");
  const [media, setMedia] = useState<MessageMedia>();
  const draftRef = useRef(text);
  draftRef.current = text;
  const mediaRef = useRef(media);
  mediaRef.current = media;
  const [menu, setMenu] = useState(false);
  const [emoji, setEmoji] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(
      () =>
        update((s) => ({
          ...s,
          messaging: {
            version: 2,
            theme: s.messaging?.theme ?? "system",
            drafts: { ...s.messaging?.drafts, [id]: text },
          },
        })),
      300,
    );
    return () => clearTimeout(timeout);
  }, [text, id, update]);
  useEffect(
    () => () => {
      update((s) => ({
        ...s,
        messaging: {
          version: 2,
          theme: s.messaging?.theme ?? "system",
          drafts: { ...s.messaging?.drafts, [id]: draftRef.current },
        },
      }));
      if (
        mediaRef.current &&
        !getState().conversations.some((c) =>
          c.messages.some((m) => m.media?.uri === mediaRef.current?.uri),
        )
      )
        void removeMedia(mediaRef.current.uri).catch(() => {});
    },
    [],
  );
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  function attach(m: MessageMedia) {
    if (!mounted.current) {
      void removeMedia(m.uri).catch(() => {});
      return;
    }
    if (mediaRef.current)
      void removeMedia(mediaRef.current.uri).catch(() => {});
    mediaRef.current = m;
    setMedia(m);
  }
  return (
    <View
      style={{
        padding: 12,
        borderTopWidth: 1,
        borderTopColor: t.line,
        backgroundColor: t.bg,
      }}
    >
      {reply && (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text numberOfLines={1} style={{ flex: 1, color: t.muted }}>
            Réponse à : {reply.text || "Pièce jointe"}
          </Text>
          <ChatIcon icon={X} label="Annuler la réponse" onPress={cancelReply} />
        </View>
      )}
      {media && (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <MediaView media={media} />
          <ChatIcon
            icon={X}
            label="Retirer la pièce jointe"
            onPress={() => {
              void removeMedia(media.uri).catch(() => {});
              mediaRef.current = undefined;
              setMedia(undefined);
            }}
          />
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 26,
          backgroundColor: t.input,
          padding: 4,
        }}
      >
        <ChatIcon
          icon={Plus}
          label="Ajouter une pièce jointe"
          onPress={() => setMenu(true)}
          disabled={busy}
        />
        <TextInput
          accessibilityLabel="Message"
          placeholder="Écris un message…"
          placeholderTextColor={t.muted}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={4000}
          editable={!busy}
          style={{
            flex: 1,
            color: t.ink,
            padding: 8,
            maxHeight: 120,
            fontSize: 15,
          }}
        />
        <ChatIcon icon={Smile} label="Emojis" onPress={() => setEmoji(true)} />
        {(text.trim() || media) && (
          <ChatIcon
            icon={Send}
            label="Envoyer le message"
            active
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              try {
                await send(text, media);
                mediaRef.current = undefined;
                setMedia(undefined);
                draftRef.current = "";
                setText("");
                cancelReply();
              } catch (e) {
                // A failed write stays in the list for idempotent retry; validation errors keep the draft.
                const failed = getState()
                  .conversations.find((c) => c.id === id)
                  ?.messages.at(-1);
                if (
                  failed?.localStatus === "failed" &&
                  failed.authorId === "me" &&
                  failed.text === text.trim() &&
                  failed.media?.uri === media?.uri
                ) {
                  mediaRef.current = undefined;
                  setMedia(undefined);
                  draftRef.current = "";
                  setText("");
                  cancelReply();
                }
                notify(e instanceof Error ? e.message : String(e));
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
      </View>
      {menu && (
        <ChatModal title="Ajouter à ton message" close={() => setMenu(false)}>
          {(["image", "video", "gif", "audio"] as const).map((kind, i) => (
            <Pressable
              key={kind}
              onPress={async () => {
                setMenu(false);
                try {
                  const m = await pickMedia(kind);
                  if (m) attach(m);
                } catch (e) {
                  notify(e instanceof Error ? e.message : String(e));
                }
              }}
            >
              <Text style={{ color: t.ink, padding: 12 }}>
                {
                  [
                    "Photo",
                    "Vidéo",
                    "GIF depuis mes fichiers",
                    "Fichier audio",
                  ][i]
                }
              </Text>
            </Pressable>
          ))}
        </ChatModal>
      )}
      {emoji && (
        <ChatModal title="Emojis" close={() => setEmoji(false)}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {[
              "❤️",
              "😂",
              "🔥",
              "😍",
              "👍",
              "🥹",
              "🎉",
              "👀",
              "🙌",
              "💜",
              "😊",
              "😭",
              "✨",
              "💪",
              "🙏",
              "😎",
            ].map((e) => (
              <Pressable
                key={e}
                onPress={() => {
                  setText((v) => v + e);
                  setEmoji(false);
                }}
              >
                <Text style={{ fontSize: 30, padding: 12 }}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </ChatModal>
      )}
    </View>
  );
}
