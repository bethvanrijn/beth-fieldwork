import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Quaternion,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Species } from "./biomes";

type Point = [number, number, number];
type Ring = [x: number, y: number, height: number, width: number];
type Rig = {
  root: Group;
  torso: Mesh;
  pose: (distance: number, time: number, moving: boolean) => void;
};
const UP = new Vector3(0, 1, 0);

// Each articulated part is one draw call with baked vertex colors.
class Sculpt {
  private pieces: BufferGeometry[] = [];
  private add(shape: BufferGeometry, color: string, belly = color) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.deleteAttribute("uv");
    const top = new Color(color),
      bottom = new Color(belly),
      tint = new Color();
    const positions = geo.getAttribute("position"),
      normals = geo.getAttribute("normal");
    const colors = [];
    for (let i = 0; i < positions.count; i++) {
      const amount = Math.max(0, -normals.getY(i));
      tint.copy(top).lerp(bottom, amount * amount);
      colors.push(tint.r, tint.g, tint.b);
    }
    geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
    this.pieces.push(geo);
  }
  oval(center: Point, radii: Point, color: string, tilt = 0, roll = 0) {
    const g = new SphereGeometry(1, 12, 8);
    g.scale(...radii)
      .rotateZ(tilt)
      .rotateX(roll)
      .translate(...center);
    this.add(g, color);
  }
  stem(a: Point, b: Point, base: number, tip: number, color: string) {
    const from = new Vector3(...a),
      to = new Vector3(...b),
      axis = to.clone().sub(from);
    const shape = new CylinderGeometry(tip, base, axis.length(), 8);
    const center = from.lerp(to, 0.5);
    shape.applyQuaternion(
      new Quaternion().setFromUnitVectors(UP, axis.normalize()),
    );
    shape.translate(center.x, center.y, center.z);
    this.add(shape, color);
  }
  // Elliptical cross sections describe the silhouette from rump to muzzle.
  profile(rings: Ring[], coat: string, belly = coat) {
    const verts: number[] = [],
      indices: number[] = [],
      sides = 16;
    for (const [x, y, h, w] of rings) {
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides;
        verts.push(x, y + h * Math.cos(angle), w * Math.sin(angle));
      }
    }
    for (let row = 1; row < rings.length; row++)
      for (let i = 0; i < sides; i++) {
        const a = (row - 1) * sides + i,
          next = (row - 1) * sides + ((i + 1) % sides);
        indices.push(a, next, a + sides, next, next + sides, a + sides);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(verts, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    this.add(g, coat, belly);
  }
  finish(
    parent: Group,
    material: MeshLambertMaterial,
    offset: Point = [0, 0, 0],
  ) {
    const geom = mergeGeometries(this.pieces)!;
    const mesh = new Mesh(geom, material);
    mesh.receiveShadow = true;
    const joint = new Group();
    joint.position.set(...offset);
    joint.add(mesh);
    parent.add(joint);
    return joint;
  }
}

const coats = {
  Huemul: ["#857460", "#d3bd99", "#58524c"],
  "Southern pudú": ["#a65d32", "#d69c69", "#6d422f"],
  "Black-tailed deer": ["#a38367", "#e5c9a2", "#665243"],
  "Lowland tapir": ["#60534f", "#927e70", "#504749"],
} as const;

function mammal(species: keyof typeof coats, mat: MeshLambertMaterial): Rig {
  const [coat, belly, legColor] = coats[species];
  const tapir = species === "Lowland tapir",
    pudu = species === "Southern pudú";
  const root = new Group(),
    body = new Sculpt();
  const hip = tapir ? 0.73 : pudu ? 0.67 : 0.82;
  body.profile(
    [
      [-0.84, hip + 0.06, 0.02, 0.02],
      [-0.76, hip + 0.1, 0.22, 0.19],
      [-0.56, hip + 0.13, 0.32, 0.3],
      [-0.32, hip + 0.12, 0.35, 0.31],
      [0.04, hip + 0.09, 0.34, 0.3],
      [0.3, hip + 0.11, 0.36, 0.28],
      [0.48, hip + 0.15, 0.29, 0.24],
      [0.57, hip + 0.19, 0.19, 0.16],
      [0.59, hip + 0.2, 0.01, 0.01],
    ],
    coat,
    belly,
  );
  const tail = species === "Black-tailed deer" ? "#3b3330" : coat;
  body.oval([-0.78, hip + 0.1, 0], [0.075, 0.075, tapir ? 0.06 : 0.09], tail);
  if (!pudu && !tapir)
    body.oval([-0.8, hip + 0.015, 0], [0.075, 0.15, 0.075], tail, -0.18);
  if (tapir)
    body.oval([0.3, hip + 0.46, 0], [0.4, 0.09, 0.065], "#453b38", 0.17);
  const torso = body.finish(root, mat).children[0] as Mesh;

  const skull = new Sculpt();
  if (tapir) {
    skull.profile(
      [
        [-0.12, 0.01, 0.12, 0.17],
        [0.03, 0.07, 0.24, 0.22],
        [0.21, 0.09, 0.25, 0.21],
        [0.36, 0.07, 0.22, 0.17],
        [0.5, 0.045, 0.15, 0.13],
        [0.66, -0.02, 0.115, 0.11],
        [0.72, -0.1, 0.09, 0.085],
        [0.71, -0.16, 0.05, 0.066],
        [0.69, -0.18, 0.01, 0.025],
      ],
      coat,
      belly,
    );
    skull.oval([0.44, -0.057, 0], [0.18, 0.075, 0.118], "#807063");
  } else {
    skull.oval([0.115, 0.145, 0], [0.3, 0.17, 0.17], coat, 0.86);
    skull.profile(
      [
        [0.12, 0.36, 0.1, 0.1],
        [0.21, 0.4, 0.18, 0.15],
        [0.33, 0.4, 0.165, 0.142],
        [0.42, 0.36, 0.11, 0.113],
        [0.54, 0.31, 0.079, 0.078],
        [0.61, 0.3, 0.045, 0.064],
        [0.62, 0.3, 0.012, 0.035],
      ],
      coat,
      belly,
    );
    skull.oval([0.598, 0.31, 0], [0.052, 0.044, 0.07], "#322d29");
    skull.oval([0.51, 0.254, 0], [0.084, 0.03, 0.062], belly, -0.15);
  }
  for (const side of [-1, 1]) {
    const earY = tapir ? 0.34 : 0.61,
      earX = tapir ? 0.068 : 0.188;
    const earTall = tapir ? 0.095 : pudu ? 0.101 : 0.148;
    skull.oval(
      [earX, earY, side * 0.122],
      [0.083, earTall, 0.04],
      tapir ? "#cfc6a7" : coat,
      0.36,
      -side * 0.55,
    );
    skull.oval(
      [earX + 0.013, earY + 0.005, side * 0.147],
      [0.057, earTall * 0.76, 0.024],
      tapir ? "#453c39" : "#785c4c",
      0.36,
      -side * 0.55,
    );
    skull.oval(
      [
        tapir ? 0.32 : 0.35,
        tapir ? 0.165 : 0.434,
        side * (tapir ? 0.194 : 0.138),
      ],
      [0.035, 0.031, 0.014],
      tapir ? coat : belly,
    );
    skull.oval(
      [
        tapir ? 0.326 : 0.355,
        tapir ? 0.17 : 0.439,
        side * (tapir ? 0.202 : 0.147),
      ],
      [0.025, 0.022, 0.012],
      "#211d1a",
    );
    if (!tapir && !pudu) {
      const stem: Point = [0.243, 0.528, side * 0.084],
        fork: Point = [0.193, 0.743, side * 0.14],
        bend: Point = [0.04, 0.88, side * 0.21];
      const bone = "#c4a783";
      skull.stem(stem, fork, 0.033, 0.026, bone);
      skull.stem(fork, bend, 0.027, 0.018, bone);
      skull.stem(bend, [-0.012, 0.989, side * 0.224], 0.018, 0.003, bone);
      skull.stem(fork, [0.28, 0.893, side * 0.152], 0.024, 0.003, bone);
      if (species === "Black-tailed deer")
        skull.stem(bend, [0.12, 1.01, side * 0.205], 0.016, 0.003, bone);
    }
  }
  const head = skull.finish(root, mat, [0.39, hip + 0.24, 0]);
  const legs: { upper: Group; shin: Group; phase: number }[] = [];
  for (const rear of [true, false])
    for (const side of [-1, 1]) {
      const thigh = new Sculpt(),
        calf = new Sculpt(),
        kneeX = rear ? 0.105 : -0.025;
      const kneeY = -hip * 0.48,
        footX = rear ? -0.065 : 0.026;
      thigh.oval(
        [rear ? 0.036 : 0, -0.03, 0],
        [rear ? 0.19 : 0.12, 0.245, 0.12],
        coat,
        rear ? 0.3 : 0.05,
      );
      thigh.stem(
        [0, 0, 0],
        [kneeX, kneeY, 0],
        rear ? 0.128 : 0.093,
        tapir ? 0.076 : 0.06,
        coat,
      );
      const hock: Point = [rear ? -0.16 : 0.026, -hip * 0.18, 0],
        hoof: Point = [footX, -hip - kneeY + 0.055, 0];
      calf.stem(
        [0, 0, 0],
        hock,
        tapir ? 0.082 : 0.063,
        tapir ? 0.064 : 0.045,
        legColor,
      );
      calf.stem(
        hock,
        hoof,
        tapir ? 0.066 : 0.048,
        tapir ? 0.06 : 0.038,
        legColor,
      );
      calf.oval(
        [hoof[0] + 0.022, hoof[1] - 0.012, 0],
        [tapir ? 0.1 : 0.076, 0.046, tapir ? 0.069 : 0.045],
        "#392f2a",
      );
      const upper = thigh.finish(root, mat, [
        rear ? -0.51 : 0.34,
        hip,
        side * 0.18,
      ]);
      const shin = calf.finish(upper, mat, [kneeX, kneeY, 0]);
      legs.push({
        upper,
        shin,
        phase: (rear ? 1.05 : 0) + (side === 1 ? Math.PI : 0),
      });
    }
  const size = pudu ? 0.44 : tapir ? 1.22 : species === "Huemul" ? 0.94 : 1;
  root.scale.setScalar(size);
  return {
    root,
    torso,
    pose(distance, t, moving) {
      const stride = (distance * 6) / size;
      for (const { upper, shin, phase } of legs) {
        const swing = moving ? Math.sin(stride + phase) : 0;
        upper.rotation.z = 0.31 * swing;
        shin.rotation.z = moving
          ? -0.39 * Math.max(0, -Math.cos(stride + phase))
          : 0;
      }
      head.rotation.z = moving
        ? -0.06 + 0.036 * Math.cos(stride * 2)
        : 0.025 + 0.065 * Math.sin(t * 1.7);
      head.rotation.y = moving
        ? 0.045 * Math.sin(stride * 0.5)
        : 0.48 * Math.sin(t * 1.2);
    },
  };
}

const plumage = {
  "Magellanic woodpecker": ["#272a2c", "#c93229", "#24292c", "#ded9c9"],
  "Chucao tapaculo": ["#846f53", "#bb6336", "#766047", "#725d45"],
  "Scarlet macaw": ["#ce362f", "#e74432", "#f2b83b", "#2868ab"],
  "Steller’s jay": ["#2d659b", "#292c36", "#3467ac", "#284d80"],
} as const;

function bird(species: keyof typeof plumage, mat: MeshLambertMaterial): Rig {
  const root = new Group(),
    bird = new Sculpt(),
    wings: Group[] = [];
  const [coat, head, wing, tip] = plumage[species];
  const macaw = species === "Scarlet macaw",
    chucao = species === "Chucao tapaculo",
    jay = species === "Steller’s jay";
  bird.profile(
    [
      [-0.31, 0, 0.012, 0.015],
      [-0.24, 0.012, 0.068, 0.073],
      [-0.15, 0.01, 0.104, 0.097],
      [0.015, 0.0, 0.139, 0.115],
      [0.14, 0.035, 0.12, 0.1],
      [0.18, 0.06, 0.056, 0.07],
    ],
    coat,
    chucao ? "#b5aba0" : coat,
  );
  bird.oval([0.127, 0.112, 0], [0.122, 0.119, 0.099], head);
  if (chucao) bird.oval([0.106, 0.035, 0], [0.096, 0.095, 0.099], "#b96d3c");
  if (jay || (!chucao && !macaw))
    bird.stem(
      [0.12, 0.18, 0],
      [jay ? 0.04 : 0.012, jay ? 0.33 : 0.256, 0],
      0.071,
      0.003,
      head,
    );
  for (const side of [-1, 1]) {
    if (macaw)
      bird.oval([0.18, 0.124, side * 0.067], [0.07, 0.056, 0.039], "#f2dfbe");
    bird.oval(
      [0.167, 0.146, side * (macaw ? 0.102 : 0.088)],
      [0.018, 0.018, 0.009],
      macaw ? "#e7d581" : "#282320",
    );
    bird.oval(
      [0.17, 0.149, side * (macaw ? 0.109 : 0.094)],
      [0.01, 0.011, 0.005],
      "#171919",
    );
    bird.stem(
      [-0.2, -0.001, side * 0.031],
      [
        macaw ? -0.8 : chucao ? -0.38 : -0.49,
        chucao ? 0.17 : -0.072,
        side * 0.058,
      ],
      0.046,
      0.003,
      macaw ? "#b52e38" : wing,
    );
    if (chucao) {
      bird.stem(
        [-0.008, -0.085, side * 0.048],
        [-0.034, -0.184, side * 0.05],
        0.01,
        0.007,
        "#755147",
      );
      bird.stem(
        [-0.034, -0.184, side * 0.05],
        [0.012, -0.19, side * 0.06],
        0.008,
        0.003,
        "#755147",
      );
    }
    const panel = new Sculpt();
    if (chucao) {
      panel.oval([-0.075, 0, 0], [0.155, 0.067, 0.03], wing, 0.09);
    } else {
      // Overlapping coverts, secondaries and primaries give the wing a feathered trailing edge.
      panel.oval([-0.014, 0, side * 0.105], [0.145, 0.035, 0.18], coat);
      for (let i = 0; i < 8; i++) {
        const f = i / 7,
          z = side * (0.105 + 0.27 * f);
        panel.oval(
          [-0.08 - 0.065 * f, 0, z],
          [0.16 - 0.046 * f, 0.018, 0.069],
          i < 4 ? wing : tip,
          0.04,
        );
      }
      for (let i = 0; i < 5; i++) {
        const f = i / 4;
        panel.stem(
          [-0.07 + 0.065 * f, 0, side * (0.27 + 0.07 * f)],
          [-0.26 + 0.18 * f, -0.012, side * (0.4 + 0.15 * f)],
          0.036,
          0.002,
          tip,
        );
      }
    }
    wings.push(panel.finish(root, mat, [0, 0.042, side * 0.082]));
  }
  if (macaw) {
    bird.oval([0.247, 0.119, 0], [0.074, 0.064, 0.065], "#e9d4b0", -0.23);
    bird.stem([0.279, 0.116, 0], [0.284, 0.037, 0], 0.04, 0.005, "#54443e");
  } else
    bird.stem(
      [0.202, 0.109, 0],
      [chucao ? 0.292 : 0.364, 0.106, 0],
      0.042,
      0.003,
      jay ? "#33373c" : "#938777",
    );
  const torso = bird.finish(root, mat).children[0] as Mesh;
  const scale = macaw ? 1 : chucao ? 0.45 : jay ? 0.58 : 0.64;
  root.scale.setScalar(scale);
  return {
    root,
    torso,
    pose(distance, t) {
      if (chucao) {
        root.rotation.z = 0.12 + 0.08 * Math.sin(distance * 24);
        return;
      }
      const beat = Math.sin(t * (macaw ? 9 : jay ? 16 : 19));
      const flap = (0.28 + 0.72 * Math.max(0, Math.sin(t * 1.8) + 0.25)) * beat;
      wings[0].rotation.x = flap * 0.95;
      wings[1].rotation.x = -flap * 0.95;
      root.rotation.z = 0.045 * Math.cos(t * 3);
    },
  };
}

export function animalModel(species: Species, mat: MeshLambertMaterial) {
  if (species in coats) return mammal(species as keyof typeof coats, mat);
  return bird(species as keyof typeof plumage, mat);
}
