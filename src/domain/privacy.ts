import type { Campus, Position, Sheet, State } from "./types";

export const SELF = "me";
export function canReadSheet(
  sheet: Sheet,
  state: Pick<State, "blocked" | "people">,
) {
  if (sheet.hidden || state.blocked.includes(sheet.authorId)) return false;
  return (
    sheet.authorId === SELF ||
    sheet.visibility === "public" ||
    state.people.some(
      (p) => p.id === sheet.authorId && p.friendship === "accepted",
    )
  );
}
export function ghostIsEffective(
  settings: Pick<State, "ghost" | "revealAfter">,
  now = Date.now(),
) {
  return (
    settings.ghost ||
    (settings.revealAfter !== null && now < settings.revealAfter)
  );
}
export function distanceM(
  a: Pick<Position, "latitude" | "longitude">,
  b: Campus,
) {
  const rad = Math.PI / 180;
  const lat = (b.latitude - a.latitude) * rad;
  const lng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(lng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}
export function confidentlyInside(
  position: Position,
  campus: Campus | null,
  now = Date.now(),
) {
  if (!campus || !Number.isFinite(campus.radiusM) || campus.radiusM <= 0)
    return false;
  if (
    ![
      position.latitude,
      position.longitude,
      position.accuracy,
      position.timestamp,
      campus.latitude,
      campus.longitude,
    ].every(Number.isFinite)
  )
    return false;
  if (
    Math.abs(position.latitude) > 90 ||
    Math.abs(position.longitude) > 180 ||
    Math.abs(campus.latitude) > 90 ||
    Math.abs(campus.longitude) > 180
  )
    return false;
  if (
    position.accuracy <= 0 ||
    now - position.timestamp > 60000 ||
    position.timestamp > now + 5000
  )
    return false;
  return distanceM(position, campus) + position.accuracy < campus.radiusM;
}
export function maySharePosition(
  position: Position,
  campus: Campus | null,
  settings: Pick<State, "ghost" | "revealAfter" | "visibility">,
  consent: boolean,
  verified: boolean,
  now = Date.now(),
) {
  return (
    consent &&
    verified &&
    settings.visibility !== "private" &&
    !ghostIsEffective(settings, now) &&
    confidentlyInside(position, campus, now)
  );
}
export function publicRanking(state: State) {
  const scores = new Map<string, number>();
  for (const sheet of state.sheets) {
    if (sheet.visibility !== "public" || !canReadSheet(sheet, state)) continue;
    scores.set(sheet.authorId, (scores.get(sheet.authorId) ?? 0) + sheet.likes);
  }
  return [...scores].sort((a, b) => b[1] - a[1]);
}
export function canOpenConversation(
  conversation: State["conversations"][number],
  state: State,
) {
  if (conversation.memberIds.some((id) => state.blocked.includes(id)))
    return false;
  if (conversation.sheetId) {
    const sheet = state.sheets.find((s) => s.id === conversation.sheetId);
    return !!sheet && canReadSheet(sheet, state);
  }
  return (
    conversation.memberIds.length > 2 ||
    conversation.memberIds
      .filter((id) => id !== SELF)
      .every((id) =>
        state.people.some((p) => p.id === id && p.friendship === "accepted"),
      )
  );
}
