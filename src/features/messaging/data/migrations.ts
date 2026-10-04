import type { State, Message } from "../../../domain/types";
export function migrateMessaging(state: State): State {
  // Additive migration: retain IDs, original text, ordering, sheet links and unread counts.
  // An interrupted local write must be retried, never advertised as delivered.
  return {
    ...state,
    messaging: {
      version: 2,
      theme: state.messaging?.theme ?? "system",
      drafts: state.messaging?.drafts ?? {},
    },
    conversations: state.conversations.map((c) => ({
      ...c,
      messages: c.messages.map((m): Message => ({
        ...m,
        reactions: m.reactions ?? {},
        localStatus:
          m.localStatus === "saving" ? "failed" : (m.localStatus ?? "saved"),
      })),
    })),
  };
}
