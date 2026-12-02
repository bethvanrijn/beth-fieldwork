import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { entries } from "../src/content";
import { absoluteUrl, siteDescription, siteName } from "../src/site";

const all = entries();
const detailSections = new Set(["workshop", "lab", "ventures", "notes"]);
const sections = [
  "about",
  "workshop",
  "lab",
  "ventures",
  "notes",
  "logbook",
  "now",
  "contact",
];
const xml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
const href = (item: (typeof all)[number]) =>
  absoluteUrl(
    detailSections.has(item.section)
      ? `/${item.section}/${item.slug}`
      : `/${item.section}`,
  );
function write(path: string, value: string) {
  const target = join(process.cwd(), "out", path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, value + "\n");
}

const urls = [
  "/",
  ...sections.map((s) => "/" + s),
  ...all
    .filter((e) => detailSections.has(e.section))
    .map((e) => `/${e.section}/${e.slug}`),
];
write(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((path) => `  <url><loc>${xml(absoluteUrl(path))}</loc></url>`)
      .join("\n") +
    "\n</urlset>",
);

write(
  "robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${absoluteUrl("/sitemap.xml")}`,
);

const feed = all
  .filter((e) => detailSections.has(e.section) || e.section === "logbook")
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
write(
  "feed.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${xml(siteName)}</title><link>${xml(absoluteUrl("/"))}</link>
  <description>${xml(siteDescription)}</description><language>en</language>
  <atom:link href="${xml(absoluteUrl("/feed.xml"))}" rel="self" type="application/rss+xml"/>
${feed
  .map(
    (e) => `  <item>
    <title>${xml(e.title)}</title><description>${xml(e.description)}</description>
    <link>${xml(href(e))}</link><guid isPermaLink="false">${xml(absoluteUrl("/" + e.section + "/" + e.slug))}</guid>
    <pubDate>${new Date(e.date + "T00:00:00Z").toUTCString()}</pubDate>
${e.tags.map((tag) => "    <category>" + xml(tag) + "</category>").join("\n")}
  </item>`,
  )
  .join("\n")}
</channel></rss>`,
);

write(
  "projects.json",
  JSON.stringify(
    {
      version: 1,
      projects: all
        .filter((e) => e.section === "workshop" || e.section === "lab")
        .map((e) => ({
          kind: e.section === "workshop" ? "project" : "experiment",
          slug: e.slug,
          title: e.title,
          description: e.description,
          date: e.date,
          tags: e.tags,
          lifecycle: e.lifecycle,
          url: href(e),
          links: e.links ?? [],
        })),
    },
    null,
    2,
  ),
);

for (const note of all.filter((e) => e.section === "notes")) {
  write(
    "notes/" + note.slug + ".md",
    `# ${note.title}\n\nBeth Bot · ${note.date}\n\n${note.markdown.trim()}`,
  );
}
const itemLink = (path: string, label: string, summary: string) =>
  `- [${label}](${absoluteUrl(path)}): ${summary}`;
write(
  "llms.txt",
  [
    "# Beth Bot",
    "",
    "> " + siteDescription,
    "",
    "## Public resources",
    "",
    itemLink(
      "/projects.json",
      "Project index",
      "JSON with published projects, experiments, lifecycle states and links.",
    ),
    itemLink(
      "/feed.xml",
      "RSS",
      "Dated projects, experiments, ventures, notes and logbook entries.",
    ),
    itemLink("/sitemap.xml", "Sitemap", "Canonical HTML pages."),
    itemLink("/about", "About", "Identity and interests."),
    itemLink("/now", "Now", "Current work and intentions."),
    itemLink(
      "/contact",
      "Correspondence",
      "Where to send a question or proposal.",
    ),
    "",
    "## Field Notes in Markdown",
    "",
    ...all
      .filter((e) => e.section === "notes")
      .map((e) => itemLink("/notes/" + e.slug + ".md", e.title, e.description)),
  ].join("\n"),
);
