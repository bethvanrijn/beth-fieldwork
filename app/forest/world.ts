import {
  Box3,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  MeshBasicMaterial,
  OrthographicCamera,
  WebGLRenderTarget,
  LinearMipmapLinearFilter,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from "three";
import { cellSeed, randomFrom, type Biome, type Species } from "./biomes";
import { fallenBranch, treeModel, understoryModel } from "./botany";

import { createWildlife, type Obstacle } from "./wildlife";

export interface WalkInput {
  right: number;
  forward: number;
  turn: number;
}
type Batch = InstancedMesh<
  BufferGeometry,
  MeshLambertMaterial | MeshBasicMaterial
>;
const tau = 2 * Math.PI;
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const sunDirection = new Vector3(-0.58, 0.77, -0.42).normalize();

function skyMaterial(b: Biome, seed: number) {
  return new ShaderMaterial({
    side: DoubleSide,
    depthWrite: false,
    uniforms: {
      sky: { value: new Color(b.sky) },
      mist: { value: new Color(b.mist) },
      sun: { value: sunDirection },
      phase: { value: seed % 100 },
      ridge: { value: b.id === "patagonia" ? 0.13 : 0.032 },
    },
    vertexShader: `varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray; uniform vec3 sky,mist,sun; uniform float phase,ridge;
      void main(){vec3 d=normalize(ray); float az=atan(d.z,d.x);
        float horizon=ridge*(.9+.43*sin(az*5.+phase)+.24*cos(az*13.)+.13*sin(az*29.));
        vec3 c=mix(mist,sky,smoothstep(.02,.77,d.y));
        c=mix(c,mist*vec3(.80,.84,.84),smoothstep(-.005,.065,d.y)*(1.-smoothstep(horizon-.015,horizon+.015,d.y)));
        float glow=max(0.,dot(d,sun)); c+=vec3(.5,.34,.15)*pow(glow,13.)+vec3(.85,.7,.42)*smoothstep(.997,.9996,glow);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export async function loadWorldTextures() {
  const loader = new TextureLoader();
  const maps = await Promise.allSettled(
    ["bark", "foliage", "litter", "earth"].map((name) =>
      loader.loadAsync("/forest/" + name + ".webp"),
    ),
  );
  const values: Texture[] = [];
  for (const map of maps)
    if (map.status === "fulfilled") values.push(map.value);
  if (values.length !== maps.length) {
    values.forEach((map) => map.dispose());
    throw new Error("Forest textures could not load.");
  }
  for (const t of values) {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
  }
  for (const t of [values[0], values[2], values[3]])
    t.wrapS = t.wrapT = RepeatWrapping;
  return {
    bark: values[0],
    foliage: values[1],
    litter: values[2],
    earth: values[3],
  };
}
export type WorldTextures = Awaited<ReturnType<typeof loadWorldTextures>>;

export function createWorld(
  canvas: HTMLCanvasElement,
  b: Biome,
  seed: number,
  maps: WorldTextures,
  sighting: (name: Species | "") => void,
) {
  const mobile = matchMedia("(pointer: coarse)").matches;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !mobile,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.5));
  const scene = new Scene(),
    camera = new PerspectiveCamera(69, 1, 0.07, 220);
  camera.rotation.order = "YXZ";
  camera.position.set(0, 1.62, 0);
  let yaw = 0,
    pitch = 0.045;
  const sunlight = new DirectionalLight(b.light, 2.2);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sunlight.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
    near: 1,
    far: 115,
  });
  sunlight.shadow.normalBias = 0.055;
  sunlight.shadow.bias = -0.00045;
  scene.add(
    new HemisphereLight("#f0f2dc", "#998664", 1.45),
    sunlight,
    sunlight.target,
  );
  scene.fog = new FogExp2(b.mist, b.haze);

  const backdrop = new Mesh(
    new CylinderGeometry(125, 125, 350, 80, 1, false),
    skyMaterial(b, seed),
  );
  backdrop.renderOrder = -2;
  scene.add(backdrop);

  const woodMat = new MeshLambertMaterial({
    map: maps.bark,
    vertexColors: true,
    side: DoubleSide,
  });
  const leafMat = new MeshLambertMaterial({
    map: maps.foliage,
    vertexColors: true,
    side: DoubleSide,
    alphaTest: 0.32,
  });
  const groundMat = new MeshLambertMaterial({
    color: "#f1ebca",
    map: maps.litter,
  });
  const soil = new Color(b.earth);
  groundMat.onBeforeCompile = (shader) => {
    shader.uniforms.earth = { value: maps.earth };
    shader.uniforms.soil = { value: soil };
    shader.uniforms.seedPhase = { value: seed % 247 };
    shader.vertexShader =
      "varying vec2 groundXZ;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\ngroundXZ=(modelMatrix*vec4(transformed,1.)).xz;",
      );
    shader.fragmentShader =
      `varying vec2 groundXZ; uniform sampler2D earth; uniform vec3 soil; uniform float seedPhase;
       float hashGround(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
       float noiseGround(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
       return mix(mix(hashGround(i),hashGround(i+vec2(1,0)),f.x),mix(hashGround(i+vec2(0,1)),hashGround(i+vec2(1)),f.x),f.y);}
      ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
        vec2 p=groundXZ; float meadow=noiseGround(p*.16+seedPhase);
        vec3 leaves=texture2D(map,p*.28).rgb;
        vec3 dirt=texture2D(earth,mat2(.6,.8,-.8,.6)*p*.21).rgb;
        vec3 base=mix(leaves,dirt,smoothstep(.23,.79,meadow)*.94);
        float moss=smoothstep(.42,.82,noiseGround(p*.32+12.)*.63+noiseGround(p*1.6)*.37);
        diffuseColor.rgb*=mix(base,base*.62+soil*.22,moss)*(.72+.43*meadow);
      `,
      );
  };
  const ground = new Mesh(new PlaneGeometry(260, 260), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const batches: Batch[] = [];
  const count = 480,
    holder = new Object3D();
  function batch(
    geometry: BufferGeometry,
    material: MeshLambertMaterial | MeshBasicMaterial,
    capacity: number,
    casts: boolean,
  ) {
    const m = new InstancedMesh(geometry, material, capacity);
    m.count = 0;
    m.castShadow = casts;
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    batches.push(m);
    return m;
  }
  // Render each local tree into a small transparent portrait for the far canopy.
  // Nearby trunks and branches stay fully modeled while the horizon can extend into fog.
  const portraits: WebGLRenderTarget[] = [];
  const studio = new Scene();
  studio.add(new HemisphereLight("#fff7dd", "#a49c82", 1.7));
  const keyLight = new DirectionalLight(b.light, 1.6);
  keyLight.position.copy(sunDirection);
  studio.add(keyLight);
  function portrait(trunk: BufferGeometry, crown: BufferGeometry) {
    trunk.computeBoundingBox();
    crown.computeBoundingBox();
    const box = new Box3().union(trunk.boundingBox!).union(crown.boundingBox!);
    const size = box.getSize(new Vector3());
    const width = Math.max(size.x, size.z) * 1.18,
      height = size.y * 1.05;
    const eye = new OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      0.1,
      120,
    );
    eye.position.set(0, height / 2, 58);
    eye.lookAt(0, height / 2, 0);
    const target = new WebGLRenderTarget(384, 512, {
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
    });
    target.texture.colorSpace = SRGBColorSpace;
    portraits.push(target);
    const barkMesh = new Mesh(trunk, woodMat),
      crownMesh = new Mesh(crown, leafMat);
    studio.add(barkMesh, crownMesh);
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(target);
    renderer.render(studio, eye);
    renderer.setRenderTarget(null);
    studio.remove(barkMesh, crownMesh);
    const mat = new MeshBasicMaterial({
      map: target.texture,
      alphaTest: 0.33,
      side: DoubleSide,
    });
    return batch(
      new PlaneGeometry(width, height).translate(0, height / 2, 0),
      mat,
      count,
      false,
    );
  }
  const trees = Array.from({ length: 5 }, (_, i) => {
    const model = treeModel(b, i, cellSeed(i, 71, seed));
    return {
      wood: batch(model.wood, woodMat, count, true),
      leaf: batch(model.foliage, leafMat, count, true),
      far: portrait(model.wood, model.foliage),
      radius: model.radius,
    };
  });
  const plants = Array.from({ length: 3 }, (_, i) =>
    batch(understoryModel(b, i, cellSeed(i, 84, seed)), leafMat, 550, false),
  );
  const stoneMat = new MeshLambertMaterial({
    color: b.id === "patagonia" ? "#caccb7" : "#a5ad8f",
    map: maps.earth,
  });
  const rock = batch(new IcosahedronGeometry(1, 1), stoneMat, count, true);
  const log = batch(fallenBranch(), woodMat, count, true);
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(22,20,12,0.65)");
  gradient.addColorStop(0.42, "rgba(22,20,12,0.38)");
  gradient.addColorStop(1, "rgba(22,20,12,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const contactMap = new CanvasTexture(shadowCanvas);
  const contactMat = new MeshLambertMaterial({
    map: contactMap,
    transparent: true,
    depthWrite: false,
  });
  const contacts = batch(
    new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    contactMat,
    count,
    false,
  );

  const blockers: Obstacle[] = [],
    cover: Obstacle[] = [];
  const wildlife = createWildlife(
    scene,
    camera,
    b,
    seed,
    blockers,
    cover,
    contactMap,
    renderer.getContext() as WebGL2RenderingContext,
    sighting,
  );
  function instance(
    m: Batch,
    x: number,
    y: number,
    z: number,
    angle: number,
    sx: number,
    sy = sx,
    sz = sx,
  ) {
    holder.position.set(x, y, z);
    holder.rotation.set(0, angle, 0);
    holder.scale.set(sx, sy, sz);
    holder.updateMatrix();
    m.setMatrixAt(m.count++, holder.matrix);
  }
  let cx = Infinity,
    cz = Infinity;
  function populate() {
    const step = b.spacing;
    cx = Math.round(camera.position.x / step);
    cz = Math.round(camera.position.z / step);
    batches.forEach((m) => {
      m.count = 0;
    });
    blockers.length = 0;
    cover.length = 0;
    // Absolute cell coordinates reproduce the same grove after walking away and back.
    for (let dx = -11; dx <= 11; dx++)
      for (let dz = -11; dz <= 11; dz++) {
        const distance = dx * dx + dz * dz;
        if (distance > 121) continue;
        const gx = cx + dx,
          gz = cz + dz,
          r = randomFrom(cellSeed(gx, gz, seed));
        const x = (gx + (r() - 0.5) * 0.92) * step,
          z = (gz + (r() - 0.5) * 0.92) * step;
        const tree = trees[Math.floor(r() * trees.length)],
          scale = 0.58 + r() * 0.9,
          angle = r() * tau;
        if (Math.hypot(x, z) > 3.5 && r() > 0.065) {
          if (distance > 20) {
            instance(
              tree.far,
              x,
              0,
              z,
              Math.atan2(camera.position.x - x, camera.position.z - z),
              scale,
            );
          } else {
            instance(tree.wood, x, 0, z, angle, scale);
            instance(tree.leaf, x, 0, z, angle, scale);
            instance(
              contacts,
              x,
              0.012,
              z,
              angle,
              tree.radius * scale * 2.9,
              1,
              tree.radius * scale * 2.9,
            );
            blockers.push({ x, z, radius: tree.radius * scale + 0.22 });
          }
        }
        if (distance > 20) continue;
        // Saplings interrupt the open space beneath the main canopy.
        const sapX = x + (r() - 0.5) * step,
          sapZ = z + (r() - 0.5) * step;
        if (r() < 0.46 && Math.hypot(sapX, sapZ) > 4.2) {
          const sap = trees[b.id === "amazon" ? 0 : 1],
            size = 0.28 + r() * 0.37;
          instance(sap.wood, sapX, 0, sapZ, angle, size);
          instance(sap.leaf, sapX, 0, sapZ, angle, size);
          blockers.push({ x: sapX, z: sapZ, radius: sap.radius * size + 0.17 });
        }
        const density = b.id === "patagonia" ? 7 : b.id === "amazon" ? 12 : 11;
        for (let j = 0; j < density; j++) {
          const xx = (gx + r() - 0.5) * step,
            zz = (gz + r() - 0.5) * step;
          const variety = Math.floor(r() * 3),
            rotation = r() * tau,
            size = 0.4 + r() ** 1.5 * (b.id === "amazon" ? 1.3 : 1.05);
          if (Math.hypot(xx, zz) > 1.25 + size * 1.5) {
            instance(plants[variety], xx, -0.018, zz, rotation, size);
            if (distance < 10 && size > 0.65)
              cover.push({ x: xx, z: zz, radius: size * 0.64 });
          }
        }
        if (r() < 0.43) {
          const facing = r() * tau,
            width = 0.32 + r() * 0.94,
            height = 0.23 + r() * 0.48,
            depth = 0.43 + r() * 0.64;
          instance(rock, x + 1.8, -0.12, z + 1.1, facing, width, height, depth);
          if (distance < 10)
            cover.push({
              x: x + 1.8,
              z: z + 1.1,
              radius: Math.max(width, depth) * 0.85,
              solid: true,
            });
        }
        if (r() < 0.16) {
          const facing = r() * tau,
            size = 0.7 + r() * 0.7;
          instance(log, x - 1, 0.12, z - 1.6, facing, size);
          if (distance < 10)
            for (const along of [-1.5, 0, 1.5])
              cover.push({
                x: x - 1 + along * size * Math.cos(facing),
                z: z - 1.6 - along * size * Math.sin(facing),
                radius: 0.65 * size,
                solid: true,
              });
        }
      }
    batches.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
    ground.position.set(cx * step, 0, cz * step);
    sunlight.target.position.set(cx * step, 0, cz * step);
    sunlight.position
      .copy(sunlight.target.position)
      .addScaledVector(sunDirection, 60);
    renderer.shadowMap.needsUpdate = true;
  }
  function updateCamera() {
    if (
      cx !== Math.round(camera.position.x / b.spacing) ||
      cz !== Math.round(camera.position.z / b.spacing)
    )
      populate();
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    backdrop.position.copy(camera.position);
  }
  function draw() {
    updateCamera();
    renderer.render(scene, camera);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }
  function look(x: number, y: number) {
    yaw -= x * 0.004;
    pitch = clamp(pitch - y * 0.0033, -1.13, 1.23);
  }
  function open(x: number, z: number) {
    return !blockers.some(
      (o) => (x - o.x) ** 2 + (z - o.z) ** 2 < o.radius ** 2,
    );
  }
  function update(input: WalkInput, dt: number, time: number) {
    const { right, forward, turn } = input;
    const oldX = camera.position.x,
      oldZ = camera.position.z;
    yaw += turn * dt * 1.5;
    const speed = (dt * 3.3) / Math.max(1, Math.hypot(right, forward));
    const x =
      camera.position.x +
      (right * Math.cos(yaw) - forward * Math.sin(yaw)) * speed;
    const z =
      camera.position.z +
      (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * speed;
    if (open(x, camera.position.z)) camera.position.x = x;
    if (open(camera.position.x, z)) camera.position.z = z;
    updateCamera();
    const sleep = wildlife.update(time, yaw);
    renderer.render(scene, camera);
    return {
      sleep,
      distance: Math.hypot(camera.position.x - oldX, camera.position.z - oldZ),
    };
  }
  function dispose() {
    wildlife.dispose();
    const geometries = new Set<BufferGeometry>(),
      materials = new Set<Material>();
    scene.traverse((obj) => {
      if (obj instanceof Mesh) {
        geometries.add(obj.geometry);
        for (const mat of ([] as Material[]).concat(obj.material))
          materials.add(mat);
        if (obj instanceof InstancedMesh) obj.dispose();
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    portraits.forEach((target) => target.dispose());
    sunlight.shadow.dispose();
    contactMap.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { resize, look, update, dispose };
}
