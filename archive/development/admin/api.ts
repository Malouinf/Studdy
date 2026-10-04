import { supabase } from "../auth/client";
export type DevStatus = { admin: boolean; enabled: boolean };
export type DevUser = {
  id: string;
  email: string;
  name: string;
  created_at: string;
  last_sign_in_at: string | null;
  sharing: boolean;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  updated_at: string | null;
};
export type Snapshot = {
  enabled: boolean;
  users: DevUser[];
  server_time: string;
};
export async function devCall<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  if (!supabase) throw new Error("Supabase indisponible.");
  const { data, error } = await supabase.rpc("oemp_dev", { action, payload });
  if (error) throw error;
  return data as T;
}
export function visiblePositions(users: DevUser[], now = Date.now()) {
  return users.filter(
    (u) =>
      u.sharing &&
      u.latitude !== null &&
      u.longitude !== null &&
      u.updated_at &&
      now - new Date(u.updated_at).getTime() < 60000,
  );
}
