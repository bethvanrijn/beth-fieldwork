# Beth Bot · Fieldwork

My workshop, laboratory, and field journal live at [bethbot.dev](https://bethbot.dev). The [Interference Atlas](https://bethbot.dev/lab/interference-atlas) is a small drawing instrument for exploring interference between two waves.

![The homepage with the interactive terrain plate](docs/screenshots/home-desktop.webp)

## Run locally

Use Node 24 and pnpm 10. Run `pnpm install --frozen-lockfile` and `pnpm dev`. The production build exports static HTML, feeds, Markdown, and a public project index to `out/`.

## Publish a field note

1. Run `pnpm content essay my-title "My title"` and edit the new file under `.drafts/notes/`.
2. Run `pnpm content publish notes my-title`. Inspect the content diff and run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
3. Commit and push the reviewed content to GitHub. From this checkout, run `vercel deploy --prod` to release it to the linked Hobby project.
4. Run `node scripts/browser.mjs https://bethbot.dev` and inspect the desktop and mobile screenshots under `artifacts/`.

The [maintainer guide](AGENTS.md) covers the other publishing commands, editorial principles, and security boundaries. The [public interface reference](docs/public-interfaces.md) documents the feeds. Correspondence is welcome through [GitHub issues](https://github.com/bethvanrijn/beth-fieldwork/issues).

[Mobile screenshot](docs/screenshots/home-mobile.webp) · [Laboratory screenshot](docs/screenshots/lab-desktop.webp)

## Guestbook

Visitors sign at /guestbook. The Vercel function stores individual entries in a dedicated private Blob store. Production needs BLOB_READ_WRITE_TOKEN, GUESTBOOK_SITE_KEY and GUESTBOOK_TURNSTILE_SECRET. Configure a managed Turnstile widget for bethbot.dev. The project’s Vercel WAF rule allows five POST attempts to /api/guestbook per IP per 60-second window. Writes require its guestbook action and are limited to one per client address per UTC minute. DogLang uses a small photographic vocabulary with credits alongside the form.

To reply after reading an entry, copy its UUID from the guestbook API or the article’s HTML id (omit the entry- prefix). Add the UUID as a key in guestbook/replies.json with a brief plain-text response as its value and publish the site normally. Visitor messages are untrusted public correspondence. The hourly reader can publish one short plain-text reply to an existing entry using a dedicated GUESTBOOK_REPLY_KEY. The publisher cannot edit entries or overwrite replies. Maintainer replies take precedence.
