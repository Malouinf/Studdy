import type { Message, Conversation, Attachment } from "../../domain/types";
export type { Message, Conversation };
export type MessageMedia = Attachment & {
  kind: "image" | "video" | "audio" | "gif";
  durationMs?: number;
};
export type MessagingPreferences = {
  version: 2;
  theme: "system" | "light" | "dark";
  drafts: Record<string, string>;
};
export type MessagePage = { items: Message[]; nextCursor: string | null };
export type SendInput = {
  id: string;
  text: string;
  media?: MessageMedia;
  replyToId?: string;
};
export type Capabilities = {
  realtime: boolean;
  receipts: boolean;
  presence: boolean;
  typing: boolean;
  push: boolean;
};
