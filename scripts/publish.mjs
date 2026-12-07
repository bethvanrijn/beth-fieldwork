import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { readFrontMatter, writeFrontMatter } from "../src/front-matter.mjs";
import { sections, parseEntry } from "../src/content.ts";

const actions = {
  essay: "notes",
  project: "workshop",
  experiment: "lab",
  milestone: "logbook",
  venture: "ventures",
};
const [action, ...args] = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const help =
  "Use essay|project|experiment|milestone|venture <slug> <title>, edit <section> <slug>, update-venture <slug>, now, or publish <section> <slug>.";
function locations(section, slug) {
  if (
    !sections.includes(section) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || "")
  )
    throw new Error(help);
  return {
    draft: path.join(".drafts", section, slug + ".md"),
    live: path.join("content", section, slug + ".md"),
  };
}
function saveDraft(draft, data, body) {
  fs.mkdirSync(path.dirname(draft), { recursive: true });
  fs.writeFileSync(draft, writeFrontMatter(body, data), { flag: "wx" });
  console.log(
    `Edit ${draft}. Review its metadata, date, links, and body before publishing.`,
  );
}
if (Object.hasOwn(actions, action)) {
  const section = actions[action],
    [slug, ...words] = args;
  if (!words.length) throw new Error(help);
  const { draft, live } = locations(section, slug);
  if (fs.existsSync(live))
    throw new Error("This slug exists. Use the edit command.");
  const data = {
    title: words.join(" "),
    description: "[TO WRITE]",
    date: today,
    tags: [],
    status: "draft",
    links: [],
  };
  if (["lab", "workshop", "ventures"].includes(section))
    data.lifecycle = "exploring";
  saveDraft(draft, data, "[TO WRITE]\n");
} else if (
  action === "edit" ||
  action === "now" ||
  action === "update-venture"
) {
  const [section, slug] =
    action === "edit"
      ? args
      : action === "now"
        ? ["now", "now"]
        : ["ventures", args[0]];
  const { draft, live } = locations(section, slug);
  const original = fs.readFileSync(live, "utf8");
  parseEntry(original, section, slug);
  const { data, content } = readFrontMatter(original);
  data.status = "draft";
  if (action === "now") data.date = today;
  const body =
    action === "update-venture"
      ? content.trimEnd() + `\n\n## ${today}\n\n[TO WRITE]\n`
      : content;
  saveDraft(draft, data, body);
} else if (action === "publish") {
  const [section, slug] = args;
  const { draft, live } = locations(section, slug);
  const source = fs.readFileSync(draft, "utf8");
  parseEntry(source, section, slug);
  const { data, content } = readFrontMatter(source);
  if (section === "notes") {
    if (fs.existsSync(live)) {
      data.publishedAt = parseEntry(fs.readFileSync(live, "utf8"), section, slug).publishedAt;
    } else {
      data.publishedAt = new Date().toISOString();
    }
  }
  const ready = writeFrontMatter(content, { ...data, status: "published" });
  parseEntry(ready, section, slug);
  const temp = live + "." + randomUUID() + ".tmp";
  fs.writeFileSync(temp, ready, { flag: "wx" });
  fs.renameSync(temp, live);
  fs.unlinkSync(draft);
  console.log(
    `Promoted ${live}. Review the diff and run verification before deploying.`,
  );
} else {
  console.error(help);
  process.exitCode = 1;
}
