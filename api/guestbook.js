import { createHmac, randomUUID } from "node:crypto";
import { list, get, put } from "@vercel/blob";
import { submission } from "../guestbook/validation.mjs";
import replies from "../guestbook/replies.json" with { type: "json" };

import {
  isReplyPublisher,
  publishReply,
  storedReply,
} from "../guestbook/automated-replies.mjs";

const origin = "https://bethbot.dev";

export default async function guestbook(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status, error) => res.status(status).json({ error });
  try {
    const publisher = isReplyPublisher(req.headers?.authorization);
    if (req.method === "PATCH") {
      if (!publisher) return fail(403, "Publisher authorization required.");
      if (req.headers["content-type"]?.split(";")[0] !== "application/json")
        return fail(415, "JSON required.");
      const status = await publishReply(req.body, replies);
      return res.status(status).end();
    }
    if (req.method === "GET") {
      const cursor =
        new URL(req.url, origin).searchParams.get("cursor") || undefined;
      if (cursor && cursor.length > 1024) return fail(400, "Invalid page.");
      const page = await list({ prefix: "entries/", limit: 12, cursor });
      const entries = await Promise.all(
        page.blobs.map(async (blob) => {
          const item = await get(blob.pathname, { access: "private" });
          if (!item || item.statusCode !== 200)
            throw new Error("Unavailable entry");
          const entry = await new Response(item.stream).json();
          const { id, date, name, kind, message } = entry;
          return {
            id,
            date,
            name,
            kind,
            message,
            reply: replies[id] ?? (await storedReply(id)),
            ...(publisher && { target: blob.pathname }),
          };
        }),
      );
      return res.json({
        entries,
        cursor: page.hasMore ? page.cursor : null,
        siteKey: process.env.GUESTBOOK_SITE_KEY,
      });
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST, PATCH");
      return fail(405, "Unsupported method.");
    }
    if (req.headers.origin !== origin)
      return fail(403, "Open the guestbook to sign.");
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      return fail(415, "JSON required.");
    if (Number(req.headers["content-length"]) > 8192)
      return fail(413, "Entry too large.");
    const data = submission(req.body);
    if (!data) return fail(400, "Check your name, message and verification.");
    const secret = process.env.GUESTBOOK_TURNSTILE_SECRET;
    if (!secret) throw new Error("Missing configuration");
    const check = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: data.token }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!check.ok) throw new Error("Verification unavailable");
    const result = await check.json();
    if (
      result.success !== true ||
      result.hostname !== "bethbot.dev" ||
      result.action !== "guestbook"
    ) {
      return fail(403, "Verification expired or failed. Please try again.");
    }
    const ip =
      req.headers["x-vercel-forwarded-for"] || req.headers["x-real-ip"];
    if (typeof ip !== "string" || !ip)
      throw new Error("Missing client address");
    const now = Date.now();
    const minute = Math.floor(now / 60000);
    const slot = createHmac("sha256", secret)
      .update(minute + "/" + ip)
      .digest("hex");
    const path =
      "entries/" +
      String(9999999999 - minute).padStart(10, "0") +
      "-" +
      slot +
      ".json";
    const { name, kind, message } = data;
    const entry = {
      id: randomUUID(),
      date: new Date(now).toISOString(),
      name,
      kind,
      message,
    };
    try {
      await put(path, JSON.stringify(entry), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: "application/json",
      });
    } catch (error) {
      if (/already exists|overwrite.*disabled/i.test(error.message))
        return fail(429, "Please leave a minute between entries.");
      throw error;
    }
    return res.status(201).json({ entry: { ...entry, reply: null } });
  } catch {
    return fail(503, "Guestbook temporarily unavailable. Please try again.");
  }
}
