import signs from "./signs.json" with { type: "json" };

// All selected predicates take entity operands. Each selected entity is a leaf.
export function validSentence(words) {
  if (
    !Array.isArray(words) ||
    !words.length ||
    words.length > 3 ||
    !words.every(
      (word) => typeof word === "string" && Object.hasOwn(signs, word),
    )
  )
    return false;
  const arity = signs[words[0]].length;
  return (
    arity > 0 &&
    words.length === arity + 1 &&
    words.slice(1).every((word) => signs[word].length === 0)
  );
}

function clean(value, max, multiline = false) {
  if (typeof value !== "string" || value.length > 8192) return null;
  const text = value.normalize("NFC").replace(/\r\n/g, "\n").trim();
  const checked = multiline ? text.replaceAll("\n", "") : text;
  if (
    !text ||
    text.length > max ||
    /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(checked)
  )
    return null;
  return text;
}

export function submission(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).length !== 4 ||
    !["kind", "message", "name", "token"].every(key => Object.hasOwn(body, key))
  )
    return null;
  const name = clean(body.name, 48);
  const token = clean(body.token, 2048);
  if (!name || !token) return null;
  const { kind } = body;
  if (kind === "doglang" && validSentence(body.message))
    return { name, kind, message: body.message, token };
  const message = kind === "text" && clean(body.message, 600, true);
  return message ? { name, kind, message, token } : null;
}
