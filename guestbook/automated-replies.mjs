import { timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";

export function isReplyPublisher(authorization) {
  const secret = process.env.GUESTBOOK_REPLY_KEY;
  if (!secret || secret.length < 40 || typeof authorization !== "string")
    return false;
  const expected = Buffer.from("Bearer " + secret);
  const actual = Buffer.from(authorization);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const entryPath = /^entries\/[0-9]{10}-[a-f0-9]{64}\.json$/;
const restricted = /[\p{Cc}\p{Cf}<>@\x60]|(?:https?:|www\.)/iu;

export async function storedReply(id) {
  if (!uuid.test(id)) return null;
  const item = await get("replies/" + id + ".txt", {
    access: "private",
    useCache: false,
  });
  if (!item) return null;
  if (item.statusCode !== 200) throw new Error("Reply unavailable");
  return new Response(item.stream).text();
}

export async function publishReply(body, manual) {
  if (!body || typeof body !== "object" || Object.keys(body).length !== 3)
    return 400;
  const { id, target, reply } = body;
  if (
    typeof id !== "string" ||
    !uuid.test(id) ||
    typeof target !== "string" ||
    !entryPath.test(target) ||
    typeof reply !== "string" ||
    reply !== reply.trim() ||
    !reply ||
    reply.length > 240 ||
    restricted.test(reply)
  )
    return 400;
  const entry = await get(target, { access: "private" });
  if (
    !entry ||
    entry.statusCode !== 200 ||
    (await new Response(entry.stream).json()).id !== id
  )
    return 404;
  if (Object.hasOwn(manual, id)) return 204;
  try {
    await put("replies/" + id + ".txt", reply, {
      access: "private",
      allowOverwrite: false,
      addRandomSuffix: false,
      contentType: "text/plain;charset=utf-8",
    });
  } catch (error) {
    // A retry after an interrupted response must preserve the first reply.
    if (!/already exists|overwrite.*disabled/i.test(error.message)) throw error;
  }
  return 204;
}
