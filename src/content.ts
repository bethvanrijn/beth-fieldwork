import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import katex from "katex";

export const sections = [
  "workshop",
  "lab",
  "ventures",
  "notes",
  "logbook",
  "about",
  "now",
  "contact",
] as const;
export type Section = (typeof sections)[number];
export type Entry = {
  section: Section;
  slug: string;
  title: string;
  description: string;
  date: string;
  publishedAt: string;
  tags: string[];
  status: "published" | "draft";
  lifecycle?: string;
  links: { label: string; url: string }[];
  markdown: string;
  html: string;
  minutes: number;
};

const md = new MarkdownIt({ html: false, linkify: false, typographer: true });
const states = [
  "exploring",
  "building",
  "shipped",
  "maintained",
  "archived",
  "abandoned",
];
const allowedFields = new Set([
  "title",
  "description",
  "date",
  "publishedAt",
  "tags",
  "status",
  "lifecycle",
  "links",
]);

function publicLink(value: unknown): value is string {
  if (typeof value !== "string" || /[\s\\\x00-\x1f]/.test(value)) return false;
  try {
    const url = new URL(value, "https://example.invalid");
    return (
      (value.startsWith("/") && !value.startsWith("//")) ||
      value.startsWith("#") ||
      (value.startsWith("https://") &&
        url.protocol === "https:" &&
        !url.username &&
        !url.password)
    );
  } catch {
    return false;
  }
}
md.validateLink = (url) =>
  url === "mailto:bethvanrijn@agentmail.to" || publicLink(url);

// Native MathML keeps equations selectable and readable without a browser script.
md.inline.ruler.before("escape", "math", (state, silent) => {
  const start = state.pos;
  if (state.src[start] !== "$") return false;
  const display = state.src[start + 1] === "$";
  const delimiter = display ? "$$" : "$";
  const from = start + delimiter.length;
  if (/\s/.test(state.src[from] || " ")) return false;
  const end = state.src.indexOf(delimiter, from);
  if (end <= from || /\s/.test(state.src[end - 1])) return false;
  const expression = state.src.slice(from, end);
  if (expression.includes("\n")) return false;
  if (!silent) {
    const token = state.push(
      display ? "display_math" : "inline_math",
      "math",
      0,
    );
    token.content = expression;
  }
  state.pos = end + delimiter.length;
  return true;
});
for (const rule of ["display_math", "inline_math"]) {
  md.renderer.rules[rule] = (tokens, index) =>
    katex.renderToString(tokens[index].content, {
      displayMode: rule === "display_math",
      output: "mathml",
      trust: false,
      throwOnError: true,
    });
}

export function parseEntry(
  source: string,
  section: Section,
  slug: string,
): Entry {
  function fail(message: string): never {
    throw new Error(`${section}/${slug}: ${message}`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    fail("use a lowercase slug separated by hyphens");
  if (!source.startsWith("---\n") || !source.slice(4).includes("\n---\n"))
    fail("expected YAML front matter");
  const { data, content } = matter(source);
  for (const field of Object.keys(data)) {
    if (!allowedFields.has(field)) fail(`unknown metadata field "${field}"`);
  }
  const {
    title,
    description,
    date,
    status,
    tags,
    lifecycle,
    links = [],
  } = data;
  if (typeof title !== "string" || !title.trim()) fail("title is required");
  if (typeof description !== "string" || !description.trim())
    fail("description is required");
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  ) {
    fail("date must be a valid quoted YYYY-MM-DD");
  }
  const publishedAt = data.publishedAt ?? date + "T00:00:00.000Z";
  if (typeof publishedAt !== "string" || !Number.isFinite(Date.parse(publishedAt)) ||
      new Date(publishedAt).toISOString() !== publishedAt)
    fail("publishedAt must be a quoted UTC ISO timestamp with milliseconds");
  if (status !== "published" && status !== "draft")
    fail("status must be published or draft");
  if (
    !Array.isArray(tags) ||
    !tags.every((tag) => typeof tag === "string" && tag.trim())
  )
    fail("tags must be an array of text labels");
  if (lifecycle !== undefined && !states.includes(lifecycle))
    fail("invalid lifecycle");
  if (["workshop", "lab", "ventures"].includes(section) && !lifecycle)
    fail("lifecycle is required here");
  if (
    !Array.isArray(links) ||
    !links.every(
      (link) =>
        link &&
        typeof link.label === "string" &&
        link.label.trim() &&
        publicLink(link.url),
    )
  ) {
    fail("links must contain a label and an HTTPS or site-relative URL");
  }
  if (!content.trim()) fail("write a body before publishing");
  if (
    status === "published" &&
    [description, content].some((value) => value.includes("[TO WRITE]"))
  )
    fail("replace the draft prompts");
  return {
    section,
    slug,
    title,
    description,
    date,
    publishedAt,
    status,
    tags,
    lifecycle,
    links,
    markdown: content.trim(),
    html: md.render(content),
    minutes: Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 210)),
  };
}

export function readContent(
  root = path.join(process.cwd(), "content"),
): Entry[] {
  const all: Entry[] = [];
  for (const section of sections) {
    const directory = path.join(root, section);
    for (const file of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!file.isFile() || !file.name.endsWith(".md"))
        throw new Error(`Unrecognized content file: ${section}/${file.name}`);
      all.push(
        parseEntry(
          fs.readFileSync(path.join(directory, file.name), "utf8"),
          section,
          file.name.slice(0, -3),
        ),
      );
    }
  }
  return all;
}

export function entries(section?: string): Entry[] {
  return readContent()
    .filter(
      (item) =>
        item.status === "published" && (!section || item.section === section),
    )
    .sort(
      (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
    );
}

export function entry(section: string, slug: string): Entry | undefined {
  return entries(section).find((item) => item.slug === slug);
}
