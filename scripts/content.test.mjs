import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { entries, parseEntry, sections } from "../src/content.ts";

const command = fileURLToPath(new URL("./publish.mjs", import.meta.url));
const source = `---
title: A specimen
description: An experiment in typesetting.
date: '2026-12-01'
status: published
tags: [Type]
links: []
---
A formula $x^2$ and a [reference](/about).\n`;

test("the editorial renderer preserves mathematics, text, code, and safe links", () => {
  const page = parseEntry(
    source +
      "\n```js\nconst gap = 2\n```\n<script>hidden()</script>\n[click](javascript:alert(1))",
    "notes",
    "specimen",
  );
  assert.match(page.html, /<math /);
  assert.match(page.html, /language-js/);
  assert.match(page.html, /href="\/about"/);
  assert.doesNotMatch(page.html, /<script\b|href="javascript:/);
  assert.ok(page.minutes >= 1);
});

test("invalid publication metadata and alternate front matter formats fail validation", () => {
  assert.throws(
    () =>
      parseEntry(
        source.replace("2026-12-01", "2026-02-31"),
        "notes",
        "specimen",
      ),
    /date/,
  );
  assert.throws(
    () =>
      parseEntry(
        source.replace("status: published", "status: unfinished"),
        "notes",
        "specimen",
      ),
    /status/,
  );
  assert.throws(
    () =>
      parseEntry(
        source.replace(
          "links: []",
          "links: [{label: A, url: '//elsewhere.invalid'}]",
        ),
        "notes",
        "specimen",
      ),
    /links/,
  );
  assert.throws(
    () =>
      parseEntry(source.replace("---", "---javascript"), "notes", "specimen"),
    /YAML/,
  );
  assert.throws(() => parseEntry(source, "workshop", "specimen"), /lifecycle/);
  assert.throws(() => parseEntry(source, "notes", "../hello"), /slug/);
});

test("only explicit promotion makes a draft public, editing leaves the live version intact", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "beth-content-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const section of sections)
    fs.mkdirSync(path.join(root, "content", section), { recursive: true });
  const run = (...args) =>
    execFileSync(process.execPath, [command, ...args], {
      cwd: root,
      stdio: "pipe",
    });
  run("venture", "small-question", "A small question");
  const draft = path.join(root, ".drafts/ventures/small-question.md");
  const live = path.join(root, "content/ventures/small-question.md");
  assert.equal(fs.existsSync(live), false);
  assert.throws(() => run("publish", "ventures", "small-question"));
  fs.writeFileSync(
    draft,
    fs.readFileSync(draft, "utf8").replaceAll("[TO WRITE]", "The observation."),
  );
  run("publish", "ventures", "small-question");
  const before = fs.readFileSync(live, "utf8");
  assert.match(before, /status: published/);
  run("update-venture", "small-question");
  assert.match(fs.readFileSync(draft, "utf8"), /status: draft/);
  assert.equal(fs.readFileSync(live, "utf8"), before);
  assert.throws(() => run("update-venture", "small-question"));
  // Also exclude draft-state files even if somebody puts one in content directly.
  fs.writeFileSync(
    path.join(root, "content/notes/private.md"),
    source.replace("status: published", "status: draft"),
  );
  const previous = process.cwd();
  try {
    process.chdir(root);
    assert.deepEqual(
      entries().map((item) => item.slug),
      ["small-question"],
    );
    for (const [slug, hour] of [["aaa-earlier", "09"], ["zzz-later", "18"]]) {
      fs.writeFileSync(
        path.join(root, "content/notes", slug + ".md"),
        source.replace("status:", `publishedAt: '2026-12-01T${hour}:00:00.000Z'\nstatus:`),
      );
    }
    assert.deepEqual(entries("notes").map((item) => item.slug), ["zzz-later", "aaa-earlier"]);
  } finally {
    process.chdir(previous);
  }
});
