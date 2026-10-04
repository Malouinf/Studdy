import type { Message } from "../types";
export const messagePreview = (m?: Message): string => {
  if (!m) return "Commence la discussion";
  if (m.deletedAt) return "Message annulé";
  if (m.text) return m.text;
  return m.media
    ? { image: "Photo", video: "Vidéo", audio: "Message vocal", gif: "GIF" }[
        m.media.kind
      ]
    : "";
};
export function dayLabel(time: number, now = Date.now()) {
  const date = new Date(time),
    current = new Date(now);
  if (date.toDateString() === current.toDateString()) return "Aujourd’hui";
  current.setDate(current.getDate() - 1);
  if (date.toDateString() === current.toDateString()) return "Hier";
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year:
      date.getFullYear() !== new Date(now).getFullYear()
        ? "numeric"
        : undefined,
  });
}
export function shortTime(time?: number) {
  if (!time) return "";
  const elapsed = Math.max(0, Date.now() - time);
  if (elapsed < 60000) return "À l’instant";
  if (elapsed < 3600000) return `${Math.floor(elapsed / 60000)} min`;
  if (elapsed < 86400000) return `${Math.floor(elapsed / 3600000)} h`;
  return new Date(time).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
}
export function groupWithPrevious(a: Message | undefined, b: Message) {
  return (
    !!a &&
    a.authorId === b.authorId &&
    !a.deletedAt &&
    !b.deletedAt &&
    b.createdAt - a.createdAt < 300000 &&
    new Date(a.createdAt).toDateString() ===
      new Date(b.createdAt).toDateString()
  );
}
