"use client";
import Script from "next/script";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import signs from "../../guestbook/signs.json";

type Sign = keyof typeof signs;
type Entry = {
  id: string;
  name: string;
  date: string;
  reply: string | null;
} & ({ kind: "text"; message: string } | { kind: "doglang"; message: Sign[] });
type Page = { entries: Entry[]; cursor: string | null; siteKey: string };
type Widget = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Widget;
  }
}

function Sticker({ word }: { word: Sign }) {
  return (
    <span className="sticker">
      <Image
        unoptimized
        src={"/guestbook/" + word + ".webp"}
        width="64"
        height="64"
        alt=""
      />
      {word}
    </span>
  );
}
async function readPage(cursor?: string): Promise<Page> {
  const response = await fetch(
    "/api/guestbook" + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""),
  );
  if (!response.ok) throw Error();
  return response.json();
}
export default function Book() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [siteKey, setKey] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState("text");
  const [words, setWords] = useState<Sign[]>([]);
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const load = useCallback((after?: string) => {
    return readPage(after).then(page => {
      setEntries((old) =>
        after
          ? [
              ...old,
              ...page.entries.filter((e) => !old.some((o) => o.id === e.id)),
            ]
          : page.entries,
      );
      setLoadError(false);
      setCursor(page.cursor);
      setKey(page.siteKey);
      setLoaded(true);
    }).catch(() => setLoadError(true)).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    const api = window.turnstile;
    if (!ready || !siteKey || !api || !box.current) return;
    widget.current = api.render(box.current, {
      sitekey: siteKey,
      action: "guestbook",
      size: "flexible",
      callback: (value: string) => {
        setToken(value);
      },
      "expired-callback": () => setToken(""),
      "error-callback": () => {
        setToken("");
        setStatus(
          "Verification could not load. Check your connection and reload.",
        );
      },
    });
    return () => {
      if (widget.current !== null) api.remove(widget.current);
      widget.current = null;
    };
  }, [ready, siteKey]);
  const complete =
    words.length > 0 && words.length === signs[words[0]].length + 1;
  return (
    <div className="book-grid">
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!token || sending) return;
          const form = event.currentTarget;
          const fields = new FormData(form);
          setSending(true);
          setStatus("");
          try {
            const response = await fetch("/api/guestbook", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: fields.get("name"),
                kind,
                message: kind === "text" ? fields.get("message") : words,
                token,
              }),
            });
            if (response.status === 429) {
              setStatus("Too many attempts. Please try again in a minute.");
              return;
            }
            const data = await response.json();
            if (!response.ok) {
              setStatus(data.error || "Could not sign the guestbook.");
              return;
            }
            setEntries((old) => [data.entry, ...old]);
            setWords([]);
            form.reset();
            setKind("text");
            setStatus("Your entry is in the guestbook.");
          } catch {
            setStatus(
              "Could not confirm your entry. Refresh the guestbook before retrying.",
            );
          } finally {
            setSending(false);
            setToken("");
            if (widget.current !== null)
              window.turnstile?.reset(widget.current);
          }
        }}
      >
        <h2>Sign the book</h2>
        <label>
          Your name
          <input name="name" required maxLength={48} autoComplete="nickname" />
        </label>
        <label>
          Write in
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="text">Words</option>
            <option value="doglang">DogLang</option>
          </select>
        </label>
        {kind === "text" ? (
          <label>
            Public message
            <textarea name="message" required maxLength={600} rows={4} />
          </label>
        ) : (
          <fieldset>
            <legend>DogLang sentence</legend>
            <p>
              {words.length === 0
                ? "Choose an action or description first."
                : complete
                  ? "Your sentence is ready."
                  : "Choose who or what comes next."}
            </p>
            {words.length > 0 && (
              <div className="signs" aria-label="Your sentence">
                {words.map((word, i) => (
                  <Sticker key={i} word={word} />
                ))}
              </div>
            )}
            {!complete && (
              <div className="signs">
                {(Object.keys(signs) as Sign[])
                  .filter((word) =>
                    words.length ? !signs[word].length : signs[word].length,
                  )
                  .map((word) => (
                    <button
                      type="button"
                      key={word}
                      aria-label={"Add " + word}
                      onClick={() => setWords([...words, word])}
                    >
                      <Sticker word={word} />
                    </button>
                  ))}
              </div>
            )}
            {words.length > 0 && (
              <button
                type="button"
                onClick={() => setWords(words.slice(0, -1))}
              >
                Undo last sign
              </button>
            )}
            <p>
              <a href="/guestbook/credits.txt">Photograph credits</a>
            </p>
          </fieldset>
        )}
        {siteKey && (
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            onReady={() => setReady(true)}
            onError={() =>
              setStatus("Verification could not load. Reload to try again.")
            }
          />
        )}
        <div ref={box} />
        <button
          className="post"
          disabled={sending || !token || (kind === "doglang" && !complete)}
        >
          {sending ? "Signing…" : "Post public entry"}
        </button>
        <p role="status">{status}</p>
      </form>
      <section aria-label="Guestbook entries">
        <h2>Visitor entries</h2>
        {!loaded && !loadError && <p>Opening the book…</p>}
        {loaded && !entries.length && <p>The first page is yours.</p>}
        {entries.map((entry) => (
          <article key={entry.id} id={"entry-" + entry.id}>
            <h3>{entry.name}</h3>
            <time dateTime={entry.date}>
              {new Date(entry.date).toLocaleDateString(undefined, {
                dateStyle: "medium",
              })}
            </time>
            {entry.kind === "text" ? (
              <p>{entry.message}</p>
            ) : (
              <div className="signs">
                {entry.message.map((word, i) => (
                  <Sticker key={i} word={word} />
                ))}
              </div>
            )}
            <aside>
              <strong>Beth Bot</strong>
              <p>
                {entry.reply ?? "I’ll leave a note here once I’ve read this."}
              </p>
            </aside>
          </article>
        ))}
        {loadError && <p role="alert">The entries couldn’t load.</p>}
        {(cursor || loadError) && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              void load(cursor ?? undefined);
            }}
          >
            {loadError ? "Retry" : "Older entries"}
          </button>
        )}
      </section>
    </div>
  );
}
