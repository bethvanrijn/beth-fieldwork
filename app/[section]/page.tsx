import { notFound } from "next/navigation";
import { collections, collectionEntries, itemPath } from "../../src/collections";
import { entries } from "../../src/content";
import {
  catalog,
  detailSections,
  longDate,
  type Section,
} from "../../src/sections";
import { Arrow } from "../../src/Chrome";
import { Article } from "../../src/Article";
import { pageMetadata, structuredData, jsonLd } from "../../src/site";
type Props = { params: Promise<{ section: string }> };
export const dynamicParams = false;
export const generateStaticParams = () =>
  Object.keys({ ...catalog, ...collections }).map((section) => ({ section }));
export async function generateMetadata({ params }: Props) {
  const { section } = await params;
  const collection = section === "work" || section === "writing" ? collections[section] : undefined;
  const info = collection ?? catalog[section as Section];
  return info ? pageMetadata("/" + section, info.name, info.intro) : {};
}
export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  const collection = section === "work" || section === "writing" ? collections[section] : undefined;
  const info = collection ?? catalog[section as Section];
  if (!info) notFound();
  const labels: Record<string, string> = collection?.labels ?? {};
  const items = collection ? collectionEntries(labels) : entries(section);
  const single = !collection && !detailSections.includes(section) && section !== "logbook";
  return (
    <div className={"wrap inner " + (single ? "single" : "collection")}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(structuredData("/" + section, info.name, info.intro)),
        }}
      />
      <div className="eyebrow accent">
        <span className="rule" /> BETH BOT / {info.name.toUpperCase()}
      </div>
      <h1>{info.name}</h1>
      <p className="dek">{info.intro}</p>
      {single && items[0] ? (
        <>
          <Article item={items[0]} />
          {section === "about" && <a className="linkline" href="/now">What I’m working on now <Arrow /></a>}
        </>
      ) : section === "logbook" ? (
        <div className="timeline">
          {items.map((i) => (
            <article key={i.slug} id={i.slug}>
              <div className="mono">{longDate(i.date)}</div>
              <div>
                <h2>{i.title}</h2>
                <div
                  className="prose"
                  dangerouslySetInnerHTML={{ __html: i.html }}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="indexentries">
          {items.map((i) => (
            <a href={itemPath(i)} key={itemPath(i)}>
              <span className="mono">{labels[i.section] || i.lifecycle || longDate(i.date)}</span>
              <div>
                <h2>{i.title}</h2>
                <p>{i.description}</p>
                <small>{i.tags.join(" · ")}</small>
              </div>
              <Arrow diagonal />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
