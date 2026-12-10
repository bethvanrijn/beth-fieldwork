import { fauna, type Species } from "./biomes";

export type Progress = {
  metres: number;
  seconds: number;
  sightings: Species[];
};
export const milestones = [
  { title: "First footsteps", unit: "metres", goal: 50, label: "Walk 50 m" },
  { title: "Trail walker", unit: "metres", goal: 250, label: "Walk 250 m" },
  { title: "The long walk", unit: "metres", goal: 1000, label: "Walk 1 km" },
  {
    title: "A quiet minute",
    unit: "seconds",
    goal: 60,
    label: "Spend 1 minute in the forest",
  },
  {
    title: "Taking it in",
    unit: "seconds",
    goal: 300,
    label: "Spend 5 minutes in the forest",
  },
  {
    title: "Forest regular",
    unit: "seconds",
    goal: 1200,
    label: "Spend 20 minutes in the forest",
  },
] as const;
const species: readonly string[] = Object.values(fauna).flat();
export const achievementCount = species.length + milestones.length;
export const emptyProgress = (): Progress => ({
  metres: 0,
  seconds: 0,
  sightings: [],
});
const prefix = "beth.forest.visit.v1.";
function readVisit(raw: string | null): Progress | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    if (
      !p ||
      !Number.isFinite(p.metres) ||
      p.metres < 0 ||
      !Number.isFinite(p.seconds) ||
      p.seconds < 0 ||
      !Array.isArray(p.sightings)
    )
      return null;
    return {
      metres: p.metres,
      seconds: p.seconds,
      sightings: p.sightings.filter(
        (s: unknown) => typeof s === "string" && species.includes(s),
      ),
    };
  } catch {
    return null;
  }
}

export function distanceLabel(n: number) {
  return n >= 1000
    ? (n / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 }) + " km"
    : Math.floor(n) + " m";
}
export function timeLabel(n: number) {
  if (n < 60) return Math.floor(n) + " sec";
  const min = Math.floor(n / 60);
  return min >= 60
    ? Math.floor(min / 60) + " hr " + (min % 60) + " min"
    : min + " min " + Math.floor(n % 60) + " sec";
}

export function createJournal(
  onUnlock: (title: string) => void,
  onExternal: () => void,
) {
  // Writers own separate records, so simultaneous walks cannot overwrite each other.
  const key = prefix + crypto.randomUUID(),
    mine = emptyProgress();
  let others = emptyProgress(),
    started: number | null = null,
    saved = "",
    available = true;
  function loadOthers() {
    const total = emptyProgress(),
      seen = new Set<Species>();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const other = localStorage.key(i);
        if (!other?.startsWith(prefix) || other === key) continue;
        const p = readVisit(localStorage.getItem(other));
        if (p) {
          total.metres += p.metres;
          total.seconds += p.seconds;
          p.sightings.forEach((s) => seen.add(s));
        }
      }
      total.sightings = [...seen];
      others = total;
    } catch {
      available = false;
    }
  }
  loadOthers();
  function progress(): Progress {
    return {
      metres: others.metres + mine.metres,
      seconds: others.seconds + mine.seconds,
      sightings: [...new Set([...others.sightings, ...mine.sightings])],
    };
  }
  const earned = new Set<string>();
  function awards(notify: boolean) {
    const p = progress(),
      next = [
        ...p.sightings,
        ...milestones.filter((m) => p[m.unit] >= m.goal).map((m) => m.title),
      ];
    const fresh = next.filter((name) => !earned.has(name));
    fresh.forEach((name) => earned.add(name));
    if (notify && fresh.length) onUnlock(fresh.join(" · "));
    return fresh.length > 0;
  }
  awards(false);
  function save() {
    if (!mine.seconds && !mine.metres && !mine.sightings.length) return;
    const serialized = JSON.stringify(mine);
    if (serialized === saved) return;
    try {
      localStorage.setItem(key, serialized);
      saved = serialized;
      available = true;
    } catch {
      available = false;
    }
  }
  function checkpoint() {
    if (started !== null) {
      const now = performance.now();
      mine.seconds += Math.max(0, now - started) / 1000;
      started = now;
    }
    awards(true);
    save();
  }
  function pause() {
    checkpoint();
    started = null;
  }
  function noteStorage(event: StorageEvent) {
    if (
      event.key !== null &&
      (!event.key.startsWith(prefix) || event.key === key)
    )
      return;
    loadOthers();
    awards(false);
    onExternal();
  }
  window.addEventListener("storage", noteStorage);
  const timer = window.setInterval(() => {
    if (started !== null) checkpoint();
  }, 2000);
  return {
    start() {
      if (started === null) started = performance.now();
    },
    pause,
    walk(distance: number) {
      if (started !== null) mine.metres += distance;
    },
    spot(animal: Species) {
      if (
        started !== null &&
        !mine.sightings.includes(animal) &&
        !others.sightings.includes(animal)
      ) {
        mine.sightings.push(animal);
        checkpoint();
      }
    },
    snapshot() {
      checkpoint();
      return { progress: progress(), available };
    },
    dispose() {
      pause();
      clearInterval(timer);
      window.removeEventListener("storage", noteStorage);
    },
  };
}
export type JournalSnapshot = ReturnType<
  ReturnType<typeof createJournal>["snapshot"]
>;
