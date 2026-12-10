import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Vector3,
  type Scene,
  type Texture,
} from "three";
import { animalModel } from "./animals";
import { randomFrom, fauna, type Species, type Biome } from "./biomes";

export interface Obstacle {
  x: number;
  z: number;
  radius: number;
  solid?: boolean;
}
type Crossing = {
  x: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  height: number;
  speed: number;
  pause: number;
};

function distanceToSegment(
  o: Obstacle,
  x: number,
  z: number,
  dx: number,
  dz: number,
) {
  const t = Math.max(
    0,
    Math.min(1, ((o.x - x) * dx + (o.z - z) * dz) / (dx * dx + dz * dz || 1)),
  );
  return Math.hypot(x + dx * t - o.x, z + dz * t - o.z) - o.radius;
}

function crossing(
  species: Species,
  flies: boolean,
  camera: PerspectiveCamera,
  yaw: number,
  trunks: Obstacle[],
  cover: Obstacle[],
  random: () => number,
): Crossing | null {
  const small = species === "Chucao tapaculo" || species === "Southern pudú";
  const extent = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
  const acrossX = Math.cos(yaw),
    acrossZ = -Math.sin(yaw);
  const forwardX = acrossZ,
    forwardZ = -acrossX;
  const footprint = small ? 0.16 : flies ? 0.25 : 0.44;
  let best: Crossing | null = null,
    bestCover = Infinity;
  for (let attempt = 0; attempt < 48; attempt++) {
    const depth =
      (small ? 3.4 : flies ? 3.7 : 4.4) + random() * (small ? 2 : 3.3);
    // In dense stands, try shorter paths in openings to either side of the view.
    const viewWidth = Math.min(9, Math.max(1.8, extent * depth));
    const half = viewWidth * (1 - attempt / 60) + 0.7;
    const side = random() < 0.5 ? -1 : 1,
      slant = (random() - 0.5) * 0.39;
    const offset = (random() - 0.5) * viewWidth * 1.45;
    const midX = camera.position.x + depth * forwardX + offset * acrossX,
      midZ = camera.position.z + depth * forwardZ + offset * acrossZ;
    const dx = side * 2 * half * (acrossX + slant * forwardX),
      dz = side * 2 * half * (acrossZ + slant * forwardZ);
    const x = midX - dx * 0.5,
      z = midZ - dz * 0.5;
    if (
      trunks.some(
        (o) =>
          distanceToSegment(o, x, z, dx, dz) < footprint ||
          distanceToSegment(
            o,
            camera.position.x,
            camera.position.z,
            midX - camera.position.x,
            midZ - camera.position.z,
          ) < 0.08,
      )
    )
      continue;
    if (
      !flies &&
      cover.some(
        (o) => o.solid && distanceToSegment(o, x, z, dx, dz) < footprint,
      )
    )
      continue;
    const obscured = flies
      ? 0
      : cover.filter((o) => distanceToSegment(o, x, z, dx, dz) < footprint)
          .length;
    if (obscured >= bestCover) continue;
    bestCover = obscured;
    best = {
      x,
      z,
      dx,
      dz,
      length: Math.hypot(dx, dz),
      height: flies ? 1.95 + random() * 0.85 : 0,
      speed: flies
        ? 2.3 + random() * 0.85
        : small
          ? 0.65 + random() * 0.32
          : 1.03 + random() * 0.36,
      pause: flies ? 0 : 1.5 + random() * 2.2,
    };
    if (!obscured) break;
  }
  return best;
}

export function createWildlife(
  scene: Scene,
  camera: PerspectiveCamera,
  biome: Biome,
  seed: number,
  trunks: Obstacle[],
  cover: Obstacle[],
  contact: Texture,
  gl: WebGL2RenderingContext,
  sighting: (name: Species | "") => void,
) {
  const random = randomFrom(seed ^ 0x68c3a261),
    species = fauna[biome.id];
  const material = new MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    vertexColors: true,
  });
  // Fine flecks follow the surface of each articulated part and soften at a distance.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 animalPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nanimalPoint=position;",
      );
    shader.fragmentShader =
      `varying vec3 animalPoint;
      float coatNoise(vec2 p){
        vec2 cell=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        vec4 n=fract(sin(dot(cell,vec2(41.1,77.3))+vec4(0.,41.1,77.3,118.4))*14219.57);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
    ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 uv=vec2(animalPoint.x+.5*animalPoint.z,animalPoint.y+.31*animalPoint.x);
      vec2 fine=uv*vec2(41.,137.);
      float detail=1.-smoothstep(.35,1.6,length(fwidth(fine)));
      diffuseColor.rgb*=(.83+.32*coatNoise(uv*vec2(8.,19.)))*(1.+detail*(coatNoise(fine)-.5)*.42);
    `,
      );
  };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const models = new Map<Species, ReturnType<typeof animalModel>>();
  const group = new Group();
  scene.add(group);
  const shadow = new Mesh(
    new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      map: contact,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.visible = false;
  scene.add(shadow);
  let ready = 4 + random() * 5,
    previous: number | undefined,
    pending: number | undefined,
    label = "";
  let encounter: {
    rig: ReturnType<typeof animalModel>;
    name: Species;
    route: Crossing;
    start: number;
  } | null = null;
  const spot = new Vector3();
  function identify(name: Species | "") {
    if (label !== name) {
      label = name;
      sighting(name);
    }
  }

  // Query the actual torso draw against the forest depth buffer before awarding a sighting.
  let query: WebGLQuery | null = null,
    querying = false,
    candidate = false,
    observed = false;
  function clearQuery() {
    if (query) gl.deleteQuery(query);
    query = null;
    querying = false;
    candidate = false;
    observed = false;
  }
  function beginVisibility() {
    if (!candidate || observed || query) return;
    query = gl.createQuery();
    if (query) {
      gl.beginQuery(gl.ANY_SAMPLES_PASSED, query);
      querying = true;
    }
  }
  function endVisibility() {
    if (querying) {
      gl.endQuery(gl.ANY_SAMPLES_PASSED);
      querying = false;
    }
  }
  // Return a sleep duration between encounters. Only a visible crossing needs frames.
  function update(time: number, yaw: number) {
    if (!encounter) {
      if (time < ready) return ready - time;
      const index: number =
        pending ??
        (previous === undefined || random() < 0.35
          ? Math.floor(random() * 2)
          : 1 - previous);
      pending = index;
      const name = species[index],
        flies = index === 1 && name !== "Chucao tapaculo";
      const route = crossing(name, flies, camera, yaw, trunks, cover, random);
      if (!route) {
        ready = time + 1.5 + random() * 1.5;
        return ready - time;
      }
      let rig = models.get(name);
      if (!rig) {
        rig = animalModel(name, material);
        rig.torso.onBeforeRender = beginVisibility;
        rig.torso.onAfterRender = endVisibility;
        models.set(name, rig);
        group.add(rig.root);
      }
      previous = index;
      pending = undefined;
      rig.root.visible = true;
      shadow.visible = true;
      encounter = { rig, name, route, start: time };
    }
    const { rig, name, route, start } = encounter,
      age = time - start,
      duration = route.length / route.speed;
    const still = reducedMotion.matches;
    const middle = duration * 0.5,
      moving = age < middle || age >= middle + route.pause;
    const distance =
      route.speed *
      (Math.min(age, middle) + Math.max(0, age - middle - route.pause));
    const progress = still ? 0.5 : distance / route.length;
    if (still ? age >= 6 : progress >= 1) {
      clearQuery();
      rig.root.visible = false;
      shadow.visible = false;
      encounter = null;
      identify("");
      ready = time + 12 + random() * 20;
      return ready - time;
    }
    const x = route.x + route.dx * progress,
      z = route.z + route.dz * progress;
    const poseTime = still ? 1 : age;
    const hop =
      name === "Chucao tapaculo" && moving && !still
        ? 0.12 * Math.abs(Math.sin(distance * 12))
        : 0;
    const y = route.height
      ? route.height +
        0.22 * Math.sin(progress * Math.PI * 2) +
        0.09 * Math.sin(poseTime * 3.6)
      : hop + (name === "Chucao tapaculo" ? 0.083 : 0);
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = Math.atan2(-route.dz, route.dx);
    rig.pose(still ? 0 : distance, poseTime, moving && !still);
    material.opacity = still
      ? 1
      : Math.min(1, age / 0.48, (duration + route.pause - age) / 0.55);
    const size =
      name === "Lowland tapir"
        ? 1.13
        : name === "Southern pudú"
          ? 0.51
          : name === "Chucao tapaculo"
            ? 0.14
            : route.height
              ? 0.32
              : 0.87;
    shadow.position.set(x, 0.018, z);
    shadow.scale.set(size, 1, size * 0.47);
    shadow.rotation.y = rig.root.rotation.y;
    shadow.material.opacity = material.opacity * (route.height ? 0.33 : 0.78);
    spot.set(x, y + (route.height ? 0 : size * 0.78), z).project(camera);
    const visible =
      material.opacity > 0.7 &&
      Math.abs(spot.x) < 0.92 &&
      Math.abs(spot.y) < 0.9 &&
      Math.abs(spot.z) < 1 &&
      !trunks.some(
        (o) =>
          distanceToSegment(
            o,
            camera.position.x,
            camera.position.z,
            x - camera.position.x,
            z - camera.position.z,
          ) < 0,
      );
    candidate = visible;
    if (query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      observed ||=
        visible && Boolean(gl.getQueryParameter(query, gl.QUERY_RESULT));
      gl.deleteQuery(query);
      query = null;
    }
    identify(visible && observed ? name : "");
    if (still && candidate && !observed) return 0.1;
    return still ? Math.max(0.01, 6 - age) : 0;
  }
  return { update, dispose: clearQuery };
}
