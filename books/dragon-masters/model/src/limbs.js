// Read the bone positions and lengths from each figure’s rest pose.
import { MathUtils } from "three";

const walkers = ["Vulcan", "Argent", "Hema"];
const smooth = MathUtils.smoothstep;
const TAU = Math.PI * 2;

export function readLimbs(part) {
  const joints = {},
    tips = {};
  part.traverse((o) => {
    if (o.userData.paper_joint) joints[o.userData.paper_joint] = o;
    if (o.userData.paper_tip) tips[o.userData.paper_tip] = o;
  });
  return Object.keys(tips).map((name) => ({
    name,
    upper: joints[name + "Upper"],
    lower: joints[name + "Lower"],
    tip: tips[name],
  }));
}

export function restLimbs(actor) {
  for (const { upper, lower } of actor.limbs) {
    upper.quaternion.identity();
    lower.quaternion.identity();
  }
}

export function articulate(actor, page, time, t, still) {
  const k = actor.kind;
  const idle = still ? 0 : Math.sin(time * 1.7 + actor.phase);
  const order = walkers.indexOf(k);
  let stride = 0,
    lift = 0;
  if (page === 1 && order >= 0) {
    const walk = smooth(t, 0.175 + order * 0.105, 0.765 + order * 0.105);
    stride = walk * TAU * 2;
    lift = Math.sin(Math.PI * walk) ** 0.65;
  }
  for (const { name, upper, lower } of actor.limbs) {
    const arm = name.startsWith("arm"),
      side = name.endsWith("L") ? -1 : 1;
    const phase = (side > 0 ? Math.PI : 0) + (arm ? Math.PI : 0);
    const swing = Math.sin(stride + phase) * lift;
    const knee = Math.max(0, Math.cos(stride + phase)) * lift;
    upper.rotation.set(
      -0.12 * swing,
      0,
      (arm ? 0.13 : 0.039) * idle * side + 0.46 * swing,
    );
    lower.rotation.set(
      -0.16 * knee,
      0,
      (arm ? 0.18 : -0.07) * idle * side - 0.52 * knee,
    );
  }
}

// Solve in the shoulder plane. The elbow stays below a hand crossing the chest.
export function reach(actor, hand, world, amount) {
  const limb = actor?.limbs.find((l) => l.name === hand);
  if (!limb || !amount) return;
  const { upper, lower, tip } = limb;
  const delta = upper.parent.worldToLocal(world.clone()).sub(upper.position);
  const forearm = tip.position.length(),
    humerus = lower.position.length();
  const side = Math.sign(delta.x) || (hand === "armR" ? 1 : -1);
  const distance = MathUtils.clamp(
    Math.hypot(delta.x, delta.y),
    Math.abs(humerus - forearm) + 0.01,
    humerus + forearm - 0.01,
  );
  const base = Math.atan2(delta.x, -delta.y);
  const angle = Math.acos(
    MathUtils.clamp(
      (distance * distance + humerus * humerus - forearm * forearm) /
        (2 * distance * humerus),
      -1,
      1,
    ),
  );
  const fold = Math.acos(
    MathUtils.clamp(
      (distance * distance - humerus * humerus - forearm * forearm) /
        (2 * humerus * forearm),
      -1,
      1,
    ),
  );
  const turn = base - side * angle - upper.rotation.z;
  upper.rotation.z += amount * Math.atan2(Math.sin(turn), Math.cos(turn));
  lower.rotation.z = MathUtils.lerp(lower.rotation.z, side * fold, amount);
}

export function castingHand(actor) {
  return actor.kind !== "FurAdept" ? "armR" : "armL";
}
