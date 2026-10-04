import { test } from "node:test";
import assert from "node:assert/strict";
import {
  confidentlyInside,
  ghostIsEffective,
  maySharePosition,
  canReadSheet,
  canOpenConversation,
  publicRanking,
} from "../src/domain/privacy";
import { initialState } from "./fixtures/demoState";
const now = 1_000_000;
const campus = { latitude: 48.895811, longitude: 2.099729, radiusM: 95 };
const position = {
  latitude: campus.latitude,
  longitude: campus.longitude,
  accuracy: 10,
  timestamp: now,
};
test("missing campus, outside position and uncertainty touching the boundary fail closed", () => {
  assert.equal(confidentlyInside(position, null, now), false);
  assert.equal(
    confidentlyInside({ ...position, latitude: 49 }, campus, now),
    false,
  );
  assert.equal(
    confidentlyInside({ ...position, accuracy: 95 }, campus, now),
    false,
  );
  assert.equal(confidentlyInside(position, campus, now), true);
});
test("stale, future, invalid and zero-accuracy fixes cannot be shared", () => {
  for (const override of [
    { timestamp: now - 60001 },
    { timestamp: now + 5001 },
    { latitude: NaN },
    { longitude: 181 },
    { accuracy: Infinity },
    { accuracy: 0 },
    { accuracy: -1 },
  ])
    assert.equal(
      confidentlyInside({ ...position, ...override }, campus, now),
      false,
    );
});
test("consent, verified account and visibility are all mandatory", () => {
  const settings = {
    ghost: false,
    revealAfter: null,
    visibility: "friends" as const,
  };
  assert.equal(
    maySharePosition(position, campus, settings, true, true, now),
    true,
  );
  assert.equal(
    maySharePosition(position, campus, settings, false, true, now),
    false,
  );
  assert.equal(
    maySharePosition(position, campus, settings, true, false, now),
    false,
  );
  assert.equal(
    maySharePosition(
      position,
      campus,
      { ...settings, visibility: "private" },
      true,
      true,
      now,
    ),
    false,
  );
});
test("Ghost overrides public visibility and deactivation has a 30-second delay", () => {
  assert.equal(
    maySharePosition(
      position,
      campus,
      { ghost: true, revealAfter: null, visibility: "public" },
      true,
      true,
      now,
    ),
    false,
  );
  const settings = { ghost: false, revealAfter: now + 30000 };
  assert.equal(ghostIsEffective(settings, now + 29999), true);
  assert.equal(ghostIsEffective(settings, now + 30000), false);
  assert.equal(
    ghostIsEffective({ ...settings, ghost: true }, now + 31000),
    true,
  );
});
test("removing friendship immediately revokes access to private sheets", () => {
  const state = structuredClone(initialState);
  const sheet = state.sheets.find((s) => s.visibility === "friends")!;
  assert.equal(canReadSheet(sheet, state), true);
  state.people = state.people.map((p) => ({ ...p, friendship: "none" }));
  assert.equal(canReadSheet(sheet, state), false);
});
test("blocked users disappear from public sheets, conversations and ranking", () => {
  const state = structuredClone(initialState);
  state.blocked = ["ines"];
  assert.equal(canReadSheet(state.sheets[0], state), false);
  assert.equal(canOpenConversation(state.conversations[0], state), false);
  assert.equal(
    publicRanking(state).some(([id]) => id === "ines"),
    false,
  );
});
test("private and hidden contributions do not count in public ranking", () => {
  const state = structuredClone(initialState);
  assert.equal(publicRanking(state).find(([id]) => id === "ines")?.[1], 42);
  state.sheets[0].hidden = true;
  assert.equal(
    publicRanking(state).some(([id]) => id === "ines"),
    false,
  );
});
test("sheet discussions lose access when source visibility is revoked", () => {
  const state = structuredClone(initialState);
  state.people = [];
  assert.equal(
    canOpenConversation(
      {
        id: "test",
        title: "Test",
        color: "",
        initials: "",
        memberIds: ["me", "ines"],
        unread: 0,
        sheetId: "s5",
        messages: [],
      },
      state,
    ),
    false,
  );
});
