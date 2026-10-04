import { File } from "expo-file-system";
import { keepLocalAttachment, removeLocalAttachment } from "../../../files";
export async function persistMedia(uri: string, name: string): Promise<string> {
  return keepLocalAttachment(uri, name);
}
export async function mediaSize(uri: string): Promise<number> {
  return new File(uri).size;
}
export async function resolveMedia(uri: string): Promise<string> {
  if (!new File(uri).exists)
    throw new Error("Pièce jointe introuvable sur cet appareil.");
  return uri;
}
export function releaseMedia(_uri: string) {}
export async function removeMedia(uri: string) {
  removeLocalAttachment(uri);
}
