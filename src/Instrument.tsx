"use client";

import { useId, useMemo, useState } from "react";
import "./instrument.css";

const PAPER = "#f1eedf";
const INK = "#292d26";
const RED = "#ba4329";
const FIRST_SEED = 241;
const FIRST_PHASE = 38;
const FIRST_SPACING = 54;

function randomStream(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

type Point = [number, number];
const point = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;

type Slice = {
  face: string;
  rim: string;
  hatching: string;
  highlighted: string;
  redHatching: string;
};

// Project successive sections back to front. Each paper-filled strip hides the
// lines behind the surface, including lines on the far side of the taller peaks.
function sampleTerrain(seed: number, phase: number, spacing: number): Slice[] {
  const random = randomStream(seed);
  const offsetX = (random() - 0.5) * 0.52;
  const offsetY = (random() - 0.5) * 0.36;
  const rotation = 0.32 + (random() - 0.5) * 0.67;
  const folds = random() * Math.PI * 2;
  const twist = random() * 2 - 1;
  const sourceSpacing = 0.14 + spacing / 160;
  const angle = (phase / 100) * Math.PI * 2;
  const sourceWave = (x: number, y: number, cx: number, cy: number) => {
    const r = Math.hypot(x - cx, y - cy);
    return Math.cos(11.2 * r) / (1 + 1.35 * r * r);
  };

  const project = (x: number, y: number): Point => {
    const xx = x - offsetX;
    const yy = y - offsetY;
    const u = xx * Math.cos(rotation) + yy * Math.sin(rotation);
    const v = yy * Math.cos(rotation) - xx * Math.sin(rotation);
    const spine = v + 0.2 * Math.sin(4.3 * u + folds);
    const ridge = Math.exp(-2.65 * u * u - 8.8 * spine * spine);
    const shoulder = Math.exp(-5.5 * (u + 0.49) ** 2 - 4.1 * (v - 0.31) ** 2);
    const waveA = sourceWave(u, v, -sourceSpacing, -0.14);
    const rB = Math.hypot(u - sourceSpacing, v - 0.18);
    const waveB = Math.cos(11.2 * rB + angle) / (1 + 1.35 * rB * rB);
    const envelope = Math.max(0, 1 - 0.56 * x * x - 0.56 * y * y);
    const waves = (waveA + waveB) * (0.28 + ridge * 0.72);
    const z = envelope * (ridge * 86 + shoulder * 27 + waves * 22);
    return [276 + 179 * x - 86 * y, 216 + 34 * x + 59 * y - 1.32 * z];
  };

  const rows = 69;
  const columns = 82;
  const slices: Slice[] = [];
  let prior: Point[] = [];
  for (let row = 0; row <= rows; row++) {
    const y = (2 * row) / rows - 1;
    const section: Point[] = [];
    const accents: string[] = [];
    const hatches: string[] = [];
    const redHatches: string[] = [];
    let accented = false;
    for (let column = 0; column <= columns; column++) {
      const x = (2 * column) / columns - 1;
      const p = project(x, y);
      section.push(p);
      // Follow a ribbon across the sampling plane, rather than drawing over the surface.
      const band = x + 0.29 * y + 0.09 * Math.sin(3 * y + twist);
      const inBand = band > -0.035 && band < 0.25;
      if (inBand) accents.push((accented ? "L" : "M") + point(p));
      accented = inBand;
      if (row > 0 && column % 4 === 0) {
        const target = inBand ? redHatches : hatches;
        target.push("M" + point(prior[column]) + "L" + point(p));
      }
    }
    const rim = "M" + section.map(point).join("L");
    if (row > 0) {
      const face =
        rim + "L" + prior.slice().reverse().map(point).join("L") + "Z";
      slices.push({
        face,
        rim,
        hatching: hatches.join(""),
        highlighted: accents.join(""),
        redHatching: redHatches.join(""),
      });
    }
    prior = section;
  }
  return slices;
}

function Relief({
  seed,
  phase,
  spacing,
}: {
  seed: number;
  phase: number;
  spacing: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const grid = `${uid}-grid`;
  const slices = useMemo(
    () => sampleTerrain(seed, phase, spacing),
    [seed, phase, spacing],
  );
  return (
    <svg
      className="atlas-plot"
      viewBox="0 0 552 320"
      role="img"
      aria-label={`Interference relief for seed ${seed}: overlapping wave fields drawn as a ridged landscape, with one vermilion ribbon across its surface.`}
    >
      <defs>
        <pattern id={grid} width="17" height="17" patternUnits="userSpaceOnUse">
          <path d="M17 0H0V17" fill="none" stroke="#969680" strokeWidth=".55" />
        </pattern>
      </defs>
      <rect width="552" height="320" fill={PAPER} />
      <rect width="552" height="320" fill={`url(#${grid})`} opacity=".42" />
      <g fill="none" stroke="#787c69" strokeWidth=".75" opacity=".75">
        <path d="M15 20h10m-5-5v10M527 20h10m-5-5v10M15 300h10m-5-5v10M527 300h10m-5-5v10" />
      </g>
      <g strokeLinejoin="round" strokeLinecap="round">
        {slices.map((slice, row) => (
          <g key={row}>
            <path d={slice.face} fill={PAPER} />
            <path
              d={slice.hatching}
              fill="none"
              stroke={INK}
              strokeWidth=".45"
              opacity=".57"
            />
            <path d={slice.rim} fill="none" stroke={INK} strokeWidth=".88" />
            <path
              d={slice.highlighted}
              fill="none"
              stroke={RED}
              strokeWidth="1.46"
            />
            <path
              d={slice.redHatching}
              fill="none"
              stroke={RED}
              strokeWidth=".76"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

function ShuffleIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <rect
        x="3.2"
        y="3.2"
        width="13.6"
        height="13.6"
        rx="2"
        transform="rotate(-8 10 10)"
      />
      <circle cx="7" cy="7.6" r=".8" fill="currentColor" />
      <circle cx="10" cy="10" r=".8" fill="currentColor" />
      <circle cx="13" cy="12.4" r=".8" fill="currentColor" />
    </svg>
  );
}

function Instrument({ lab = false }: { lab?: boolean }) {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [phase, setPhase] = useState(FIRST_PHASE);
  const [spacing, setSpacing] = useState(FIRST_SPACING);
  const phaseId = useId();
  const spacingId = useId();
  const reset = () => {
    setSeed(FIRST_SEED);
    setPhase(FIRST_PHASE);
    setSpacing(FIRST_SPACING);
  };
  return (
    <figure className={`atlas-instrument${lab ? " atlas-lab" : ""}`}>
      <Relief seed={seed} phase={phase} spacing={spacing} />
      <figcaption className="atlas-caption">
        <span className="atlas-signature">Interference Atlas</span>
        <span className="atlas-seed" aria-live="polite">
          Seed {String(seed).padStart(3, "0")}
        </span>
        <button
          type="button"
          className="atlas-reseed"
          onClick={() => setSeed((seed * 37 + 11) % 997)}
        >
          <ShuffleIcon /> Reseed
        </button>
      </figcaption>
      {lab && (
        <div className="atlas-controls">
          <div>
            <label htmlFor={phaseId}>
              Relative phase{" "}
              <output htmlFor={phaseId}>
                {(phase / 100).toFixed(2)} turns
              </output>
            </label>
            <input
              id={phaseId}
              type="range"
              min="0"
              max="100"
              value={phase}
              aria-valuetext={`${(phase / 100).toFixed(2)} turns`}
              onChange={(e) => setPhase(Number(e.target.value))}
            />
          </div>
          <div>
            <label htmlFor={spacingId}>
              Source spacing{" "}
              <output htmlFor={spacingId}>
                {(2 * (0.14 + spacing / 160)).toFixed(2)} units
              </output>
            </label>
            <input
              id={spacingId}
              type="range"
              min="0"
              max="100"
              value={spacing}
              aria-valuetext={`${(2 * (0.14 + spacing / 160)).toFixed(2)} units`}
              onChange={(e) => setSpacing(Number(e.target.value))}
            />
          </div>
          <button type="button" className="atlas-reset" onClick={reset}>
            Reset plate
          </button>
        </div>
      )}
    </figure>
  );
}

export function CoverInstrument() {
  return <Instrument />;
}
export function LabInstrument() {
  return <Instrument lab />;
}
