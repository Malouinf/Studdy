import type { State, Conversation, Message } from "../../../domain/types";
import { canOpenConversation } from "../../../domain/privacy";
import type { MessagingRepository } from "./MessagingRepository";
import type { SendInput } from "../types";
export type Commit = (fn: (s: State) => State) => Promise<void>;
export function pageMessages(
  messages: Message[],
  cursor?: string | null,
  limit = 40,
) {
  const visible = messages.filter((m) => !m.hiddenForMe);
  const end = cursor
    ? visible.findIndex((m) => m.id === cursor)
    : visible.length;
  if (end < 0) return { items: [], nextCursor: null };
  const start = Math.max(0, end - Math.max(1, Math.min(100, limit)));
  return {
    items: visible.slice(start, end),
    nextCursor: start > 0 ? visible[start].id : null,
  };
}
export function mutateConversation(
  state: State,
  id: string,
  fn: (c: Conversation) => Conversation,
): State {
  const c = state.conversations.find((c) => c.id === id);
  if (!c || !canOpenConversation(c, state))
    throw new Error("Cette conversation n’est plus accessible.");
  return {
    ...state,
    conversations: state.conversations.map((c) => (c.id === id ? fn(c) : c)),
  };
}
export function createLocalRepository(
  get: () => State,
  commit: Commit,
): MessagingRepository {
  const mutate = (id: string, fn: (c: Conversation) => Conversation) =>
    commit((s) => mutateConversation(s, id, fn));
  return {
    capabilities: {
      realtime: false,
      receipts: false,
      presence: false,
      typing: false,
      push: false,
    },
    listConversations: () =>
      get()
        .conversations.filter((c) => canOpenConversation(c, get()))
        .sort(
          (a, b) =>
            (b.messages.at(-1)?.createdAt ?? 0) -
            (a.messages.at(-1)?.createdAt ?? 0),
        ),
    page(id, cursor, limit) {
      const s = get();
      const c = s.conversations.find((c) => c.id === id);
      if (!c || !canOpenConversation(c, s))
        return { items: [], nextCursor: null };
      return pageMessages(c.messages, cursor, limit);
    },
    async send(id, input: SendInput) {
      const text = input.text.trim();
      if (!text && !input.media)
        throw new Error("Ajoute un message ou une pièce jointe.");
      if (text.length > 4000)
        throw new Error(
          "Ton message est trop long (4 000 caractères maximum).",
        );
      if (/\b(nique|connard|connasse|salope)\b/i.test(text))
        throw new Error("Reformule ton message sans insulte.");
      try {
        await mutate(id, (c) => {
          const existing = c.messages.find((m) => m.id === input.id);
          if (existing?.deletedAt || existing?.hiddenForMe)
            throw new Error("Ce message a été supprimé.");
          const reply = input.replyToId
            ? c.messages.find(
                (m) =>
                  m.id === input.replyToId && !m.deletedAt && !m.hiddenForMe,
              )
            : undefined;
          if (input.replyToId && !reply)
            throw new Error("Le message cité n’est plus disponible.");
          const message: Message = {
            id: input.id,
            authorId: "me",
            text,
            media: input.media,
            replyToId: input.replyToId,
            createdAt: Date.now(),
            reactions: {},
            localStatus: "saving",
          };
          return {
            ...c,
            messages: existing
              ? c.messages.map((m) =>
                  m.id === input.id ? { ...m, localStatus: "saving" } : m,
                )
              : [...c.messages, message],
          };
        });
        await mutate(id, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === input.id ? { ...m, localStatus: "saved" } : m,
          ),
        }));
      } catch (e) {
        // Keep the same ID for retry, so a partial persistence success cannot duplicate a message.
        try {
          await mutate(id, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === input.id ? { ...m, localStatus: "failed" } : m,
            ),
          }));
        } catch {}
        throw e;
      }
    },
    async react(id, messageId, emoji) {
      await mutate(id, (c) => ({
        ...c,
        messages: c.messages.map((m) => {
          if (m.id !== messageId || m.deletedAt || m.hiddenForMe) return m;
          const reactions = { ...m.reactions };
          const had = reactions[emoji]?.includes("me");
          for (const key of Object.keys(reactions)) {
            reactions[key] = reactions[key].filter((u) => u !== "me");
            if (!reactions[key].length) delete reactions[key];
          }
          if (!had) reactions[emoji] = [...(reactions[emoji] ?? []), "me"];
          return { ...m, reactions };
        }),
      }));
    },
    async remove(id, messageId, everyone) {
      await mutate(id, (c) => ({
        ...c,
        messages: c.messages.map((m) => {
          if (m.id !== messageId) return m;
          if (everyone && m.authorId !== "me")
            throw new Error("Tu peux uniquement annuler tes propres messages.");
          return everyone
            ? {
                ...m,
                text: "",
                media: undefined,
                replyToId: undefined,
                reactions: {},
                deletedAt: Date.now(),
              }
            : { ...m, hiddenForMe: true };
        }),
      }));
    },
    async markRead(id) {
      if (get().conversations.find((c) => c.id === id)?.unread)
        await mutate(id, (c) => ({ ...c, unread: 0 }));
    },
  };
}
