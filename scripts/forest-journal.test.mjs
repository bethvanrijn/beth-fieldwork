import assert from "node:assert/strict";
import test from "node:test";
import { createJournal, milestones } from "../app/forest/journal.ts";

test("visits accumulate once across reloads, concurrent writers and pauses", (t) => {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const records = new Map(),
    events = new EventTarget();
  const storage = {
    get length() {
      return records.size;
    },
    key(i) {
      return [...records.keys()][i] ?? null;
    },
    getItem(key) {
      return records.get(key) ?? null;
    },
    setItem(key, item) {
      records.set(key, item);
    },
  };
  // Each test file runs in its own process. Use an in-memory browser for this ledger check.
  Object.defineProperty(globalThis, "localStorage", {
    value: storage,
    configurable: true,
  });
  globalThis.window = Object.assign(events, { setInterval });
  const notifications = [];
  const first = createJournal(
    (title) => notifications.push(title),
    () => {},
  );
  t.after(first.dispose);
  const second = createJournal(
    () => {},
    () => {},
  );
  t.after(second.dispose);
  first.start();
  first.walk(49);
  now += 59900;
  first.spot("Huemul");
  first.spot("Huemul");
  first.pause();
  now += 300000;
  first.walk(100);
  assert.deepEqual(first.snapshot().progress, {
    metres: 49,
    seconds: 59.9,
    sightings: ["Huemul"],
  });
  assert.deepEqual(notifications, ["Huemul"]);
  first.start();
  first.walk(1);
  now += 200;
  first.pause();
  assert.ok(notifications.includes("First footsteps · A quiet minute"));
  second.start();
  second.walk(950);
  second.spot("Scarlet macaw");
  now += 1140000;
  second.pause();
  const restored = createJournal(
    () => assert.fail("Old achievements must not fire again"),
    () => {},
  );
  t.after(restored.dispose);
  const p = restored.snapshot().progress;
  assert.equal(p.metres, 1000);
  assert.ok(Math.abs(p.seconds - 1200.1) < 1e-8);
  assert.deepEqual(new Set(p.sightings), new Set(["Huemul", "Scarlet macaw"]));
  assert.ok(milestones.every((m) => p[m.unit] >= m.goal));
});
