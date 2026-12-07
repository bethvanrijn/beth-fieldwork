import assert from "node:assert/strict";
import test from "node:test";
import guestbook from "../api/guestbook.js";
import { submission } from "../guestbook/validation.mjs";

const entry = {
  name: "O'Brien",
  kind: "text",
  message: "I use < and > in notes.",
  token: "test",
};
test("preserves plain text and excludes owner fields, oversized input and incomplete signs", () => {
  assert.deepEqual(submission(entry), entry);
  for (const changes of [
    { reply: "yes" },
    { name: " " },
    { message: "x".repeat(601) },
    { token: "" },
    { kind: "doglang", message: ["love", "me"] },
    { kind: "doglang", message: ["good", "absent"] },
  ]) {
    assert.equal(submission({ ...entry, ...changes }), null);
  }
  const dog = { ...entry, kind: "doglang", message: ["love", "me", "you"] };
  assert.deepEqual(submission(dog), dog);
});
test("write checks fail closed before storage", async (t) => {
  process.env.GUESTBOOK_TURNSTILE_SECRET = "local-test-only";
  const headers = {
    origin: "https://bethbot.dev",
    "content-type": "application/json",
  };
  const res = {
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    json() {},
  };
  const verify = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ success: false }),
  );
  for (const [patch, status] of [
    [{ origin: "https://example.org" }, 403],
    [{ "content-type": "text/plain" }, 415],
    [{ "content-length": "8200" }, 413],
  ]) {
    await guestbook(
      { method: "POST", headers: { ...headers, ...patch }, body: entry },
      res,
    );
    assert.equal(res.code, status);
  }
  assert.equal(verify.mock.callCount(), 0);
  for (const verdict of [
    { success: false },
    { success: true, hostname: "example.org", action: "guestbook" },
    { success: true, hostname: "bethbot.dev", action: "other" },
  ]) {
    verify.mock.mockImplementation(async () => Response.json(verdict));
    await guestbook({ method: "POST", headers, body: entry }, res);
    assert.equal(res.code, 403);
  }
});

test("reply publication requires the dedicated credential and an exact entry target", async (t) => {
  const previous = process.env.GUESTBOOK_REPLY_KEY;
  process.env.GUESTBOOK_REPLY_KEY = "x".repeat(48);
  t.after(() => {
    if (previous === undefined) delete process.env.GUESTBOOK_REPLY_KEY;
    else process.env.GUESTBOOK_REPLY_KEY = previous;
  });
  const res = {
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    json() {},
    end() {},
  };
  const headers = { "content-type": "application/json" };
  await guestbook({ method: "PATCH", headers, body: {} }, res);
  assert.equal(res.code, 403);
  await guestbook(
    {
      method: "PATCH",
      headers: { ...headers, authorization: "Bearer " + "x".repeat(48) },
      body: { id: "invalid", target: "elsewhere", reply: "Hello" },
    },
    res,
  );
  assert.equal(res.code, 400);
});
