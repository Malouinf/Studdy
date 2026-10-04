import { Platform } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
// Only files copied into this application-owned directory may be removed.
export function keepLocalAttachment(sourceUri: string, name: string) {
  if (Platform.OS === "web") return sourceUri;
  const directory = new Directory(Paths.document, "oemp-attachments");
  directory.create({ idempotent: true, intermediates: true });
  const destination = new File(
    directory,
    `${Date.now()}-${name.replace(/[^a-zA-Z0-9.-]/g, "_")}`,
  );
  new File(sourceUri).copy(destination);
  return destination.uri;
}
export function removeLocalAttachment(uri: string | undefined) {
  if (!uri || Platform.OS === "web") return;
  const directory = new Directory(Paths.document, "oemp-attachments");
  if (!uri.startsWith(directory.uri.replace(/\/$/, "") + "/")) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}
