import * as T from "three";

// Each top-level SVG group carries its own trim box, pin and optional parent.
// The same coordinates are used for the printed contour and its resting pose.
export function dragonLayers(sheet) {
  const layers = [];
  for (const match of sheet.matchAll(/^<g id="([^"]+)" data-box="([^"]+)" data-pin="([^"]+)"(?: data-parent="([^"]+)")?>([\s\S]*?)^<\/g>/gm)) {
    const [, id, bounds, pin, parent, ink] = match;
    layers.push({ id, bounds: bounds.split(" ").map(Number), pin: pin.split(" ").map(Number), parent, ink });
  }
  return layers;
}

const registration = {
  worm: [165, 122, 118], "worm-coil": [82, 154, 151],
  Vulcan: [127, 195, 169], Argent: [154, 195, 183], Hema: [147, 195, 190],
};
const stud = new T.CylinderGeometry(2.2, 2.2, 1, 10);
const brass = new T.MeshLambertMaterial({color: 0xc28a43});
const names = {eyes: "gaze", trunk: "body", head: "nod", "near-wing": "wingL", "far-wing": "wingR"};

export function makePaperDragon(entry, kind, material, pick) {
  const root = new T.Group();
  root.name = kind + " paper";
  root.userData.paper_dragon = true;
  const [centre, sole, height] = registration[kind];
  root.scale.setScalar(1 / height);
  const joints = {};
  // Leg pins use an upward-positive ruler measured from the sole.
  const legs = new T.Group();
  legs.position.y = 120;
  legs.name = "legs";
  for (const layer of entry.layers) {
    const {id, bounds, pin, parent} = layer;
    const [x, y, z] = pin;
    const [left, top, width, depth] = bounds;
    const joint = new T.Group();
    joint.name = names[id] || id;
    const isFoot = /fore|hind/.test(id);
    const mount = parent ? joints[parent] : isFoot ? legs : root;
    const [px, py, pz] = parent ? mount.userData.pin : [centre, sole - mount.position.y, 0];
    joint.position.set(x - px, py - y, z - pz);
    joint.userData.pin = pin;
    joint.userData.homeY = joint.position.y;
    mount.add(joint);
    joints[id] = joint;
    const card = new T.Mesh(entry.geo[id], material);
    card.name = id + " print";
    card.castShadow = true;
    card.receiveShadow = true;
    if (pick) card.raycast = pick;
    card.position.set(left + width / 2 - x, y - top - depth / 2, 0);
    joint.add(card);
  }
  if (legs.children.length) root.add(legs);
  // Brass paper fasteners bridge the gap from the body to the rotating cards.
  const [tx, ty] = joints.trunk.userData.pin;
  for (const id of ["tail", "fore", "hind", "far-fore", "far-hind"]) {
    if (!joints[id]) continue;
    const [x, y, z] = joints[id].userData.pin;
    const pin = new T.Mesh(stud, brass);
    pin.name = id + " rivet";
    pin.rotation.x = Math.PI / 2;
    pin.scale.y = Math.abs(z) + .65;
    pin.position.set(x - tx, ty - y, z / 2);
    pin.raycast = () => {};
    joints.trunk.add(pin);
  }
  // The serpentine body's travelling wave carries its tail hinge with it.
  if (kind === "worm") joints.trunk.attach(joints.tail);
  root.pins = joints;
  return root;
}

export function animateDragonPaper(actor, page, time, t, idle, bend, still) {
  const {kind, phase, paper} = actor;
  const pins = paper.root.pins;
  const worm = kind.startsWith("worm");
  const clock = still ? 0 : time + phase;
  const ripple = still ? 0 : Math.sin(clock * 1.65);
  const beat = still ? 0 : Math.sin(clock * (worm ? 2.8 : 2.12));
  pins.neck.rotation.z = idle * .05 + bend * .14;
  pins.head.rotation.z = ripple * .095 + bend * .23;
  const blink = still ? 0 : Math.pow(Math.max(0, Math.cos(clock * 1.46)), 155);
  pins.eyes.scale.y = 1 - .94 * blink;
  pins.eyes.position.x = paper.restEyeX;
  if (pins.tail) {
    pins.tail.rotation.z = -.044 * ripple + bend * .075;
    pins.tail.rotation.y = .17 * idle;
  }
  for (const [side, wing] of [[1, pins["near-wing"]], [-1, pins["far-wing"]]]) {
    const width = worm ? .13 : kind === "Argent" ? .42 : .33;
    wing.rotation.x = still ? 0 : side * (.35 + width * beat + .32 * bend);
    wing.rotation.z = (kind === "Vulcan" ? side : 1) * (.085 * beat + .12 * bend);
    wing.position.y = wing.userData.homeY + beat * (worm ? .42 : 1.9);
  }
  if (worm) {
    const slide = page === 1 && !still ? Math.sin(Math.PI * t) : 0;
    pins.trunk.rotation.y = .08 * ripple + slide * .22 * Math.sin(t * 14);
    pins.neck.rotation.y = -.08 * ripple + slide * .15 * Math.cos(t * 14);
    return;
  }
  const order = ["Vulcan", "Argent", "Hema"].indexOf(kind);
  const walk = page === 1 && !still ? T.MathUtils.smoothstep(t, .175 + order * .105, .765 + order * .105) : 0;
  for (const [i, id] of ["fore", "far-fore", "far-hind", "hind"].entries()) {
    const foot = pins[id];
    const angle = walk * 4 * Math.PI + (i % 2) * Math.PI;
    foot.rotation.z = Math.sin(angle) * .46 * Math.sin(walk * Math.PI);
    foot.position.y = foot.userData.homeY + 9 * Math.max(0, Math.cos(angle)) * Math.sin(walk * Math.PI);
  }
}
