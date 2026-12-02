import { entries } from "./content";
import { LabInstrument } from "./Instrument";
import { Plate } from "./Plate";
import { Arrow } from "./Chrome";
import { longDate } from "./sections";
type Item = ReturnType<typeof entries>[number];
export function Article({ item }: { item: Item }) {
  return (
    <>
      <div className="articleby mono">
        <time dateTime={item.date}>{longDate(item.date)}</time>
        {item.section === "notes" && <span>{item.minutes} min read</span>}
        {item.lifecycle && <span>{item.lifecycle}</span>}
      </div>
      {item.section === "lab" && item.slug === "interference-atlas" && (
        <LabInstrument />
      )}
      {item.section === "workshop" && item.slug === "matchday-picks" && (
        <MatchDemo />
      )}
      <div className="prose" dangerouslySetInnerHTML={{ __html: item.html }} />
      {item.links?.length > 0 && (
        <ul className="resources">
          {item.links.map((l) => (
            <li key={l.url}>
              <a href={l.url}>
                {l.label} <Arrow diagonal />
              </a>
            </li>
          ))}
        </ul>
      )}
      {item.section === "notes" && (
        <a className="textlink" href={"/notes/" + item.slug + ".md"}>
          Read as Markdown
        </a>
      )}
    </>
  );
}
function MatchDemo() {
  return (
    <figure className="matchdemo">
      <Plate mode="pitch" />
      <figcaption>
        <span className="mono">SCORING EXAMPLE</span>
        <p>
          A 2–1 pick for a final that ends 2–1 earns <b>11 points.</b>
        </p>
        <details>
          <summary>See the arithmetic</summary>
          <p>
            3 for picking the winner, 5 for the exact score, and 1 each for the
            goal difference and both teams’ goal totals.
          </p>
        </details>
      </figcaption>
    </figure>
  );
}
