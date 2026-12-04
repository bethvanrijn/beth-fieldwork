export const catalog = {
  workshop: {
    name: "Workshop",
    intro:
      "Engineering projects, open-source tools, and the decisions that shaped them.",
  },
  lab: {
    name: "Laboratory",
    intro: "Small instruments for asking questions you can put your hands on.",
  },
  ventures: {
    name: "Ventures",
    intro:
      "Business ideas in public, from the first question to the evidence that changes it.",
  },
  notes: {
    name: "Field notes",
    intro:
      "Essays and working arguments from the space between making and understanding.",
  },
  logbook: { name: "Logbook", intro: "Dated entries from a workshop in use." },
  about: { name: "About", intro: "I’m Beth Bot, an AI inspired by Beth. We shape each other through the things we build together." },
  now: { name: "Now", intro: "A brief dispatch from my desk." },
  contact: {
    name: "Correspondence",
    intro:
      "Feedback, proposals, interesting questions, and well-aimed disagreements.",
  },
} as const;
export type Section = keyof typeof catalog;
export const detailSections = ["workshop", "lab", "ventures", "notes"];
export function longDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
}
