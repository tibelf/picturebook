// Handmade scenery in GLTF coordinates. Each group has a foot on one leaf.
// Units, pivots and mesh names correspond to the packed Blender model.
import * as T from "three";
import { spots } from "./opening-pose.js";
import { isDragon } from "./cast-art.js";

const paper = new Map();
// Subtle, repeatable paper grain on the cut panels, including offline builds.
const fibers = new Uint8Array(128 * 128 * 4);
let seed = 17;
for (let i = 0; i < fibers.length; i += 4) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  const tone = 224 + (seed >>> 27);
  fibers.set([tone, tone, tone, 255], i);
}
const grain = new T.DataTexture(fibers, 128, 128);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.magFilter = T.LinearFilter;
grain.generateMipmaps = true;
grain.needsUpdate = true;
function stock(color) {
  if (!paper.has(color)) {
    const luminous = color === flame || color === glass;
    paper.set(
      color,
      new T.MeshStandardMaterial({
        color,
        map: grain,
        roughness: 0.92,
        emissive: luminous ? color : 0,
        emissiveIntensity: luminous ? 0.65 : 0,
        flatShading: true,
      }),
    );
  }
  return paper.get(color);
}
const ink = 0x283043,
  sandstone = 0xa87853,
  gilt = 0xe3a24c,
  flame = 0xffbe48,
  glass = 0x89dcbd,
  ivory = 0xffdda0,
  walnut = 0x673626,
  wine = 0x9d342a;
const unit = new T.BoxGeometry();
function piece(root, geo, c, x, y, z) {
  const o = new T.Mesh(geo, stock(c));
  o.position.set(x, y, z);
  root.add(o);
  return o;
}
function block(root, c, x, y, z, w, h, d) {
  const o = piece(root, unit, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function cut(root, c, x, y, z, points, depth = 0.05) {
  const outline = new T.Shape(points.map(([u, v]) => new T.Vector2(u, v)));
  return piece(
    root,
    new T.ExtrudeGeometry(outline, { depth, bevelEnabled: false }),
    c,
    x,
    y,
    z,
  );
}
function mount(parent, x, z, y = 0.085) {
  const group = new T.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}
function arch(root, x, y, z, r, trim, interior) {
  const arc = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  const points = Array.from({ length: 17 }, (_, i) =>
    arc((Math.PI * i) / 16, r),
  );
  cut(root, interior, x, y, z, [[-r, -y], [r, -y], ...points], 0.09);
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 13,
      b = a + Math.PI / 13 - 0.009;
    const d = r + (i === 6 ? 0.23 : 0.16);
    cut(
      root,
      i === 6 ? gilt : trim[i % trim.length],
      x,
      y,
      z + 0.09,
      [arc(a, r - 0.012), arc(a, d), arc(b, d), arc(b, r - 0.012)],
      0.16,
    );
  }
  for (const s of [-1, 1]) {
    const u = x + s * (r + 0.08);
    block(root, trim[0], u, y / 2, z + 0.15, 0.165, y, 0.2);
    for (const h of [0.12, y])
      block(root, trim[1], u, h, z + 0.16, 0.27, 0.15, 0.3);
    block(root, gilt, u, y - 0.095, z + 0.17, 0.25, 0.041, 0.29);
  }
}
function wick(root, x, y, z, radius) {
  (root.userData.wicks ??= []).push({ x, y, z, radius });
}
function torch(root, x, h, z) {
  wick(root, x, h + 0.15, z + 0.08, 0.69);
  block(root, walnut, x, h / 2, z, 0.072, h, 0.08);
  for (const y of [h - 0.1, h]) block(root, gilt, x, y, z, 0.16, 0.052, 0.16);
  cut(
    root,
    flame,
    x,
    h,
    z - 0.04,
    [
      [-0.105, 0.11],
      [-0.038, 0.19],
      [-0.062, 0.36],
      [0.07, 0.23],
      [0.114, 0.09],
      [0.062, 0],
      [-0.06, 0],
    ],
    0.08,
  );
  cut(
    root,
    ivory,
    x,
    h,
    z + 0.044,
    [
      [-0.04, 0],
      [0, 0.2],
      [0.048, 0],
    ],
    0.015,
  );
}
function flag(root, x, h, z, c) {
  block(root, gilt, x, h, z, 0.79, 0.044, 0.05);
  cut(root, c, x, h, z, [
    [-0.3, 0],
    [0.3, 0],
    [0.3, -0.92],
    [0, -1.19],
    [-0.3, -0.92],
  ]);
  for (const d of [-1, 1])
    block(root, gilt, x + d * 0.259, h - 0.45, z + 0.051, 0.016, 0.9, 0.012);
  block(root, gilt, x, h - 0.52, z + 0.065, 0.27, 0.27, 0.018).rotation.z =
    Math.PI / 4;
  block(root, c, x, h - 0.52, z + 0.08, 0.2, 0.2, 0.02).rotation.z =
    Math.PI / 4;
  cut(
    root,
    ivory,
    x,
    h - 0.52,
    z + 0.1,
    [
      [0, 0.25],
      [0.045, 0.045],
      [0.16, 0],
      [0.045, -0.045],
      [0, -0.25],
      [-0.045, -0.045],
      [-0.16, 0],
      [-0.045, 0.045],
    ],
    0.01,
  );
}
// The two halves of the arch meet over the binding. Individual ribs can fold
// toward the reader while the shallow wings pack against the outer margins.
function arrivalHall(parent, side) {
  const jade = 0x155e57,
    night = 0x18303a,
    brass = 0xbd8245,
    edge = 0xffda8e;
  const gate = mount(parent, side * 1.54, -2.68);
  const X = (u) => side * (u - 1.54);
  const polar = (r, a) => [X(r * Math.cos(a)), 1.69 + r * Math.sin(a)];
  const sector = (inner, outer, start, end, color, z, depth) => {
    const steps = Math.ceil(16 * (end - start));
    const curve = (r) =>
      Array.from({ length: steps + 1 }, (_, j) =>
        polar(r, start + ((end - start) * j) / steps),
      );
    cut(
      gate,
      color,
      0,
      0,
      z,
      [...curve(inner), ...curve(outer).reverse()],
      depth,
    );
  };
  // The gate is hollow. Opening each leaf reveals the cast from the reverse.
  const door = moving(mount(parent, side * 1.54, -2.68), "Gate");
  door.userData.side = side;
  // Recessed oak doors, with a separate gold edge on each cut arch.
  const radius = 1.52;
  for (let j = 0; j < 10; j++) {
    const u = (j + 0.5) * 0.15 + 0.014;
    const height = 1.69 + Math.sqrt(radius ** 2 - u ** 2);
    block(
      door,
      [0x615543, 0x5a5040, 0x675946][j % 3],
      X(u),
      height / 2,
      0,
      0.148,
      height,
      0.12,
    );
  }
  for (const h of [0.36, 1.38, 2.12]) {
    block(door, walnut, X(.73), h, -.097, 1.39, .12, .08);
    for (const u of [.13,.7,1.31])
      piece(door, new T.OctahedronGeometry(.046), brass, X(u), h, -.14);
    block(door, night, X(0.73), h, 0.094, 1.39, 0.12, 0.042);
    for (const u of [0.12, 0.68, 1.28])
      piece(door, new T.OctahedronGeometry(0.045), brass, X(u), h, 0.141);
  }
  piece(
    door,
    new T.TorusGeometry(0.106, 0.029, 6, 18),
    gilt,
    X(0.212),
    1.08,
    0.19,
  );
  piece(door, new T.OctahedronGeometry(0.081), brass, X(0.212), 1.18, 0.145);
  block(door, walnut, X(.73), .87, -.095, 1.53, .105, .072).rotation.z = side * .61;
  const stone = [0xa38d72, 0x877a65, 0xad977b, 0x938271];
  for (let j = 0; j < 11; j++) {
    sector(
      1.53,
      1.89,
      (j * Math.PI) / 22,
      ((j + 1) * Math.PI) / 22 - 0.006,
      stone[j % 4],
      -0.31,
      0.62,
    );
  }
  for (const r of [1.48, 1.9]) {
    sector(r, r + 0.062, 0, Math.PI / 2 - 0.008, brass, 0.30, 0.06);
    sector(r, r + .062, 0, Math.PI / 2 - .008, brass, -.36, .06);
    sector(r, r + 0.014, 0, Math.PI / 2 - 0.008, edge, 0.36, 0.012);
  }
  for (let j = 0; j < 7; j++)
    block(
      gate,
      stone[j % 4],
      X(1.71),
      0.12 + j * 0.24,
      0,
      0.41,
      0.234,
      0.62,
    );
  for (const y of [0.12, 1.64]) {
    block(gate, sandstone, X(1.71), y, 0, 0.59, 0.15, 0.72);
    block(gate, gilt, X(1.71), y + 0.075, 0, 0.63, 0.033, 0.78);
  }
  // The arch projects out of the wall. Folded copper sheets wrap the
  // vault and a second stone rib frames the near end of the passage.
  for (let j = 0; j < 11; j++) {
    const a = j * Math.PI / 22, b = a + Math.PI / 22;
    sector(1.55, 1.81, a, b - .002, j % 2 ? 0x35716a : 0x28645d, .31, .59);
    sector(1.48, 1.92, a, b - .005, stone[(j + 2) % 4], .89, .14);
    sector(1.81, 1.833, a, a + .014, brass, .31, .59);
  }
  for (const r of [1.465, 1.90]) {
    sector(r, r + .055, 0, Math.PI / 2, brass, 1.025, .055);
    sector(r, r + .015, 0, Math.PI / 2, edge, 1.078, .012);
  }
  for (let j = 0; j < 6; j++) {
    block(gate, stone[(j+1)%4], X(1.72), .14 + j * .28, .655, .34, .274, .69);
  }
  for (const y of [.12, 1.63]) {
    block(gate, sandstone, X(1.72), y, .71, .49, .18, .72);
    block(gate, gilt, X(1.72), y+.09, .71, .53, .032, .78);
  }
  // Two folded gussets support each pier. Their feet lie flat along the page.
  for (const x of [1.57, 1.83]) {
    const brace = cut(gate, sandstone, X(x) - .026, 0, .99,
      [[0,0],[-.63,0],[-.63,.13],[-.19,1.14],[0,1.31]], .052);
    brace.rotation.y = Math.PI / 2;
    block(gate, brass, X(x), .033, 1.33, .16, .066, .78);
  }
  // Paired pennants share a single eight-point rosette at the crown.
  for (const [w, h, z, c] of [
    [0.64, 1.17, 1.10, brass],
    [0.59, 1.105, 1.14, jade],
  ]) {
    cut(
      gate,
      c,
      0,
      3.55,
      z,
      [
        [X(0.016), 0],
        [X(w), 0],
        [X(w), -0.82],
        [X(0.016), -h],
      ],
      0.035,
    );
  }
  for (let j = 0; j < 8; j++) {
    const a = ((j + 0.5) * Math.PI) / 8 - Math.PI / 2;
    const ray = (r, b) => [X(r * Math.cos(b)), 3.12 + r * Math.sin(b)];
    cut(
      gate,
      edge,
      0,
      0,
      1.185,
      [
        ray(0.18, a - 0.19),
        ray(j % 2 === 0 ? 0.43 : 0.32, a),
        ray(0.18, a + 0.19),
      ],
      0.02,
    );
  }
  cut(
    gate,
    glass,
    0,
    3.12,
    1.20,
    [
      [X(0.01), 0.25],
      [X(0.17), 0],
      [X(0.01), -0.25],
    ],
    0.05,
  );
  for (let j = 0; j < 2; j++) {
    const u = 2.63 + j * 1.33,
      h = 2.68 - 0.5 * j;
    const wall = mount(parent, side * u, -2.52 + 0.23 * j);
    wall.rotation.y = -side * (0.13 + j * 0.18);
    // Cut the opening through the stock. Both faces keep a stepped cornice
    // and the same arched reveal when the table turns.
    const spring = h - 1.04;
    const opening = Array.from({length: 17}, (_, k) => {
      const a = k * Math.PI / 16;
      return [.49 * Math.cos(a), spring + .63 * Math.sin(a)];
    });
    cut(wall, stone[j], 0, 0, -.15, [
      [-.7, 0], [-.49, 0], ...opening.reverse(), [.49, 0], [.7, 0],
      [.7, h - .32], [-.7, h - .32],
    ], .34);
    block(wall, sandstone, 0, .18, 0, 1.39, .36, .49);
    block(wall, brass, 0, .38, 0, 1.41, .056, .52);
    for (const x of [-.595, .595])
      block(wall, brass, x, spring, .02, .28, .105, .46);
    for (let l = 0; l < 4; l++) {
      const top = h + .16 - .15 * l;
      const x = side * (l - 1.5) * .35;
      block(wall, stone[(l+j)%4], x, (top + h - .33)/2, .02, .347, top - h + .33, .36);
      block(wall, brass, x, top, .02, .349, .06, .45);
    }
    if (j === 0) flag(wall, 0, h - 0.28, 0.235, jade);
    else {
      // The practice targets hang on the wall, behind the outer pair of dragons.
      const target = mount(wall, -side * .13, .24, h - .68);
      for (const [radius, colour, depth] of [
        [.44, walnut, .00], [.40, 0xcba774, .03], [.32, 0x805f46, .05],
        [.28, 0xcba774, .07], [.18, 0x866248, .09], [.12, 0xcba774, .11],
        [.061, wine, .13]
      ]) piece(target, new T.CylinderGeometry(radius, radius, .027, 24), colour,
        0, 0, depth).rotation.x = Math.PI / 2;
    }
    if (j === 1) torch(wall, side * 0.42, 1.23, 0.39);
  }
  const wing = mount(parent, side * 4.62, -1.15);
  wing.rotation.y = -side * 1.34;
  block(wing, sandstone, 0, .13, 0, 2.36, .26, .39);
  for (let j = 0; j < 4; j++) {
    const x = side * (j - 1.5) * 0.58;
    const h = 1.12 + j * 0.13;
    block(wing, stone[j], x, h / 2, 0, 0.566, h, 0.28);
    block(wing, brass, x, h, 0, 0.58, 0.05, 0.34);
  }
  // Low footlights leave a clear sightline from the page edge to the cast.
  const brazier = mount(parent, side * 4.49, -.18, .06);
  for (const [r, b, h, y, c] of [
    [0.23, 0.3, 0.125, 0.062, brass],
    [0.135, 0.19, 0.48, 0.35, night],
    [0.3, 0.16, 0.19, 0.68, brass],
    [0.33, 0.34, 0.059, 0.8, gilt],
  ]) {
    piece(brazier, new T.CylinderGeometry(r, b, h, 8), c, 0, y, 0);
  }
  for (const d of [-1, 0, 1]) {
    const f = cut(
      brazier,
      d === 0 ? ivory : flame,
      d * 0.127,
      0.8,
      d === 0 ? 0.035 : -0.04,
      [
        [0, 0],
        [-0.107, 0.17],
        [0.04, 0.52],
        [0.05, 0.33],
        [0.142, 0.15],
        [0.09, 0],
      ],
      0.08,
    );
    f.rotation.z = -d * 0.27;
    if (d) f.scale.y = 0.71;
  }
  wick(brazier, 0, 1.03, 0.14, 0.94);
}

function hall(parent, side, n) {
  const library = n >= 6,
    r = mount(parent, side * 2.43, -2.65);
  const shade = library
    ? [0x604033, 0x543226, 0x57382d]
    : [0x595566, 0x514d5b, 0x625965, 0x555564];
  const trim = library
    ? [walnut, sandstone, 0x965336]
    : [0x998575, 0xb79c7b, 0x90776b];
  const x = -side * 0.66;
  const height = library ? 2.52 : 2.26;
  // Staggered masonry, raised ribs, recessed leaded glass.
  for (let j = 0; j < 7; j++)
    for (let k = 0; k < 7; k++) {
      const l = Math.max(-2.34, -2.34 + (k - (j % 2) * 0.5) * 0.78),
        u = Math.min(2.34, -2.34 + (k + 1 - (j % 2) * 0.5) * 0.78);
      if (u > l)
        block(
          r,
          shade[(j * 5 + k) % shade.length],
          (l + u) / 2,
          ((j + 0.5) * height) / 7,
          0,
          u - l - 0.012,
          height / 7 - 0.012,
          0.12,
        );
    }
  block(r, trim[0], 0, height, 0.01, 4.72, 0.1, 0.22);
  block(r, gilt, 0, height + 0.06, 0.01, 4.72, 0.032, 0.2);
  const radius = library ? 0.61 : 1.03;
  arch(r, x, 2.09, 0.072, radius, trim, library ? glass : ink);
  if (library) {
    for (let i = -2; i <= 2; i++)
      block(r, walnut, x + i * 0.24, 1.28, 0.2, 0.038, 2.55, 0.06);
    for (let j = 1; j <= 4; j++)
      block(r, walnut, x, j * 0.52, 0.2, 1.2, 0.042, 0.08);
  } else {
    for (let i = -3; i <= 3; i++)
      block(r, 0x433447, x + i * 0.236, 1.25, 0.176, 0.17, 2.48, 0.023);
    for (let i = 0; i < 3; i++)
      block(r, walnut, x, 0.36 + i * 0.62, 0.21, 1.98, 0.094, 0.044);
    flag(r, x, 2.82, 0.22, n === 3 ? 0x59377c : side > 0 ? wine : 0x147067);
  }
  for (const s of [-1, 1]) {
    const u = s * 2.19;
    block(r, trim[0], u, height * 0.52, 0.15, 0.23, height * 1.04, 0.31);
    for (const y of [0.13, height - 0.12, height + 0.1])
      block(r, trim[1], u, y, 0.15, 0.38, 0.14, 0.4);
    torch(r, u, 1.37, 0.39);
  }
  if (!library) flag(r, side * 1.35, 2.32, 0.12, side > 0 ? 0x236861 : wine);
  // Folded side wings close the room in perspective.
  const wing = mount(parent, side * 4.62, -1.36, 0.055);
  wing.rotation.y = -side * 1.26;
  block(wing, shade[0], 0, 0.63, 0, 2.17, 1.26, 0.12);
  for (let j = 0; j < 3; j++)
    block(wing, trim[0], 0, 0.15 + j * 0.55, 0.07, 2.2, 0.08, 0.14);
  for (const u of [-1, 1]) {
    block(wing, trim[1], u, 0.71, 0.09, 0.18, 1.42, 0.26);
    torch(wing, u, 1.46, 0.1);
  }
}
function cave(parent, side) {
  const r = mount(parent, side * 2.46, -2.65);
  const slate = [0x294555, 0x49616d, 0x3b505c];
  for (let k = 0; k < 7; k++) {
    const h = 1.76 + 1.12 * Math.sin(k * 3.5 + side) ** 2;
    const u = -1.98 + k * 0.66;
    cut(
      r,
      slate[k % 3],
      u,
      0,
      0,
      [
        [-0.44, 0],
        [-0.4, h * 0.74],
        [-0.09, h],
        [0.32, h * 0.87],
        [0.45, 0],
      ],
      0.18,
    );
    cut(
      r,
      slate[(k + 1) % 3],
      u,
      0,
      0.185,
      [
        [-0.44, 0],
        [-0.4, h * 0.74],
        [-0.09, h],
        [0.01, h * 0.6],
      ],
      0.013,
    );
  }
  arch(
    r,
    -side * 0.25,
    1.3,
    0.2,
    1.17,
    [0x837565, 0x99806c, 0x6c645c],
    0x192637,
  );
  for (const s of [-1, 1]) torch(r, -side * 0.25 + s * 1.39, 1.43, 0.56);
  for (let i = 0; i < 3; i++) {
    const stones = mount(
      parent,
      side * (i === 1 ? 3.94 : 4.46),
      i === 0 ? -1.48 : i === 1 ? 1.95 : 0.44,
      0.054,
    );
    for (let k = -1; k <= 1; k++) {
      const h = (i === 0 ? 1.25 : 0.61) * (k === 0 ? 1 : 0.56);
      const c = [0x22959e, 0x92dfcb];
      const o = cut(
        stones,
        c[0],
        k * 0.16,
        0,
        0.1 * Math.abs(k),
        [
          [-0.1, 0],
          [-0.1, h * 0.8],
          [0, h],
          [0.11, h * 0.76],
          [0.1, 0],
        ],
        0.09,
      );
      const facet = cut(
        stones,
        c[1],
        k * 0.16,
        0,
        0.1 * Math.abs(k) + 0.095,
        [
          [0, 0],
          [0, h],
          [0.11, h * 0.76],
        ],
        0.01,
      );
      o.rotation.z = facet.rotation.z = -k * 0.36;
    }
  }
}
function desk(parent, side) {
  const stack = mount(parent, side * 3.94, 1.41, 0.062);
  for (let i = 0; i < 4; i++) {
    const book = mount(stack, 0, 0, i * 0.119);
    book.rotation.y = i * 0.29 - 0.34;
    block(book, [wine, ink, 0x27716b, walnut][i], 0, 0.06, 0, 0.76, 0.118, 0.5);
    block(book, ivory, 0, 0.06, 0.025, 0.74, 0.075, 0.47);
  }
  torch(stack, 0.18, 0.86, 0);
}
// Keep the moving pieces on their own hinges when the surrounding scenery is batched.
function moving(part, kind) {
  part.userData.articulated = true;
  part.userData.puppet = kind;
  return part;
}
function hourglass(parent) {
  const stand = moving(mount(parent, 0.5, 1.66, 0.13), "Hourglass");
  const spindle = mount(stand, 0, 0, 0.81);
  spindle.name = "Spindle";
  const cylinder = (g, x, y, top, base, h, c) =>
    piece(g, new T.CylinderGeometry(top, base, h, 12), c, x, y, 0);
  cylinder(stand, 0, 0.045, 0.43, 0.49, 0.09, walnut);
  cylinder(stand, 0, 0.106, 0.38, 0.43, 0.04, gilt);
  for (const s of [-1, 1]) {
    block(stand, walnut, s * 0.36, 0.47, 0, 0.076, 0.79, 0.09);
    piece(stand, new T.OctahedronGeometry(0.1), gilt, s * 0.36, 0.81, 0);
    cylinder(spindle, 0, s * 0.54, 0.32, 0.32, 0.08, walnut);
    cylinder(spindle, 0, s * 0.49, 0.32, 0.32, 0.038, gilt);
    cylinder(spindle, s * 0.252, 0, 0.022, 0.022, 1, gilt);
    const glassBody = cylinder(
      spindle,
      0,
      s * 0.25,
      s > 0 ? 0.228 : 0.031,
      s > 0 ? 0.031 : 0.228,
      0.44,
      glass,
    );
    glassBody.material = new T.MeshPhongMaterial({
      color: 0x86e9ed,
      opacity: 0.37,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const sand = mount(spindle, 0, 0, s * 0.45);
    sand.name = s > 0 ? "TopSand" : "BottomSand";
    cylinder(
      sand,
      0,
      -s * 0.185,
      s > 0 ? 0.21 : 0.043,
      s > 0 ? 0.043 : 0.21,
      0.37,
      flame,
    );
    const hub = piece(
      spindle,
      new T.OctahedronGeometry(0.07),
      gilt,
      s * 0.255,
      0,
      0,
    );
    hub.scale.z = 1.4;
  }
  cylinder(spindle, 0, 0, 0.014, 0.014, 0.8, flame).name = "Stream";
}
function scroll(part) {
  moving(part, "map");
  const ink = part.children.find((o) => o.material?.name === "map").material;
  part.clear();
  const w = 1.68,
    h = 1.55;
  const sheet = new T.PlaneGeometry(w, h, 40, 1);
  sheet.translate(0, h / 2, 0.04);
  const uv = sheet.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const print = new T.Mesh(sheet, ink.clone());
  print.name = "Islands";
  print.material.side = T.DoubleSide;
  print.castShadow = true;
  print.frustumCulled = false;
  part.add(print);
  for (const s of [-1, 1]) {
    const rod = mount(part, (s * w) / 2, 0.05, 0);
    rod.name = s === 1 ? "Roll" : "Spine";
    piece(rod, new T.CylinderGeometry(0.058, 0.058, h, 12), ivory, 0, h / 2, 0);
    for (const y of [0, h]) {
      piece(
        rod,
        new T.CylinderGeometry(0.077, 0.077, 0.065, 12),
        gilt,
        0,
        y,
        0,
      );
      piece(
        rod,
        new T.OctahedronGeometry(0.083),
        walnut,
        0,
        y + (y ? 0.067 : -0.067),
        0,
      );
    }
    if (s > 0) {
      block(rod, wine, 0.168, 0.75, 0, 0.36, 0.255, 0.027);
      piece(rod, new T.OctahedronGeometry(0.059), gilt, 0.234, 0.75, 0.027);
    }
  }
}
function rhymeBook(part) {
  moving(part, "Book");
  const covers = [-1, 1].map((s) => {
    const leaf = new T.Group();
    leaf.name = s < 0 ? "Verso" : "Recto";
    for (const o of [...part.children]) if (s * o.position.x > 0) leaf.add(o);
    block(leaf, wine, s * 0.21, -0.032, 0, 0.435, 0.034, 0.545);
    block(leaf, gilt, s * 0.32, -0.054, 0, 0.019, 0.012, 0.536);
    piece(
      leaf,
      new T.OctahedronGeometry(0.072),
      gilt,
      s * 0.19,
      -0.054,
      0,
    ).scale.y = 0.26;
    return leaf;
  });
  part.add(...covers);
  block(part, wine, 0, 0, 0.228, 0.05, 0.07, 0.4);
}

export function dressLeaf(parent, n, side) {
  const remove =
    /^(Castle_silhouette|Vault|Cavern_mouth|Mineral_spire|Hinged_brazier|Worm_arrival_magic|Enchantment)/;
  for (const part of [...parent.children]) {
    const k = part.userData.puppet,
      name = part.name;
    if (
      remove.test(name) ||
      (/^Training_target/.test(name) && n !== 5) ||
      (/^Document_coffer/.test(name) && n !== 5) ||
      (n === 0 && part.userData.paper_role === "seal")
    ) {
      part.removeFromParent();
      continue;
    }
    function place(x, z, scale = 1) {
      part.position.x = x;
      part.position.z = z;
      part.scale.multiplyScalar(scale);
    }
    if (n === 0 && spots[k]) place(...spots[k]);
    if (n === 1 && k === "Vulcan") place(-2.5, -1.34);
    if (n === 1 && k === "Argent") place(2.14, -1.48);
    if ((n === 3 || n === 4) && side < 0 && k === "NorthAdept")
      place(-3.24, -1.18, 0.82);
    if (n === 2 && k === "Drake") place(-2.82, 1.73);
    if (n === 2 && k === "Jean") place(1.87, 1.84);
    if (n === 2 && k === "Darma") place(3.09, 1.81);
    if (n === 2 && k === "FurAdept") place(3.79, -1.81, 0.92);
    if (n === 2 && k === "NorthAdept") place(-3.78, -1.84, 0.92);
    if (n === 3 || n === 4) {
      if (k === "Hulda") place(0.24, -1.74);
      if (k === "FurAdept" && part.position.z < 0) place(4.08, -1.58, 0.74);
      if (k === "FurAdept" && part.position.z > 0) place(3.72, 1.8, 0.93);
      if (k === "NorthAdept" && side > 0) place(0.4, 1.78, 0.92);
    }
    if (n === 3 && k === "Griffith") place(-1.58, 1.42);
    if (n === 4 && k === "Griffith") place(-1.14, 1.22);
    if (n === 4 && k === "Jean") place(-2.37, 1.78);
    if (n === 4 && k === "Rori") place(-3.55, 1.46);
    if (n === 5 && k === "map") {
      place(2.15, 1.2, 2.65);
      part.position.y = 0.542;
      scroll(part);
    }
    if (n === 5 && k === "Darma") place(0.74, 1.12);
    if (n === 5 && k === "Griffith") place(-0.96, 0.82);
    if (/^Folding_bookcase/.test(name)) place(side * 3.16, -1.7, 0.94);
    if (n === 6 && k === "Book") {
      rhymeBook(part);
      place(2.53, 0.66, 1.18);
      part.position.y = 0.83;
    }
    if (n === 6 && k === "Darma") place(0.81, 0.63);
    if (n === 6 && k === "Jean") place(-0.85, 1.32);
    if (n === 6 && k === "Rori") place(-2.96, 0.63);
    if (n === 6 && k === "Drake") place(-1.94, 1.1);
    if (n === 7 && k === "Rori") place(-3.01, 1.02);
    if (n === 7 && k === "Drake") place(-1.79, 1.51);
    if (n === 7 && k === "Griffith") place(-0.68, 0.39);
    if (n === 4 && side > 0 && (k || part.userData.paper_role === "seal")) {
      place(
        2.48 + (part.position.x - 2.03) * 0.68,
        -0.7 + (part.position.z - 0.1) * 0.68,
        0.68,
      );
    }
    if (part.userData.cutout) {
      if (isDragon(k)) {
        const scale = {worm: 1.44, "worm-coil": 2.05, Vulcan: 2.48, Argent: 2.34, Hema: 2.01}[k];
        part.scale.setScalar(scale);
        if (k === "worm" || k === "Vulcan") part.scale.x *= -1;
        part.rotation.y = side * (k === "Hema" || k === "worm" ? -.33 : .12);
        part.position.y = .025 + .155 * (1 - Math.exp(-Math.abs(part.position.x) / .33)) * Math.exp(-Math.abs(part.position.x) / 2.4);
      } else {
        part.rotation.y = Math.max(-.17, Math.min(.17, part.rotation.y));
        if (["Drake", "Jean", "Rori", "Darma"].includes(k)) part.scale.multiplyScalar(1.23);
        else if (k !== "Maldred") part.scale.multiplyScalar(.92);
      }
    }
    if (n === 7 && k === "Jean") place(1.03, 1.14);
    if (n === 7 && k === "Darma") place(3.38, 0.65);
    if (n === 7 && k === "map") {
      place(2.16, 1.79, 1.22);
      part.rotation.set(0, 0.03, 0);
    }
    if (n === 7 && name.startsWith("Classroom_reading_table")) {
      part.rotation.set(0, 0.03, 0);
      part.scale.set(0.58, 1, 0.54);
    }
  }
  if (n === 0) arrivalHall(parent, side);
  else if (n === 1) cave(parent, side);
  else hall(parent, side, n);
  if (n === 4 && side > 0) hourglass(parent);
  if (n === 5 && side > 0) {
    const rail = mount(parent, 2.16, 1.23, 0.095);
    rail.rotation.y = -0.17;
    block(rail, walnut, 0, 0.298, 0, 2.06, 0.093, 0.44);
    block(rail, gilt, 0, 0.322, 0.221, 2.06, 0.021, 0.018);
    for (const s of [-1, 1]) {
      block(rail, walnut, s * 0.82, 0.14, 0, 0.11, 0.28, 0.33);
      block(rail, gilt, s * 0.82, 0.038, 0, 0.15, 0.072, 0.38);
    }
  }
  if (n >= 6) desk(parent, side);
  if (n >= 2 && n <= 5) {
    const lamp = mount(parent, side * 1.7, -1.93);
    wick(lamp, 0, 2.58, 0.24, 1.95);
    // A copper ring hung from the high rib of the vault.
    block(lamp, walnut, 0, 2.99, 0, 0.028, 0.66, 0.028);
    for (const dir of [-1, 1])
      block(lamp, gilt, 0.223 * dir, 2.56, 0, 0.022, 0.62, 0.022).rotation.z =
        dir * 0.81;
    piece(
      lamp,
      new T.TorusGeometry(0.49, 0.038, 5, 18),
      gilt,
      0,
      2.35,
      0,
    ).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      const x = 0.49 * Math.cos(a),
        z = 0.49 * Math.sin(a);
      block(lamp, ivory, x, 2.43, z, 0.055, 0.19, 0.055);
      piece(lamp, new T.OctahedronGeometry(0.054), flame, x, 2.58, z).scale.y =
        1.6;
    }
  }
  if (n === 0 && side === -1) {
    const seal = mount(parent, -1.68, 1.34, 0.151);
    seal.scale.setScalar(0.82);
    seal.userData.paper_role = "arrival";
    seal.userData.puppet = "ArrivalSeal";
    seal.userData.articulated = true;
    const disc = piece(seal, new T.CylinderGeometry(1.16, 1.18, .036, 48), 0x668267, 0, 0, 0);
    disc.receiveShadow = true;
    const wheel = new T.Group();
    wheel.name = "Engraved wheel";
    wheel.position.y = .024;
    seal.add(wheel);
    for (let j = 0; j < 16; j++) {
      const spoke = new T.Group();
      spoke.rotation.y = j * Math.PI / 8;
      wheel.add(spoke);
      const length = j % 2 ? .42 : .81;
      const ray = cut(spoke, j % 2 ? 0x90bc86 : 0xedcc85, 0, .004, 0,
        [[0,.16],[-.063,.26],[0,length],[.063,.26]], .009);
      ray.rotation.x = -Math.PI / 2;
    }
    for (const radius of [.19, .89, 1.11]) {
      piece(
        seal,
        new T.RingGeometry(radius, radius + 0.025, 48),
        glass,
        0,
        0.045,
        0,
      ).rotation.x = -Math.PI / 2;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      block(
        seal,
        glass,
        1.02 * Math.cos(a),
        0.04,
        1.02 * Math.sin(a),
        0.085,
        0.017,
        0.085,
      ).rotation.y = 0.785 - a;
    }
  }
}
