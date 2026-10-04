const PREFIX = "oemp-media:";
let database: Promise<IDBDatabase> | null = null;
function db() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("oemp-messaging-media", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      database = null;
      reject(new Error("Le stockage des médias est indisponible."));
    };
  }));
}
async function operation<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction("files", mode);
    const request = fn(tx.objectStore("files"));
    let result: T;
    request.onsuccess = () => {
      result = request.result;
    };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(new Error("Stockage plein ou indisponible."));
    tx.onabort = () => reject(new Error("La sauvegarde a été interrompue."));
  });
}
export async function persistMedia(uri: string, name: string): Promise<string> {
  if (!uri.startsWith("blob:") && !uri.startsWith("data:"))
    throw new Error("Seuls les médias locaux sont acceptés.");
  const blob = await (await fetch(uri)).blob();
  if (blob.size > 20 * 1024 * 1024)
    throw new Error("La pièce jointe dépasse 20 Mo.");
  const id = crypto.randomUUID();
  await operation("readwrite", (s) => s.put(blob, id));
  return PREFIX + id;
}
export async function mediaSize(uri: string) {
  return (await (await fetch(uri)).blob()).size;
}
export async function resolveMedia(uri: string) {
  if (!uri.startsWith(PREFIX))
    throw new Error("Ce média local n’est plus disponible.");
  const blob = await operation<Blob | undefined>("readonly", (s) =>
    s.get(uri.slice(PREFIX.length)),
  );
  if (!blob) throw new Error("Pièce jointe introuvable.");
  return URL.createObjectURL(blob);
}
export function releaseMedia(uri: string) {
  if (uri.startsWith("blob:")) URL.revokeObjectURL(uri);
}
export async function removeMedia(uri: string) {
  if (uri.startsWith(PREFIX))
    await operation("readwrite", (s) => s.delete(uri.slice(PREFIX.length)));
}
