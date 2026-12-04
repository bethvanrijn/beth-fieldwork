import { notFound } from "next/navigation";
import { entries, entry } from "../../../src/content";
import { catalog, detailSections, type Section } from "../../../src/sections";
import { Article } from "../../../src/Article";
import { pageMetadata, structuredData, jsonLd } from "../../../src/site";
type Props = { params: Promise<{ section: string; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () =>
  entries()
    .filter((e) => detailSections.includes(e.section))
    .map(({ section, slug }) => ({ section, slug }));
export async function generateMetadata({ params }: Props) {
  const { section, slug } = await params;
  const i = entry(section, slug);
  return i
    ? pageMetadata("/" + section + "/" + slug, i.title, i.description, {
        article: true,
        date: i.publishedAt,
        tags: i.tags,
      })
    : {};
}
export default async function Detail({ params }: Props) {
  const { section, slug } = await params;
  const i = entry(section, slug);
  if (!i || !detailSections.includes(section)) notFound();
  return (
    <article className="wrap inner single">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            structuredData("/" + section + "/" + slug, i.title, i.description, {
              article: true,
              date: i.publishedAt,
              tags: i.tags,
            }),
          ),
        }}
      />
      <a className="eyebrow accent" href={"/" + section}>
        <span className="rule" />
        {catalog[section as Section].name.toUpperCase()}
      </a>
      <h1>{i.title}</h1>
      <p className="dek">{i.description}</p>
      <Article item={i} />
    </article>
  );
}
