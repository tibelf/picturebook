import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
const $ = (s) => document.querySelector(s);
const canvas = $("canvas"),
  parent = $("section");
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 10);
const angles = Array.from($("#angles").children);
let mesh,
  yaw = 0,
  detail = false,
  plain = false,
  pic = 0;
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(2.5, devicePixelRatio));
scene.add(new T.HemisphereLight(0xfff9ee, 0xe4dada, 2.0));
for (const [x, y, z, power] of [
  [-3, 5, 4, 1.5],
  [4, 3, -4, 1.85],
  [2, 1, 4, 0.48],
]) {
  const light = new T.DirectionalLight(0xfff8ed, power);
  light.position.set(x, y, z);
  scene.add(light);
}
const clay = new T.MeshStandardMaterial({ color: 0xcabdab, roughness: 0.87 });
const ink = document.createElement("canvas");
ink.width = ink.height = 128;
const ctx = ink.getContext("2d"),
  fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
fade.addColorStop(0, "#331b0bd0");
fade.addColorStop(0.43, "#41230e6c");
fade.addColorStop(1, "#41230e00");
ctx.fillStyle = fade;
ctx.fillRect(0, 0, 128, 128);
const penumbra = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(ink),
  transparent: true,
  depthWrite: false,
});
const shadow = new T.Group();
for (const d of [-1, 1]) {
  const contact = new T.Mesh(new T.PlaneGeometry(0.23, 0.038), penumbra);
  contact.position.x = d * 0.095;
  shadow.add(contact);
}
scene.add(shadow);
function draw() {
  const width = parent.clientWidth,
    height = parent.clientHeight,
    ratio = width / height;
  const frame = detail
    ? Math.max(0.375, 0.32 / ratio)
    : Math.max(1.16, 0.535 / ratio);
  const zoom = height / frame,
    center = detail ? 0.848 : 0.5;
  const profile = [
    [587, 112, 628],
    [810, 110, 630],
    [1046, 115, 628],
  ][pic];
  const [cx, top, bottom] = profile;
  const scale = zoom / (bottom - top);
  const side = pic === 1 ? 102 : 126;
  $("#original").style.maskImage =
    "linear-gradient(to right, transparent " +
    (cx - side) * scale +
    "px, black " +
    (cx - side + 22) * scale +
    "px, black " +
    (cx + side - 22) * scale +
    "px, transparent " +
    (cx + side) * scale +
    "px),linear-gradient(to bottom,transparent " +
    (top - 24) * scale +
    "px,black " +
    (top - 4) * scale +
    "px,black " +
    (bottom + 7) * scale +
    "px,transparent " +
    (bottom + 30) * scale +
    "px)";
  $("#original").style.maskComposite = "intersect";
  Object.assign($("#original").style, {
    width: 1672 * scale + "px",
    left: width / 2 - cx * scale + "px",
    top: height / 2 + (center - 1) * zoom - top * scale + "px",
  });
  $("#ref").textContent = "原画 · " + angles[pic].textContent;
  const deg = Math.round((yaw * 180) / Math.PI);
  $("#angle").textContent = "3D 样稿 · " + deg + "°";
  angles.forEach((el, i) =>
    el.setAttribute("aria-pressed", (deg - 90 * i) % 360 === 0),
  );
  $("#clay").setAttribute("aria-pressed", plain);
  $("#closeup").setAttribute("aria-pressed", detail);
  if (!mesh) return;
  renderer.setSize(width, height, false);
  Object.assign(camera, {
    left: (-frame * ratio) / 2,
    right: (frame * ratio) / 2,
    bottom: -frame / 2,
    top: frame / 2,
  });
  camera.position.set(0, center, 3);
  camera.updateProjectionMatrix();
  mesh.rotation.y = -yaw;
  shadow.scale.x = 0.75 + 0.25 * Math.abs(Math.cos(yaw));
  shadow.visible = !plain;
  scene.overrideMaterial = plain ? clay : null;
  renderer.render(scene, camera);
}
angles.forEach(
  (el, i) =>
    (el.onclick = () => {
      pic = i;
      yaw = (i * Math.PI) / 2;
      draw();
    }),
);
$("#clay").onclick = () => {
  plain = !plain;
  draw();
};
$("#closeup").onclick = () => {
  detail = !detail;
  draw();
};
let down;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  down = [e.clientX, yaw];
};
canvas.onpointermove = (e) => {
  if (!down) return;
  yaw =
    (down[1] + ((down[0] - e.clientX) * Math.PI) / canvas.clientWidth) %
    (2 * Math.PI);
  pic = Math.round((Math.acos(Math.cos(yaw)) * 2) / Math.PI);
  draw();
};
canvas.onlostpointercapture = () => (down = null);
new ResizeObserver(draw).observe(parent);
const data = Uint8Array.from(atob($("#bytes").textContent), (c) =>
  c.charCodeAt(0),
);
$("#download").href = URL.createObjectURL(
  new Blob([data], { type: "model/gltf-binary" }),
);
new GLTFLoader().parse(
  data.buffer,
  "",
  (g) => {
    mesh = g.scene;
    scene.add(mesh);
    $("#status").hidden = true;
    draw();
  },
  () => {
    $("#status").textContent = "模型加载失败";
  },
);
