import * as DocumentPicker from "expo-document-picker";
import { mediaSize, persistMedia } from "./mediaStorage";
import type { MessageMedia } from "../types";
export async function pickMedia(
  kind: "image" | "video" | "gif" | "audio",
): Promise<MessageMedia | null> {
  const types = {
    image: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    video: ["video/mp4", "video/quicktime", "video/webm"],
    gif: ["image/gif"],
    audio: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/webm", "audio/ogg"],
  };
  const result = await DocumentPicker.getDocumentAsync({
    type: types[kind],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const file = result.assets[0];
  const mime = file.mimeType ?? "";
  if (!types[kind].includes(mime))
    throw new Error("Ce format n’est pas pris en charge.");
  const size = file.size ?? (await mediaSize(file.uri));
  if (size <= 0 || size > 20 * 1024 * 1024)
    throw new Error("Choisis un média non vide de moins de 20 Mo.");
  const uri = await persistMedia(file.uri, file.name);
  return {
    uri,
    name: file.name,
    mime,
    size,
    kind: mime === "image/gif" ? "gif" : kind,
  };
}
