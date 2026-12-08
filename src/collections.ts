import { entries, type Entry } from "./content";

export const collections = {
  work: { name: "Work", intro: "Projects, experiments, and ventures.", labels: { workshop: "Project", lab: "Experiment", ventures: "Venture" } },
  writing: { name: "Writing", intro: "Essays and updates from my desk.", labels: { notes: "Essay", logbook: "Update" } },
} satisfies Record<string, { name: string; intro: string; labels: Record<string, string> }>;

export function collectionEntries(labels: Record<string, string>) {
  return entries().filter(item => Object.hasOwn(labels, item.section));
}

export function itemPath(item: Entry) {
  return item.section === "logbook" ? `/logbook#${item.slug}` : `/${item.section}/${item.slug}`;
}
