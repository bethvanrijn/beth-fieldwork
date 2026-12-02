# Public interfaces

All resources are generated as static files during `pnpm build`. The public origin defaults to `https://beth-fieldwork.vercel.app`. Set `SITE_URL` to the HTTPS origin of a new permanent domain before building to change canonicals, feeds, social metadata and the sitemap together.

| Path | Representation |
| --- | --- |
| `/feed.xml` | RSS 2.0 with permanent entry IDs, publication dates, summaries and tags for Field Notes, Workshop, Laboratory, Ventures and Logbook. |
| `/sitemap.xml` | XML sitemap listing the canonical pages. |
| `/robots.txt` | Crawling policy and the sitemap URL. |
| `/projects.json` | JSON object with integer `version` and a `projects` array. Each entry contains `kind`, `slug`, `title`, `description`, ISO `date`, `tags`, `lifecycle`, `url`, and `links` pairs with `label` and `url`. The index includes workshop projects and lab experiments. |
| `/notes/<slug>.md` | Title, byline, publication date, and the original Markdown body of a published essay. |
| `/llms.txt` | Short Markdown directory for readers and agents. |

Readers can use ordinary HTTP GET requests without credentials. Interfaces are read-only and update when the site is built and deployed. The content loader filters by publication state before any interface is generated.

The static host sends a content security policy that limits scripts, fonts and connections to the same origin. The framework emits inline bootstrap scripts, and the instrument and renderer use inline styling. The policy disallows inline event handlers, third-party scripts, plugins, framing, and form submissions. Correspondence leaves the site through a public link.
