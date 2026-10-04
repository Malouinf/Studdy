export type Visibility = "private" | "friends" | "public";
export type Tab = "fiches" | "messages" | "amis" | "profil";
export type Subject =
  | "Mathématiques"
  | "Physique-chimie"
  | "Français"
  | "Histoire-géo"
  | "SVT"
  | "Philosophie";
export type Level = "Seconde" | "Première" | "Terminale";
export type Person = {
  id: string;
  name: string;
  initials: string;
  color: string;
  level: Level;
  className: string;
  friendship: "accepted" | "pending" | "none";
  incoming?: boolean;
  bio: string;
};
export type Attachment = {
  name: string;
  uri: string;
  mime: string;
  size: number;
};
export type Sheet = {
  id: string;
  title: string;
  subject: Subject;
  chapter: string;
  level: Level;
  authorId: string;
  content: string;
  visibility: "public" | "friends";
  likes: number;
  liked: boolean;
  saved: boolean;
  createdAt: number;
  attachment?: Attachment;
  hidden?: boolean;
};
export type Message = {
  media?: Attachment & {
    kind: "image" | "video" | "audio" | "gif";
    durationMs?: number;
  };
  replyToId?: string;
  reactions?: Record<string, string[]>;
  localStatus?: "saving" | "saved" | "failed";
  deletedAt?: number;
  hiddenForMe?: boolean;
  id: string;
  authorId: string;
  text: string;
  createdAt: number;
};
export type Conversation = {
  id: string;
  title: string;
  memberIds: string[];
  color: string;
  initials: string;
  unread: number;
  sheetId?: string;
  messages: Message[];
};
export type Report = {
  id: string;
  targetId: string;
  type: "sheet" | "user" | "message";
  reason: string;
  createdAt: number;
};
export type State = {
  messaging?: {
    version: 2;
    theme: "system" | "light" | "dark";
    drafts: Record<string, string>;
  };
  version: 1;
  name: string;
  level: Level;
  sheets: Sheet[];
  people: Person[];
  blocked: string[];
  conversations: Conversation[];
  reports: Report[];
  visibility: Visibility;
  ghost: boolean;
  revealAfter: number | null;
};
export type Position = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
};
export type Campus = { latitude: number; longitude: number; radiusM: number };
