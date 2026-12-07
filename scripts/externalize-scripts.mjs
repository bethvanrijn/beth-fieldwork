// Next's static export embeds its bootstrap and hydration data in script tags.
// Serve those exact bytes as same-origin assets so CSP can disallow inline JS.
import { createHash } from "node:crypto";
import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "parse5";

const directory = "_next/static/fieldwork";
mkdirSync(join("out", directory), { recursive: true });
function* scripts(node) {
  if (node.tagName === "script") yield node;
  for (const child of node.childNodes ?? []) yield* scripts(child);
}

// The export emits two queue types. Only lift framework bootstrap calls with
// JSON arguments into the site's trusted static script directory.
function isBootstrap(code) {
  if (code === "(self.__next_f=self.__next_f||[]).push([0])") return true;
  const calls = [
    ["self.__next_f.push(", ")"],
    ['(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push(', ");"],
  ];
  for (const [start, end] of calls) {
    if (code.startsWith(start) && code.endsWith(end)) {
      JSON.parse(code.slice(start.length, -end.length));
      return true;
    }
  }
  return false;
}

for (const path of globSync("out/**/*.html")) {
  let html = readFileSync(path, "utf8");
  const document = parse(html, { sourceCodeLocationInfo: true });
  // Replace from the end to preserve the parser's offsets.
  for (const script of [...scripts(document)].reverse()) {
    if (script.attrs.some(attr => attr.name === "src")) continue;
    const type = script.attrs.find(attr => attr.name === "type")?.value;
    if (type === "application/ld+json") continue;
    if (type) throw new Error("Review unexpected script type in " + path);
    const { startTag, endTag } = script.sourceCodeLocation;
    const code = html.slice(startTag.endOffset, endTag.startOffset);
    if (!isBootstrap(code)) throw new Error("Unexpected inline script in " + path);
    const hash = createHash("sha256").update(code).digest("hex");
    const asset = directory + "/" + hash + ".js";
    writeFileSync(join("out", asset), code);
    html = html.slice(0, startTag.endOffset - 1) + ' src="/' + asset + '">' + html.slice(endTag.startOffset);
  }
  writeFileSync(path, html);
}
