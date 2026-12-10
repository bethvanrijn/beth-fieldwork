export const biomes = [
  {
    id: "patagonia",
    name: "Patagonia",
    habitat: "Autumn lenga woodland",
    sky: "#acc6cf",
    mist: "#dbd2b3",
    light: "#ffe0a2",
    earth: "#ac8c59",
    spacing: 7.8,
    haze: 0.024,
  },
  {
    id: "valdivia",
    name: "Valdivian forest",
    habitat: "Temperate rainforest",
    sky: "#a6c1bf",
    mist: "#a7c4b2",
    light: "#eee9c0",
    earth: "#818450",
    spacing: 7.3,
    haze: 0.034,
  },
  {
    id: "amazon",
    name: "Amazonia",
    habitat: "Lowland rainforest",
    sky: "#a4c9ca",
    mist: "#bfd3ab",
    light: "#ffecaf",
    earth: "#928954",
    spacing: 7.6,
    haze: 0.031,
  },
  {
    id: "north",
    name: "North America",
    habitat: "Pacific Northwest conifer forest",
    sky: "#9abac8",
    mist: "#ccd3ac",
    light: "#ffdda0",
    earth: "#979063",
    spacing: 7.6,
    haze: 0.027,
  },
] as const;
export type Biome = (typeof biomes)[number];

export function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let h = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    h ^= h + Math.imul(h ^ (h >>> 7), 61 | h);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellSeed(x: number, z: number, seed: number) {
  let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca6b) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  return h ^ (h >>> 15);
}

export const fauna = {
  patagonia: ["Huemul", "Magellanic woodpecker"],
  valdivia: ["Southern pudú", "Chucao tapaculo"],
  amazon: ["Lowland tapir", "Scarlet macaw"],
  north: ["Black-tailed deer", "Steller’s jay"],
} as const satisfies Record<Biome["id"], readonly [string, string]>;
export type Species = (typeof fauna)[Biome["id"]][number];
