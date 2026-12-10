import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";
import { randomFrom, type Biome } from "./biomes";

const tau = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const radial = (a: number, r: number, h: number) =>
  v(Math.cos(a) * r, h, Math.sin(a) * r);

// Build each species once, then instance it throughout the walk.
class Surface {
  positions: number[] = [];
  colors: number[] = [];
  uvs: number[] = [];
  indices: number[] = [];
  vertex(p: Vector3, color: Color, u: number, w: number) {
    this.positions.push(p.x, p.y, p.z);
    this.colors.push(color.r, color.g, color.b);
    this.uvs.push(u, w);
    return this.positions.length / 3 - 1;
  }
  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, b, d, c);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

// Rings follow the spine through each bend. The fluted base tapers into bark.
function limb(
  s: Surface,
  spine: Vector3[],
  radii: number[],
  color: Color,
  sides = 7,
) {
  const start = s.positions.length / 3;
  const axis = spine.at(-1)!.clone().sub(spine[0]).normalize();
  const reference = Math.abs(axis.z) > 0.85 ? v(1, 0, 0) : v(0, 0, 1);
  let height = 0;
  for (let j = 0; j < spine.length; j++) {
    const normal = spine[Math.min(j + 1, spine.length - 1)]
      .clone()
      .sub(spine[Math.max(0, j - 1)])
      .normalize();
    const right = normal.clone().cross(reference).normalize();
    const out = normal.clone().cross(right);
    if (j) height += spine[j].distanceTo(spine[j - 1]);
    for (let i = 0; i <= sides; i++) {
      const angle = (tau * i) / sides,
        radius = radii[j] * (1 + 0.09 * Math.sin(3 * angle + 0.5));
      const pt = spine[j]
        .clone()
        .addScaledVector(right, Math.cos(angle) * radius)
        .addScaledVector(out, Math.sin(angle) * radius);
      const index = s.vertex(
        pt,
        color,
        (i / sides) * Math.max(0.5, radii[0] * 2.7),
        height / 3.8,
      );
      if (j && i) {
        const prev = index - sides - 1;
        s.quad(prev - 1, prev, index - 1, index);
      }
    }
  }
  const end = start + (spine.length - 1) * (sides + 1);
  for (let i = 1; i < sides - 1; i++) s.indices.push(end, end + i, end + i + 1);
}

// An arched, folded ribbon keeps each leaf spray three-dimensional at eye level.
function frond(
  s: Surface,
  base: Vector3,
  angle: number,
  length: number,
  rise: number,
  arch: number,
  width: number,
  tile: number,
  color: Color,
  twist = 0,
) {
  const start = s.positions.length / 3;
  for (let row = 0; row <= 3; row++) {
    const t = row / 3,
      a = angle + twist * t;
    const center = base
      .clone()
      .add(radial(a, length * t, rise * t + Math.sin(t * Math.PI) * arch));
    for (let col = 0; col < 3; col++) {
      const side = col - 1;
      const point = center
        .clone()
        .add(
          radial(
            a + Math.PI / 2,
            (side * width) / 2,
            -Math.abs(side) * width * 0.105,
          ),
        );
      const shade = color
        .clone()
        .multiplyScalar(0.76 + 0.22 * t + (col === 1 ? 0.11 : 0));
      s.vertex(
        point,
        shade,
        ((tile % 4) + 0.012 + (0.976 * col) / 2) / 4,
        (1 - Math.floor(tile / 4) + 0.012 + 0.976 * t) / 2,
      );
      if (row && col) {
        const i = start + row * 3 + col;
        s.quad(i - 4, i - 1, i - 3, i);
      }
    }
  }
}

export function treeModel(b: Biome, variant: number, seed: number) {
  const r = randomFrom(seed),
    wood = new Surface(),
    leaves = new Surface();
  const autumn = b.id === "patagonia",
    jungle = b.id === "amazon",
    wet = b.id === "valdivia";
  const fir = b.id === "north" || (wet && variant === 0);
  const palm = jungle && variant === 0;
  const height = palm
    ? 9 + r() * 3
    : (fir ? 22 : jungle ? 19 : wet ? 16 : 10) *
      (variant === 1 ? 0.64 : 0.85 + r() * 0.36);
  const radius = height * (fir ? 0.035 : palm ? 0.017 : jungle ? 0.041 : 0.039);
  const bark = new Color(
    autumn ? "#c8b8a8" : wet ? "#9dac88" : jungle ? "#b8ac8e" : "#ad947c",
  );
  const tint = new Color(
    autumn
      ? ["#ffd78c", "#ffb67f", "#edc388", "#ffd3a3", "#ffc9aa"][variant]
      : "#f3f3d4",
  );
  const lean = v(
    (r() - 0.5) * height * (autumn ? 0.24 : 0.075),
    0,
    (r() - 0.5) * height * 0.09,
  );
  const bend = autumn
    ? height * (0.13 + r() * 0.13)
    : wet
      ? height * 0.09
      : height * 0.025;
  const trunkAt = (t: number) =>
    lean
      .clone()
      .multiplyScalar(t * t)
      .add(
        v(
          bend * Math.sin(t * 5.8) * t,
          height * t,
          bend * 0.65 * Math.sin(t * 8) * t,
        ),
      );
  const levels = [0, 0.06, 0.23, 0.52, 0.76, 1];
  limb(
    wood,
    levels.map(trunkAt),
    levels.map(
      (t, i) =>
        radius *
        (palm ? 1 - 0.38 * t : (1 - t) * 0.92 + 0.025) *
        (i === 0 ? 1.6 : 1),
    ),
    bark,
    12,
  );
  for (let i = 0; i < (jungle ? 8 : 6); i++) {
    const a = (tau * i) / (jungle ? 8 : 6) + r() * 0.35;
    const reach = radius * (jungle ? 5 : 3.4) * (0.75 + r() * 0.55);
    const base = trunkAt(0);
    if (jungle && !palm) {
      // Buttresses are thin vertical flanges with a sweeping top edge.
      const tip = base.clone().add(radial(a, reach, 0.025));
      const ridge = base.clone().add(radial(a, reach * 0.42, radius * 0.83));
      for (const side of [-1, 1]) {
        const foot = base
          .clone()
          .add(radial(a + side * 0.7, radius * 1.1, 0.015));
        const top = base
          .clone()
          .add(radial(a, radius * 0.7, radius * (2.2 + r())));
        const ids = [top, foot, ridge, tip].map((p, j) =>
          wood.vertex(p, bark, j % 2, Math.floor(j / 2)),
        );
        wood.quad(ids[0], ids[1], ids[2], ids[3]);
      }
    } else if (!palm) {
      limb(
        wood,
        [
          base.clone().add(v(0, radius * 0.72, 0)),
          base.clone().add(radial(a, reach * 0.47, 0.2)),
          base.clone().add(radial(a + 0.15, reach, -0.06)),
        ],
        [radius * 0.72, radius * 0.32, 0.035],
        bark,
        5,
      );
    }
  }
  if (palm) {
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4 + r() * 0.5,
        length = 2.3 + r() * 2.5;
      frond(
        leaves,
        trunkAt(0.98),
        a,
        length,
        (r() - 0.62) * 3.6,
        1.1 + r(),
        1.1 + r() * 0.75,
        5,
        tint,
      );
    }
  } else if (fir) {
    const whorls = 10,
      low = variant === 1 ? 0.07 : 0.24 + r() * 0.2;
    for (let layer = 0; layer < whorls; layer++) {
      const t = low + ((1 - low) * layer) / whorls,
        base = trunkAt(t);
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7 + layer * 2.38 + r() * 0.6;
        const length = height * (0.035 + 0.25 * (1 - t)) * (0.75 + r() * 0.48);
        const joint = base
          .clone()
          .add(radial(a, length * 0.58, -length * 0.13));
        const tip = base.clone().add(radial(a + 0.05, length, 0.05));
        limb(
          wood,
          [base, joint, tip],
          [0.035 + length * 0.034, 0.027 + length * 0.014, 0.012],
          bark,
          4,
        );
        frond(
          leaves,
          base,
          a,
          length * 1.12,
          -length * 0.08,
          -length * 0.13,
          length * 0.74,
          2,
          tint,
        );
        for (const side of [-1, 1])
          frond(
            leaves,
            joint,
            a + side * 0.57,
            length * 0.65,
            -length * 0.11,
            0.06,
            length * 0.48,
            2,
            tint,
          );
      }
    }
  } else {
    const tile = autumn ? 1 : jungle ? 3 : 0,
      branches = 12 + Math.floor(r() * 5);
    for (let i = 0; i < branches; i++) {
      const t = 0.17 + (0.79 * (i + r() * 0.85)) / branches,
        a = i * 2.399 + r() * 1.7;
      const length =
        height *
        (0.13 + 0.28 * Math.sin((t - 0.1) * Math.PI)) *
        (0.75 + r() * 0.43);
      const base = trunkAt(t),
        elbow = base.clone().add(radial(a, length * 0.48, length * 0.2));
      const tip = base
        .clone()
        .add(radial(a + 0.14, length * 0.87, length * (0.49 + r() * 0.3)));
      limb(
        wood,
        [base, elbow, tip],
        [radius * (0.31 + 0.32 * (1 - t)), radius * 0.18, 0.034],
        bark,
        6,
      );
      for (let j = 0; j < 3; j++) {
        const dir = a + (j - 1) * (0.56 + r() * 0.4);
        const fork = (j === 1 ? tip : elbow).clone(),
          end = fork
            .clone()
            .add(radial(dir, length * 0.49, length * (0.23 + r() * 0.26)));
        limb(wood, [fork, end], [radius * 0.13, 0.018], bark, 4);
        for (const side of [-1, 0, 1]) {
          const reach = length * (0.5 + r() * 0.31);
          frond(
            leaves,
            end,
            dir + side * 0.91,
            reach,
            reach * (r() * 1.35 - 0.55),
            reach * 0.19,
            reach * 1.12,
            tile,
            tint,
          );
        }
      }
      if (jungle && i % 5 === 0) {
        const far = tip.clone().add(radial(a + 0.9, 1.2, 0.3));
        limb(
          wood,
          [
            tip,
            tip.clone().add(v(0.16, -2.1, 0)),
            far.clone().add(v(0, -2.8, 0)),
            far,
          ],
          [0.045, 0.033, 0.025, 0.035],
          bark,
          4,
        );
      }
    }
  }
  return {
    wood: wood.geometry(),
    foliage: leaves.geometry(),
    radius: radius * 1.2,
  };
}

export function understoryModel(b: Biome, variant: number, seed: number) {
  const r = randomFrom(seed),
    s = new Surface();
  const jungle = b.id === "amazon",
    grass = variant === 2 || (b.id === "patagonia" && variant === 0);
  const tile = grass ? 6 : jungle && variant === 1 ? 7 : 4;
  const n = grass ? 5 : 10;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.6,
      length = (grass ? 0.74 : jungle ? 1.85 : 1.22) * (0.65 + r() * 0.65);
    frond(
      s,
      v(),
      a,
      length * (grass ? 0.6 : 0.91),
      length * (grass ? 0.72 : 0.32 + r() * 0.44),
      length * (grass ? 0.02 : 0.39),
      length * (grass ? 0.92 : tile === 7 ? 0.55 : 0.5),
      tile,
      new Color(grass && b.id === "patagonia" ? "#dcbe89" : "#dce9b9"),
      (r() - 0.5) * 0.3,
    );
  }
  return s.geometry();
}

export function fallenBranch() {
  const wood = new Surface(),
    color = new Color("#a59b7c");
  limb(
    wood,
    [
      v(-2.1, -0.04, 0.13),
      v(-1, 0.16, 0),
      v(0.66, 0.03, -0.15),
      v(1.75, 0.19, -0.4),
      v(2.65, 0.38, -0.23),
    ],
    [0.24, 0.22, 0.135, 0.07, 0.018],
    color,
    8,
  );
  limb(
    wood,
    [v(-0.65, 0.12, -0.04), v(-0.23, 0.52, -0.33), v(0.13, 0.66, -0.49)],
    [0.13, 0.057, 0.018],
    color,
    5,
  );
  limb(
    wood,
    [v(0.8, 0.06, -0.16), v(1.39, 0.1, 0.19), v(1.9, -0.05, 0.39)],
    [0.092, 0.048, 0.014],
    color,
    5,
  );
  return wood.geometry();
}
