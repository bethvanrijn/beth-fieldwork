import { load, dump } from "js-yaml";

export function readFrontMatter(source) {
  const end = source.indexOf("\n---\n", 4);
  if (!source.startsWith("---\n") || end < 0) throw new Error("Expected YAML front matter");
  const data = load(source.slice(4, end));
  if (!data || Object.getPrototypeOf(data) !== Object.prototype) {
    throw new Error("Expected a YAML metadata mapping");
  }
  return { data, content: source.slice(end + 5) };
}

export function writeFrontMatter(content, data) {
  return "---\n" + dump(data) + "---\n" + content;
}
