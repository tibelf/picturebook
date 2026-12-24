// Browser renderer for the editable Blender stage. Local production bundle in ../../viewer.min.js.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { bindSpreads } from "./folios.js";

import { stagePlay } from "./puppets.js";
const mount = document.getElementById("world");
const get = (id) => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const modelURL = "model/pop-up-book.glb";

async function readModel() {
  if (location.protocol !== "file:") {
    const response = await fetch(modelURL);
    if (!response.ok) throw new Error("Cannot load the scene");
    return response.arrayBuffer();
  }
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.onload = resolve;
    script.onerror = reject;
    script.src = "model/offline-model.js";
    document.head.append(script);
  });
  const compressed = Uint8Array.from(atob(window.packedBook), (c) =>
    c.charCodeAt(0),
  );
  delete window.packedBook;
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
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.06, 0);
  camera.position.set(0.95, 6.64, 12.9);
  const readingDistance = camera.position.distanceTo(controls.target);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.minDistance = readingDistance * 0.7;
  controls.maxDistance = readingDistance * 1.45;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = 1.36;
  controls.minAzimuthAngle = -1.05;
  controls.maxAzimuthAngle = 1.05;
  controls.update();
  controls.saveState();
  controls.enabled = false;
  scene.add(new THREE.HemisphereLight(0xffedd7, 0x9098aa, 1.85));
  const sun = new THREE.DirectionalLight(0xffe2bb, 1.9);
  sun.position.set(-4.4, 8, -3.1);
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
  const fill = new THREE.DirectionalLight(0xcacfff, 0.95);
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

  const { scene: raw } = await new GLTFLoader().parseAsync(
    await readModel(),
    "",
  );
  const folios = bindSpreads(raw, scene, batch);
  const play = stagePlay({
    folios,
    scene,
    camera,
    mount,
    button: get("playScene"),
    status: get("status"),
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
  for (const orb of folios.crystals) {
    glowSprite(orb, 0xa65aff, 0, 0, 0, 2.6);
  }
  let current = 0,
    arrival = null,
    exploring = false,
    dirty = true;
  function show(n) {
    current = n;
    arrival = null;
    folios.open(n);
    play.switchTo(n);
    dirty = true;
    mount.setAttribute(
      "aria-label",
      scenes[n].title + " — three-dimensional pop-up spread",
    );
  }
  const readingEye = camera.position.clone(),
    offset = new THREE.Vector2(),
    gaze = new THREE.Vector2();
  mount.addEventListener("pointermove", (e) => {
    if (exploring || reduce.matches || e.buttons || e.pointerType !== "mouse")
      return;
    const b = mount.getBoundingClientRect();
    gaze.set(
      ((e.clientX - b.left) / b.width - 0.5) * 1.0,
      (0.5 - (e.clientY - b.top) / b.height) * 0.32,
    );
  });
  mount.addEventListener("pointerleave", () => gaze.set(0, 0));
  function changeMode(on) {
    exploring = on;
    gaze.set(0, 0);
    offset.set(0, 0);
    controls.enabled = on;
    get("orbitBtn").setAttribute("aria-pressed", String(on));
    get("orbitBtn").lastElementChild.textContent = on
      ? "Finish exploring"
      : "Explore in 3D";
    mount.classList.toggle("exploring", on);
    get("resetView").hidden = !on;
    if (!on) {
      controls.reset();
      dirty = true;
    }
  }
  get("orbitBtn").onclick = () => changeMode(!exploring);
  get("resetView").onclick = () => {
    controls.reset();
    dirty = true;
  };
  controls.addEventListener("change", () => {
    frameCamera();
    dirty = true;
  });
  window.popBook = {
    show,
    turn(target, p) {
      arrival = null;
      play.fold();
      folios.turn(target, p);
      dirty = true;
    },
    reset() {
      show(current);
    },
    get exploring() {
      return exploring;
    },
  };
  const copy = document.querySelector(".copy");
  get("storyText").append(copy);
  document.body.classList.add("live-book");
  const turnHint = document.querySelector(".turn-hint");
  const originalHint = turnHint.innerHTML;
  turnHint.lastChild.textContent =
    " Tap a figure to interact · Drag the page to turn";
  get("threeTools").hidden = false;
  get("storyStrip").hidden = false;
  function frameCamera() {
    const w = mount.clientWidth,
      h = mount.clientHeight;
    if (!w || !h) return;
    const ratio = w / h;
    camera.aspect = ratio;
    camera.updateMatrixWorld();
    const shift = readingDistance - camera.position.distanceTo(controls.target);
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
  // Render on demand, with a gentle glint confined to the active spell.
  const projectedFocus = new THREE.Vector3();
  function frameAction() {
    if (camera.view?.enabled) camera.clearViewOffset();
    const weight = exploring || reduce.matches ? 0 : play.focusWeight;
    if (!weight) return;
    projectedFocus.copy(play.focusPoint).project(camera);
    const {width, height} = renderer.domElement;
    const zoom = 1 + .65 * weight;
    const w = width / zoom, h = height / zoom;
    // Keep the crop within the reading frame as the shot moves toward the actor.
    const x = THREE.MathUtils.clamp((projectedFocus.x + 1) * width / 2 - w / 2, 0, width - w);
    const y = THREE.MathUtils.clamp((1 - projectedFocus.y) * height / 2 - h / 2, 0, height - h);
    camera.setViewOffset(width, height, x, y, w, h);
  }
  let last = 0,
    lastPose = 0;
  renderer.setAnimationLoop((now) => {
    if (document.hidden) return;
    if (
      !exploring &&
      !reduce.matches &&
      offset.distanceToSquared(gaze) > 0.00001
    ) {
      offset.lerp(gaze, 0.1);
      camera.position.copy(readingEye);
      camera.position.x += offset.x;
      camera.position.y += offset.y;
      camera.lookAt(controls.target);
      dirty = true;
    }
    if (arrival !== null) {
      const t = Math.min(1, Math.max(0, (now - arrival) / 850));
      folios.unfold(t * t * (3 - 2 * t));
      dirty = true;
      if (t === 1) arrival = null;
    }
    if (!get("dialog").open && now - lastPose > 38) {
      dirty = play.tick(now) || dirty;
      lastPose = now;
    }
    const orbs = folios.activeCrystals();
    if (
      orbs.length &&
      !reduce.matches &&
      !get("dialog").open &&
      now - last > 80
    ) {
      for (const orb of orbs) orb.rotation.y = 0.055 * Math.sin(now * 0.0004);
      last = now;
      dirty = true;
    }
    if (dirty) {
      frameAction();
      renderer.render(scene, camera);
      dirty = false;
    }
  });
  renderer.domElement.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      controls.dispose();
      document
        .querySelector(".page-left")
        .insertBefore(copy, document.querySelector(".page-left .paper-footer"));
      delete window.popBook;
      document.body.classList.remove("live-book");
      turnHint.innerHTML = originalHint;
      get("threeTools").hidden = true;
      get("storyStrip").hidden = true;
      mount.replaceChildren();
      get("status").textContent = "The printed edition is active.";
    },
    { once: true },
  );
}
run().catch((e) => {
  console.warn("Printed edition active.", e);
  mount.replaceChildren();
});
