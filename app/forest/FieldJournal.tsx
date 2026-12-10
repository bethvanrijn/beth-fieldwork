import type { RefObject } from "react";
import { biomes, fauna } from "./biomes";
import {
  achievementCount,
  distanceLabel,
  milestones,
  timeLabel,
  type JournalSnapshot,
} from "./journal";

export default function FieldJournal({
  dialog,
  book,
  onClose,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  book: JournalSnapshot | null;
  onClose: () => void;
}) {
  function close() {
    dialog.current?.close();
    onClose();
  }
  const p = book?.progress;
  const count = p
    ? p.sightings.length + milestones.filter((m) => p[m.unit] >= m.goal).length
    : 0;
  return (
    <dialog
      className="field-journal"
      ref={dialog}
      aria-labelledby="journal-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="journal-title">Field journal</h2>
        <button type="button" autoFocus onClick={close}>
          Close
        </button>
      </header>
      {p && (
        <>
          <p className="journal-tally">
            {count} of {achievementCount} achievements unlocked
          </p>
          <dl className="journal-stats">
            <div>
              <dt>Animals spotted</dt>
              <dd>{p.sightings.length} / 8</dd>
            </div>
            <div>
              <dt>Distance walked</dt>
              <dd>{distanceLabel(p.metres)}</dd>
            </div>
            <div>
              <dt>Time in forest</dt>
              <dd>{timeLabel(p.seconds)}</dd>
            </div>
          </dl>
          <h3>Wildlife sightings</h3>
          <div className="journal-fauna">
            {biomes.map((b) => (
              <section key={b.id} aria-label={b.name}>
                <h4>{b.name}</h4>
                <ul>
                  {fauna[b.id].map((name) => {
                    const seen = p.sightings.includes(name);
                    return (
                      <li key={name} data-earned={seen}>
                        <span
                          role="img"
                          className="journal-mark"
                          aria-label={seen ? "Spotted" : "Undiscovered"}
                        >
                          {seen ? "✓" : "○"}
                        </span>{" "}
                        {name}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <h3>Exploration</h3>
          <ul className="journal-milestones">
            {milestones.map((m) => {
              const done = p[m.unit] >= m.goal;
              return (
                <li key={m.title} data-earned={done}>
                  <span
                    role="img"
                    className="journal-mark"
                    aria-label={done ? "Unlocked" : "In progress"}
                  >
                    {done ? "✓" : "○"}
                  </span>
                  <span>
                    <strong>{m.title}</strong>
                    <small>{m.label}</small>
                  </span>
                  <progress
                    value={Math.min(m.goal, p[m.unit])}
                    max={m.goal}
                    aria-label={m.label}
                  />
                </li>
              );
            })}
          </ul>
          <p className="journal-footnote">
            {book.available
              ? "Saved in this browser."
              : "Browser storage is unavailable. Progress lasts for this visit."}
          </p>
        </>
      )}
    </dialog>
  );
}
