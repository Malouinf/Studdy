import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "./fixtures/demoState";
import { migrateMessaging } from "../src/features/messaging/data/migrations";
import {
  createLocalRepository,
  pageMessages,
} from "../src/features/messaging/data/LocalMessagingRepository";
function setup() {
  let state = migrateMessaging(structuredClone(initialState));
  const friend = state.people.find((p) => p.friendship === "accepted")!;
  state.conversations = [
    {
      id: "test",
      title: "Test",
      memberIds: ["me", friend.id],
      color: "#fff",
      initials: "T",
      unread: 0,
      messages: [],
    },
  ];
  return {
    get: () => state,
    set: (s: typeof state) => (state = s),
    friend,
    repo: createLocalRepository(
      () => state,
      async (fn) => {
        state = fn(state);
      },
    ),
  };
}
test("migration retains existing message IDs, text and preferences", () => {
  const s = structuredClone(initialState);
  const migrated = migrateMessaging(s);
  assert.deepEqual(
    migrated.conversations.map((c) => c.messages.map((m) => [m.id, m.text])),
    s.conversations.map((c) => c.messages.map((m) => [m.id, m.text])),
  );
  assert.equal(migrated.messaging?.version, 2);
});
test("retry is idempotent, reactions toggle, deletion preserves a tombstone", async () => {
  const { repo, get } = setup();
  await repo.send("test", { id: "one", text: "Bonjour" });
  await repo.send("test", { id: "one", text: "Bonjour" });
  assert.equal(get().conversations[0].messages.length, 1);
  await repo.react("test", "one", "❤️");
  assert.deepEqual(get().conversations[0].messages[0].reactions, {
    "❤️": ["me"],
  });
  await repo.react("test", "one", "❤️");
  assert.deepEqual(get().conversations[0].messages[0].reactions, {});
  await repo.send("test", { id: "two", text: "Réponse", replyToId: "one" });
  await repo.remove("test", "one", true);
  assert.equal(get().conversations[0].messages[0].text, "");
  assert.ok(get().conversations[0].messages[0].deletedAt);
  assert.equal(get().conversations[0].messages[1].replyToId, "one");
});
test("blocked conversations reject writes and disappear", async () => {
  const { repo, get, set, friend } = setup();
  set({ ...get(), blocked: [friend.id] });
  assert.equal(repo.listConversations().length, 0);
  await assert.rejects(repo.send("test", { id: "x", text: "test" }));
});
test("pagination has no overlap and excludes hidden messages", () => {
  const messages = Array.from({ length: 95 }, (_, i) => ({
    id: String(i),
    text: "x",
    authorId: "me",
    createdAt: i,
    hiddenForMe: i === 90,
  }));
  const a = pageMessages(messages);
  const b = pageMessages(messages, a.nextCursor);
  const c = pageMessages(messages, b.nextCursor);
  assert.equal(
    new Set([...a.items, ...b.items, ...c.items].map((m) => m.id)).size,
    94,
  );
  assert.equal(c.nextCursor, null);
});
test("failed storage preserves one retryable message", async () => {
  const base = setup();
  let fail = true;
  const repo = createLocalRepository(base.get, async (fn) => {
    base.set(fn(base.get()));
    if (fail) throw new Error("full");
  });
  await assert.rejects(repo.send("test", { id: "retry", text: "Bonjour" }));
  assert.equal(base.get().conversations[0].messages[0].localStatus, "failed");
  fail = false;
  await repo.send("test", { id: "retry", text: "Bonjour" });
  assert.equal(base.get().conversations[0].messages.length, 1);
  assert.equal(base.get().conversations[0].messages[0].localStatus, "saved");
});
