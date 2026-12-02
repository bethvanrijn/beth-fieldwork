import { readContent } from "../src/content.ts";
const all = readContent();
for (const section of ["about", "now", "contact"]) {
  const live = all.filter(
    (item) => item.section === section && item.status === "published",
  );
  if (live.length !== 1 || live[0].slug !== section)
    throw new Error(`Expected a single published ${section}/${section}.md`);
}
console.log(
  `Validated ${all.length} entries, ${all.filter((item) => item.status === "published").length} published.`,
);
