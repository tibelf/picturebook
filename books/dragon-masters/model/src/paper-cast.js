import {dragonLayers, makePaperDragon, animateDragonPaper} from "./paper-dragon-splits.js";
import * as T from "three";
import { characters, dragonNames, pattern, isChild, isDragon } from "./cast-art.js";

// One atlas, multiple independent articulated copies. Dimensions in pattern units.
const cuts = {
  head: [-76, -14, 152, 170],
  backHead: [-76, -14, 152, 170],
  backBody: [-56, 77, 112, 130],
  eyes: [-32, -10, 64, 20],
  body: [-56, 77, 112, 130],
  leg: [-20, -16, 52, 66],
  upper: [-20, -18, 40, 58],
  lower: [-26, -14, 52, 52],
};

// Pack each contour separately. The border between prints protects mipmaps
// from the neighbouring piece when the camera is far away.
export function layoutCast(sheets) {
  const catalog = new Map(), width = 1360, height = 1720, res = 2;
  let x = 5, y = 5, line = 0;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width*res}" height="${height*res}" viewBox="0 0 ${width} ${height}">`;
  for (const k of [...characters, ...dragonNames]) {
    const c = isDragon(k) ? null : pattern(k);
    const layers = c ? Object.entries(cuts).filter(([id]) => c[id])
      .map(([id,bounds]) => ({id,bounds,ink:c[id]})) : dragonLayers(sheets[k]);
    const geo = {};
    for (const {id, bounds: [left, top, w, h], ink} of layers) {
      if (x + w + 5 > width) { x = 5; y += line + 9; line = 0; }
      if (y + h > height) throw new Error("Paper atlas overflow at " + k);
      svg += `<g id="${k}-${id}" transform="translate(${x-left} ${y-top})">${ink}</g>`;
      const g = new T.PlaneGeometry(w,h);
      const uv = g.attributes.uv;
      for (let j = 0; j < 4; j++)
        uv.setXY(j,(x + uv.getX(j)*w)/width,1-(y+(1-uv.getY(j))*h)/height);
      geo[id] = g;
      x += w + 9;
      line = Math.max(line, h);
    }
    catalog.set(k, { c, geo, layers });
  }
  return {catalog, svg: svg + "</svg>", width: width * res, height: height * res};
}
export async function paperCast(sheets) {
  const { catalog, svg, width, height } = layoutCast(sheets);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height),
    data = pixels.data;
  // A light stipple, fixed in the paper so it travels with the ink.
  let seed = 7567;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const shade = (seed >>> 28) - 7;
    data[i] += shade;
    data[i + 1] += shade;
    data[i + 2] += shade;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: 0x969696,
    alphaTest: 0.46,
    side: T.DoubleSide,
  });
  // Transparent margins must not intercept another figure or the map.
  function pick(ray, hits) {
    const start = hits.length;
    T.Mesh.prototype.raycast.call(this, ray, hits);
    for (let i = hits.length - 1; i >= start; i--) {
      const uv = hits[i].uv;
      const index =
        Math.floor((1 - uv.y) * canvas.height) * canvas.width +
        Math.floor(uv.x * canvas.width);
      if (data[index * 4 + 3] < 118) hits.splice(i, 1);
    }
  }
  const front = mat.clone(),
    back = mat.clone();
  front.side = T.FrontSide;
  back.side = T.BackSide;
  return (k) => makePaperFigure(catalog, k, mat, pick, front, back);
}
export function makePaperFigure(
  catalog,
  k,
  mat,
  pick,
  front = mat,
  back = mat,
) {
  const entry = catalog.get(k);
  if (!entry) return null;
  if (isDragon(k)) return makePaperDragon(entry, k, mat, pick);
  const { c, geo } = entry;
  const root = new T.Group();
  root.name = k + " paper";
  root.scale.setScalar(1 / 200);
  function hinge(parent, id, x, y, z) {
    const g = new T.Group();
    g.name = id;
    g.position.set(x, -y, z);
    parent.add(g);
    return g;
  }
  function cut(parent, id, x, y, z, mirror = 1) {
    const [l, t, w, h] = cuts[id],
      card = new T.Mesh(
        geo[id],
        id.startsWith("back")
          ? back
          : id === "head" || id === "eyes" || (id === "body" && c.backBody)
            ? front
            : mat,
      );
    card.name = id;
    card.castShadow = true;
    card.receiveShadow = false;
    if (pick) card.raycast = pick;
    card.position.set((x + l + w / 2) * mirror, -(y + t + h / 2), z);
    card.scale.x = mirror;
    parent.add(card);
  }
  const chest = hinge(root, "chest", 0, -200, 0);
  cut(chest, "body", 0, 0, 0);
  if (c.backBody) cut(chest, "backBody", 0, 0, 0);
  const head = hinge(chest, "nod", 0, 96, 4);
  cut(head, "head", 0, -96, 0);
  cut(head, "backHead", 0, -96, 0);
  const eyes = hinge(head, "gaze", 0, c.eyeY - 96, 1);
  cut(eyes, "eyes", 0, 0, 0);
  for (const side of [-1, 1]) {
    const letter = side === 1 ? "R" : "L";
    const upper = hinge(chest, "arm" + letter, c.shoulder * side, c.armY, 1.4);
    cut(upper, "upper", 0, 0, 0, side);
    const lower = hinge(upper, "cuff", 0, c.elbow, 1.15);
    cut(lower, "lower", 0, 0, 0, side);
    const tip = hinge(lower, "fingertip", 0, c.wrist, 0);
    upper.userData.paper_joint = "arm" + letter + "Upper";
    lower.userData.paper_joint = "arm" + letter + "Lower";
    tip.userData.paper_tip = "arm" + letter;
    if (isChild(k)) {
      const leg = hinge(root, "boot" + letter, 16 * side, -44, -1);
      cut(leg, "leg", 0, 0, 0, side);
    }
  }
  return root;
}

// Rest poses are in shoulder and elbow angles, left arm first.
const poses = {
  Drake: [-0.38, 0.29, 0.48, -0.94],
  Rori: [-0.72, 1.48, 0.55, -1.19],
  Jean: [-0.26, 0.12, 0.65, -1.36],
  Darma: [-0.54, 1.14, 0.24, 0.08],
  Griffith: [-0.48, -0.2, 0.36, -0.52],
  Hulda: [-0.35, 0.19, 0.64, 0.52],
  Maldred: [-0.26, 0.12, 0.26, -0.12],
  NorthAdept: [-0.29, 0.22, 0.46, 0.19],
  FurAdept: [-0.49, -0.21, 0.32, -0.24],
};
export function animatePaper(actor, page, time, t, idle, bend, still) {
  const { paper, kind, phase, part } = actor;
  if (paper?.root?.userData.paper_dragon) {
    animateDragonPaper(actor, page, time, t, idle, bend, still);
    return;
  }
  const wave = kind === "Maldred" ? 0 : Math.sin(Math.PI * t),
    fixed = still || kind === "Maldred";
  const clock = time + phase,
    look =
      kind === "Maldred"
        ? 0
        : page === 0 && kind === "Drake"
          ? -1
          : (page === 5 && kind === "Darma") || (page === 7 && kind === "Jean")
            ? 1
            : Math.sign(
                (page === 3 || (page === 4 && kind.endsWith("Adept")) ? 2 : 0) -
                  part.parent.parent.position.x,
              );
  const step =
    page === 6 && paper.left ? T.MathUtils.smoothstep(t, 0, 0.58) : 0;
  const stride = Math.sin(step * Math.PI * 4) * Math.sin(Math.PI * step);
  if (paper.left) {
    paper.left.rotation.z = -0.075 + stride * 0.49;
    paper.right.rotation.z = 0.075 - stride * 0.49;
    part.position.x += 0.36 * step;
    part.position.y += 0.046 * Math.abs(stride);
  }
  paper.head.rotation.z =
    idle * 0.048 +
    look * (bend * 0.21 + (kind === "Jean" ? 0.09 : 0.042)) +
    stride * 0.06;
  paper.head.position.y = -96 + 0.85 * idle - 3.5 * bend;
  const blink = fixed
    ? 0
    : Math.max(0, 1 - Math.abs((clock % 4.27) - 2.1) * 10.2);
  paper.eyes.scale.y = 1 - 0.94 * blink;
  paper.eyes.position.x =
    kind === "Maldred" ? 0 : look * (1.6 + wave * 1.75) + idle * 0.85;
  paper.eyes.position.y = paper.restEyeY - bend * 2;
  for (const { name, upper, lower } of actor.limbs) {
    const side = name === "armR" ? 1 : -1;
    const arm = side < 0 ? 0 : 2;
    upper.rotation.z =
      poses[kind][arm] + side * (0.057 * idle + 0.08 * wave + stride * 0.37);
    lower.rotation.z = poses[kind][arm + 1] + side * 0.046 * idle;
    if (page === 4 && kind === "Jean" && side > 0)
      lower.rotation.z +=
        2.55 * Math.sin(Math.PI * T.MathUtils.smoothstep(t, 0, 0.55));
    if (page === 4 && kind === "Rori" && side < 0)
      upper.rotation.z -=
        1.2 * Math.sin(Math.PI * T.MathUtils.smoothstep(t, 0.52, 1));
  }
}

