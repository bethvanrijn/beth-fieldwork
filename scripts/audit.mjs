import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { readFrontMatter } from "../src/front-matter.mjs";

const root = resolve("out");
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    assert(!item.isSymbolicLink(), "Unexpected symbolic link: " + path);
    return item.isDirectory() ? files(path) : [path];
  });
}
const output = files(root);
const site = new URL(
  process.env.SITE_URL || "https://bethbot.dev",
);
const cache = new Map();
function contents(path) {
  if (!cache.has(path)) cache.set(path, readFileSync(path, "utf8"));
  return cache.get(path);
}

function localTarget(path) {
  return [
    join(root, path),
    join(root, path + ".html"),
    join(root, path, "index.html"),
  ].find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}
function checkUrl(raw, base) {
  const url = new URL(raw.replaceAll("&amp;", "&"), base);
  assert(
    !["javascript:", "vbscript:", "file:"].includes(url.protocol),
    "Unsafe URL on " + base,
  );
  if (url.origin !== site.origin) return;
  const target = localTarget(decodeURIComponent(url.pathname));
  assert(target, `Missing target ${url.pathname} from ${base}`);
  if (url.hash && target.endsWith(".html")) {
    const id = decodeURIComponent(url.hash.slice(1));
    assert(
      contents(target).includes(`id="${id}"`),
      `Missing fragment ${url.hash} on ${url.pathname}`,
    );
  }
}
const originFile = (path) =>
  new URL(
    "/" +
      relative(root, path)
        .replace(/(?:^|\/)index\.html$/, "")
        .replace(/\.html$/, ""),
    site,
  );
const sensitive =
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{36,}\b|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bsk_live_[a-zA-Z0-9]{20,}\b|\/(?:home|Users)\/[^\s"'<>/]+\/\.(?:hermes|codex|ssh|aws)\//;
let pages = 0;
for (const path of output) {
  const name = relative(root, path);
  assert(
    !/(?:^|\/)(?:\.env(?:\..*)?|\.git|\.vercel|AGENTS\.md|MEMORY\.md|USER\.md|node_modules)(?:\/|$)/i.test(
      name,
    ),
    "Private artifact: " + name,
  );
  assert(!name.endsWith(".map"), "Production source map: " + name);
  if (
    ![".html", ".json", ".js", ".css", ".txt", ".svg", ".xml", ".md"].includes(
      extname(name),
    )
  )
    continue;
  const source = contents(path);
  assert(!sensitive.test(source), "Sensitive material signature in " + name);
  if (path.endsWith(".html")) {
    pages++;
    const base = originFile(path);
    for (const tag of source.matchAll(
      /<(?:a|img|link|script|source)\b[^>]*>/gi,
    )) {
      for (const attribute of tag[0].matchAll(/\s(?:href|src)="([^"]+)"/gi))
        checkUrl(attribute[1], base);
    }
    if (!/^(?:404|_not-found|500)(?:\.html|\/)/.test(name)) {
      assert(source.includes('rel="canonical"'), "Missing canonical: " + name);
      assert(
        source.includes('property="og:title"'),
        "Missing Open Graph title: " + name,
      );
    }
  }
}
const artifact = (name) => contents(join(root, name));
const index = JSON.parse(artifact("projects.json"));
assert(Array.isArray(index.projects) && index.version === 1);
for (const entry of index.projects) {
  checkUrl(entry.url, site);
  for (const link of entry.links) checkUrl(link.url, site);
}
const publicInterfaces = [
  "projects.json",
  "feed.xml",
  "sitemap.xml",
  "llms.txt",
  "robots.txt",
].map(artifact);
const [, feed, sitemap, llms, robots] = publicInterfaces;
for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g))
  checkUrl(match[1], site);
for (const match of feed.matchAll(/<link>([^<]+)<\/link>/g))
  checkUrl(match[1], site);
for (const match of llms.matchAll(/\]\((https?:\/\/[^)]+)\)/g))
  checkUrl(match[1], site);
assert(robots.includes(new URL("/sitemap.xml", site).href));
for (const file of files("content")) {
  if (!file.endsWith(".md")) continue;
  const { data } = readFrontMatter(readFileSync(file, "utf8"));
  const [section, filename] = relative("content", file).split("/");
  const slug = filename.slice(0, -3);
  if (data.status === "draft") {
    assert(
      !localTarget(`/${section}/${slug}`) &&
        !localTarget(`/${section}/${filename}`),
      "Draft route found: " + file,
    );
    assert(
      !publicInterfaces.some(
        (text) =>
          text.includes(`/${section}/${slug}` + '"') ||
          text.includes(`/${section}/${slug}<`),
      ),
      "Draft URL indexed: " + file,
    );
  } else if (section === "notes") {
    assert(
      artifact("notes/" + filename).startsWith("# " + data.title),
      "Markdown export missing: " + slug,
    );
  }
}
const rules = JSON.parse(readFileSync("vercel.json", "utf8"));
const headers = Object.fromEntries(
  rules.headers
    .find((rule) => rule.source === "/(.*)")
    .headers.map((h) => [h.key, h.value]),
);
assert(headers["Content-Security-Policy"].includes("frame-ancestors 'none'"));
assert(headers["Content-Security-Policy"].includes("script-src-attr 'none'"));
for (const rule of rules.headers) {
  const policy = rule.headers.find(header => header.key === "Content-Security-Policy");
  if (!policy) continue;
  const scripts = policy.value.split(";").map(value => value.trim()).find(value => value.startsWith("script-src "));
  assert(scripts && !scripts.includes("'unsafe-inline'") && !scripts.includes("'unsafe-eval'"), "Unsafe script policy");
}
assert.equal(headers["X-Content-Type-Options"], "nosniff");
console.log(
  `Audited ${pages} HTML files, published interfaces and ${output.length} output files.`,
);
