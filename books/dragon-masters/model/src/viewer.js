import { characters, isChild, isDragon } from "./cast-art.js";
import { paperCast } from "./paper-cast.js";
import { arrivalLight } from "./arrival.js";
// Browser renderer for the editable Blender stage. Local production bundle in ../../viewer.min.js.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import worm from "../../assets/dragons/worm.svg";
import coil from "../../assets/dragons/worm-coil.svg";
import Argent from "../../assets/dragons/Argent.svg";
import Vulcan from "../../assets/dragons/Vulcan.svg";
import Hema from "../../assets/dragons/Hema.svg";
import { bindSpreads } from "./folios.js";

import { stagePlay } from "./puppets.js";
const mount = document.getElementById("world");
const get = (id) => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

async function readModel(modelURL, offlineScript, packed) {
  if (!window[packed] && location.protocol !== "file:") {
    const response = await fetch(modelURL);
    if (!response.ok) throw new Error("Cannot load the scene");
    return response.arrayBuffer();
  }
  if (!window[packed])
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.onload = resolve;
      script.onerror = reject;
      script.src = offlineScript;
      document.head.append(script);
    });
  const compressed = Uint8Array.from(atob(window[packed]), (c) =>
    c.charCodeAt(0),
  );
  delete window[packed];
  return new Response(
    new Blob([compressed])
      .stream()
      .pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}

// Join repeated blocks for drawing, retaining the folding pivots and Blender master.
function batch(section) {
  section.updateWorldMatrix(true, true);
  const inverse = section.matrixWorld.clone().invert(),
    groups = new Map(),
    originals = [];
  section.traverse((obj) => {
    if (!obj.isMesh) return;
    if (Array.isArray(obj.material)) return;
    const material = obj.material,
      geom = obj.geometry.index
        ? obj.geometry.toNonIndexed()
        : obj.geometry.clone();
    geom.applyMatrix4(
      new THREE.Matrix4().multiplyMatrices(inverse, obj.matrixWorld),
    );
    // Only attributes used by the materials need to survive the render batch.
    for (const key of Object.keys(geom.attributes))
      if (!["position", "normal", "uv"].includes(key))
        geom.deleteAttribute(key);
    if (!geom.hasAttribute("uv"))
      geom.setAttribute(
        "uv",
        new THREE.BufferAttribute(
          new Float32Array(geom.attributes.position.count * 2),
          2,
        ),
      );
    if (!groups.has(material)) groups.set(material, []);
    groups.get(material).push(geom);
    originals.push(obj);
  });
  for (const obj of originals) obj.removeFromParent();
  groups.forEach((geometries, material) => {
    const geometry = mergeGeometries(geometries);
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = !material.transparent;
    object.receiveShadow = !material.transparent;
    section.add(object);
    geometries.forEach((g) => g.dispose());
  });
}

async function run() {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0, 0);
  mount.append(renderer.domElement);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const target = new THREE.Vector3(0, 1.06, 0);
  const seat = new THREE.Spherical().setFromVector3(
    new THREE.Vector3(0.22, 8.20, 12.15).sub(target),
  );
  const view = seat.clone();
  const readingDistance = seat.radius;
  camera.position.setFromSpherical(view).add(target);
  camera.lookAt(target);
  scene.add(new THREE.HemisphereLight(0xffedd7, 0x9098aa, 1.85));
  const sun = new THREE.DirectionalLight(0xffe2bb, 1.9);
  sun.position.set(-5, 8, 3.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -8,
    right: 8,
    top: 8,
    bottom: -8,
    near: 0.3,
    far: 27,
  });
  sun.shadow.normalBias = 0.011;
  sun.shadow.bias = -0.00015;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xfff3e0, 0.68);
  fill.position.set(3, 5, 6);
  scene.add(fill);
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ color: 0x071b12, opacity: 0.33 }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -0.498;
  contact.receiveShadow = true;
  scene.add(contact);
  const ambientShadow = document.createElement("canvas");
  ambientShadow.width = ambientShadow.height = 128;
  const ctx = ambientShadow.getContext("2d"),
    gr = ctx.createRadialGradient(64, 64, 18, 64, 64, 64);
  gr.addColorStop(0, "rgba(5,17,12,.8)");
  gr.addColorStop(0.54, "rgba(6,17,12,.55)");
  gr.addColorStop(1, "rgba(8,20,16,0)");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 10),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(ambientShadow),
      transparent: true,
      depthWrite: false,
    }),
  );
  pool.position.y = -0.496;
  pool.rotation.x = -Math.PI / 2;
  scene.add(pool);

  const loader = new GLTFLoader();
  const [{scene: raw}, cutout] = await Promise.all([
    readModel("model/pop-up-book.glb", "model/offline-model.js", "packedBook")
      .then(data => loader.parseAsync(data, "")),
    paperCast({worm, "worm-coil": coil, Vulcan, Argent, Hema}),
  ]);
  const mounts = [];
  raw.traverse((o) => {
    if (
      characters.includes(o.userData.puppet) ||
      isDragon(o.userData.puppet)
    )
      mounts.push(o);
  });
  for (const part of mounts) {
    part.clear();
    part.add(cutout(part.userData.puppet));
    part.userData.cutout = true;
    part.userData.articulated = true;
  }
  // The children witness the binding from the opposite leaf.
  const witnessLeaf = mounts.find(
    (o) =>
      o.userData.puppet === "Griffith" && o.parent.name.endsWith("Spread04"),
  ).parent;
  for (const [name, x, z] of [
    ["Drake", -2.82, 1.77],
    ["Rori", -3.91, 1.25],
  ]) {
    const source = mounts.find((o) => o.userData.puppet === name);
    const part = new THREE.Group();
    part.name = name + "_witness";
    part.position.set(x, 0.11, z);
    part.scale.copy(source.scale);
    part.rotation.y = 0.17;
    part.userData = { puppet: name, articulated: true, cutout: true };
    part.add(cutout(name));
    witnessLeaf.add(part);
    mounts.push(part);
  }
  const folios = bindSpreads(raw, scene, batch);
  // Keep a soft footprint under each standing figure, even in the shade
  // of a wing or arch. Add after binding so the plane isn't part of the rig.
  const footprint = new THREE.PlaneGeometry(1, 1);
  const softShadow = new THREE.MeshBasicMaterial({
    map: pool.material.map,
    transparent: true,
    depthWrite: false,
    opacity: 0.38,
  });
  for (const part of mounts) {
    const k = part.userData.puppet;
    const child = isChild(k);
    if (!child && !isDragon(k) && !["Hulda", "Griffith", "FurAdept", "NorthAdept"].includes(k))
      continue;
    const shadow = new THREE.Mesh(footprint, softShadow);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(child ? 0.49 : 0.62, child ? 0.32 : 0.47, 1);
    if (isDragon(k)) shadow.scale.set(k === "worm" ? 2.3 : 1.06, .27, 1);
    shadow.position.set(0, 0.012, child ? 0.02 : 0);
    shadow.raycast = () => {};
    part.add(shadow);
  }
  const play = stagePlay({
    folios,
    scene,
    camera,
    mount,
    button: get("playScene"),
    reduce,
  });
  play.wire();
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = haloCanvas.height = 96;
  const brush = haloCanvas.getContext("2d"),
    radiance = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
  radiance.addColorStop(0, "rgba(255,255,255,.7)");
  radiance.addColorStop(0.22, "rgba(255,255,255,.34)");
  radiance.addColorStop(0.58, "rgba(255,255,255,.09)");
  radiance.addColorStop(1, "rgba(255,255,255,0)");
  brush.fillStyle = radiance;
  brush.fillRect(0, 0, 96, 96);
  const glowMap = new THREE.CanvasTexture(haloCanvas);
  function glowSprite(parent, color, x, y, z, diameter) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        color,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(diameter);
    parent.add(sprite);
  }
  for (const lamp of folios.lamps) {
    for (const { x, y, z, radius } of lamp.userData.wicks)
      glowSprite(lamp, 0xff9738, x, y, z, radius);
  }
  for (const orb of folios.crystals) {
    glowSprite(orb, 0xa65aff, 0, 0, 0, 2.6);
  }
  const paintArrival = arrivalLight(scene, glowMap);
  const spellLight = new THREE.PointLight(0x5cffae, 0, 4.5);
  scene.add(spellLight);
  let foldWeight = 0;
  let current = 0,
    arrival = null,
    dirty = true;
  function show(n) {
    current = n;
    document.body.dataset.page = n + 1;
    foldWeight = 0;
    spellLight.color.set(n === 0 ? 0x58ffa5 : n === 3 ? 0xc16bff : 0xffb04a);
    const lightPositions = {
      0: [-1.66, 0.78, 1.68],
      3: [2, 1.35, 0.82],
      4: [-2.2, 1.65, 1.97],
    };
    spellLight.position.set(...(lightPositions[n] ?? [1.66, 1.72, 1.16]));
    spellLight.intensity = [1.54, 0, 1.6, 4.4, 1.9, 0.12, 1.5, 0.2][n];
    arrival = null;
    folios.open(n);
    play.switchTo(n);
    dirty = true;
    mount.setAttribute(
      "aria-label",
      scenes[n].title +
        ". Drag the table to rotate and the paper to turn. Use A and D to rotate, W and S to tilt, R to reset.",
    );
  }
  function orient(dx = 0, dy = 0, scale = 1) {
    view.theta -= dx * 0.006;
    view.phi = THREE.MathUtils.clamp(view.phi - dy * 0.004, 0.25, 1.44);
    view.radius = THREE.MathUtils.clamp(
      view.radius * scale,
      readingDistance * 0.73,
      readingDistance * 1.38,
    );
    camera.position.setFromSpherical(view).add(target);
    camera.lookAt(target);
    frameCamera();
    dirty = true;
  }
  function home() {
    view.copy(seat);
    orient();
  }
  get("resetView").onclick = home;
  mount.addEventListener(
    "wheel",
    (e) => {
      if (!window.popBook || get("dialog").open) return;
      e.preventDefault();
      orient(
        0,
        0,
        Math.exp(
          THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160) *
            0.0015,
        ),
      );
    },
    { passive: false },
  );
  mount.onkeydown = (e) => {
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === "r") home();
    else if (["a", "s", "w", "d"].includes(key))
      orient(
        key === "a" ? 44 : key === "d" ? -44 : 0,
        key === "w" ? 42 : key === "s" ? -42 : 0,
      );
    else return;
    e.preventDefault();
  };
  window.popBook = {
    show,
    revealEye: play.revealEye,
    turn(target, p) {
      arrival = null;
      foldWeight = Math.sin(Math.PI * p);
      if (current === 0)
        spellLight.intensity =
          1.54 * (1 - THREE.MathUtils.smoothstep(p, 0, 0.49));
      play.fold();
      folios.turn(target, p);
      dirty = true;
    },
    reset() {
      show(current);
    },
    orient,
    hit: play.hit,
    tap: play.react,
    pull: play.pull,
    attend: play.attend,
  };

  document.body.classList.add("live-book");

  get("headline").hidden = false;
  get("threeTools").hidden = false;
  get("storyStrip").hidden = false;
  function frameCamera() {
    const w = mount.clientWidth,
      h = mount.clientHeight;
    if (!w || !h) return;
    const ratio = w / h;
    camera.aspect = ratio;
    camera.updateMatrixWorld();
    const shift = readingDistance - camera.position.distanceTo(target);
    let tangent = 0.055;
    function include(x, y, z) {
      const v = new THREE.Vector3(x, y, z).applyMatrix4(
        camera.matrixWorldInverse,
      );
      const depth = Math.max(1, -v.z + shift);
      tangent = Math.max(
        tangent,
        Math.abs(v.y) / depth,
        Math.abs(v.x) / (depth * ratio),
      );
    }
    for (const x of [-5.38, 5.38])
      for (const z of [-3.16, 3.18]) include(x, -0.51, z);
    for (const x of [-3.35, 3.46]) include(x, 3.72, -1.8);
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(tangent * 1.055));
    camera.updateProjectionMatrix();
  }
  function resize() {
    frameCamera();
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    dirty = true;
  }
  new ResizeObserver(resize).observe(mount);
  resize();
  show(index);
  if (!reduce.matches) {
    arrival = performance.now();
    folios.unfold(0);
  }
  // Actions always play in the reader's chosen framing.
  function frameSpread() {
    const { width, height } = renderer.domElement;
    const portrait = THREE.MathUtils.clamp(
      (1.15 - width / height) * 1.55,
      0,
      1,
    );
    const zoom = 1 + portrait * .12 - .12 * foldWeight + (current === 0 ? .135 * Math.sin(view.theta) ** 2 : 0);
    const w = width / zoom,
      h = height / zoom;
    camera.setViewOffset(
      width,
      height,
      (width - w) * 0.5,
      height * (0.45 + portrait * 0.063 + foldWeight * 0.035) - h * 0.5,
      w,
      h,
    );
  }
  let lastPose = 0;
  renderer.setAnimationLoop((now) => {
    if (document.hidden) return;
    if (arrival !== null) {
      const t = Math.min(
        1,
        Math.max(0, (now - arrival) / (current === 0 ? 1250 : 850)),
      );
      folios.unfold(t * t * (3 - 2 * t));
      if (current === 0)
        spellLight.intensity = 1.54 + 12 * Math.sin(Math.PI * t);
      dirty = true;
      if (t === 1) arrival = null;
    }
    if (!get("dialog").open && now - lastPose > 38) {
      dirty = play.tick(now) || dirty;
      lastPose = now;
    }
    if (dirty) {
      const reading = current === 0 ? firstReading.time : null;
      const flash = reading !== null
        ? (reading < 7 ? THREE.MathUtils.clamp(reading / 7, 0, 1) : 1)
        : arrival === null
          ? 1
          : THREE.MathUtils.clamp((now - arrival) / 1250, 0, 1);
      if (reading !== null && !reduce.matches) {
        const lift = Math.sin(Math.PI * THREE.MathUtils.smoothstep(reading, 0, 8));
        spellLight.intensity = 1.54 + 11 * lift;
      }
      paintArrival(
        current === 0 && foldWeight === 0,
        now * 0.001,
        flash,
        play.pendant,
        reduce.matches,
        reading,
      );
      folios.cutaway(view.theta);
      frameSpread();
      renderer.render(scene, camera);
      document.body.classList.remove("preparing");
      dirty = false;
    }
  });
  renderer.domElement.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      mount.onkeydown = null;

      delete window.popBook;
      document.body.classList.remove("live-book");

      get("headline").hidden = true;
      get("threeTools").hidden = true;
      get("storyStrip").hidden = true;
      mount.replaceChildren();
      get("status").textContent = "The printed edition is active.";
    },
    { once: true },
  );
}
run().catch((e) => {
  document.body.classList.remove("preparing");
  console.warn("Printed edition active.", e);
  mount.replaceChildren();
});
