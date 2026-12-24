// Pin positions and segment lengths come from the individual Blender paper cuts.
import { MathUtils, Quaternion, Vector3 } from "three";

const children = new Set(["Drake", "Jean", "Darma", "Rori"]);
const walkers = ["Vulcan", "Argent", "Hema"];
const smooth = MathUtils.smoothstep;
const TAU = Math.PI * 2;

export function readLimbs(part) {
  const joints = {}, tips = {};
  part.traverse((o) => {
    if (o.userData.paper_joint) joints[o.userData.paper_joint] = o;
    if (o.userData.paper_tip) tips[o.userData.paper_tip] = o;
  });
  return Object.keys(tips).map((name) => ({
    name, upper: joints[name + "Upper"], lower: joints[name + "Lower"], tip: tips[name],
  }));
}

export function restLimbs(actor) {
  for (const {upper, lower} of actor.limbs) {
    upper.quaternion.identity();
    lower.quaternion.identity();
  }
}

export function articulate(actor, page, time, t, still) {
  const k = actor.kind;
  const idle = still ? 0 : Math.sin(time * 1.7 + actor.phase);
  const order = walkers.indexOf(k);
  let stride = 0, lift = 0;
  if (page === 1 && order >= 0) {
    const walk = smooth(t, .175 + order * .105, .765 + order * .105);
    stride = walk * TAU * 2;
    lift = Math.sin(Math.PI * walk) ** .65;
  } else if (page === 6 && children.has(k)) {
    const walk = smooth(t, 0, .58);
    stride = walk * TAU * 1.5;
    lift = Math.sin(Math.PI * walk) ** .65;
    actor.part.position.x += .36 * walk;
    actor.part.position.y += .028 * lift * Math.abs(Math.sin(stride));
  }
  for (const {name, upper, lower} of actor.limbs) {
    const arm = name.startsWith("arm"), side = name.endsWith("L") ? -1 : 1;
    const phase = (side > 0 ? Math.PI : 0) + (arm ? Math.PI : 0);
    const swing = Math.sin(stride + phase) * lift;
    const knee = Math.max(0, Math.cos(stride + phase)) * lift;
    upper.rotation.set(-.12 * swing, 0, (arm ? .13 : .039) * idle * side + .46 * swing);
    lower.rotation.set(-.16 * knee, 0, (arm ? .18 : -.07) * idle * side - .52 * knee);
    if (page === 4 && k === "Jean" && name === "armR") {
      const ask = Math.sin(Math.PI * smooth(t, 0, .55));
      upper.rotation.z += .67 * ask;
      lower.rotation.z += 1.05 * ask;
    }
    if (page === 4 && k === "Rori" && name === "armL") {
      const reply = Math.sin(Math.PI * smooth(t, .52, 1));
      upper.rotation.z -= .35 * reply;
      lower.rotation.x -= .82 * reply;
    }
  }
}

// Solve in the shoulder's coordinate system so the hand follows a moving prop,
// including its depth. The illustrated elbow supplies the preferred bend plane.
export function reach(actor, hand, world, amount) {
  const limb = actor?.limbs.find((l) => l.name === hand);
  if (!limb || !amount) return;
  const {upper, lower, tip} = limb;
  const delta = upper.parent.worldToLocal(world.clone()).sub(upper.position);
  const forearm = tip.position.length(), humerus = lower.position.length();
  const distance = MathUtils.clamp(delta.length(), Math.abs(humerus - forearm) + .001, humerus + forearm - .001);
  const direction = delta.normalize();
  const pole = lower.position.clone().add(new Vector3(0, 0, .06));
  pole.addScaledVector(direction, -pole.dot(direction)).normalize();
  const along = (humerus ** 2 - forearm ** 2 + distance ** 2) / (2 * distance);
  const elbow = direction.clone().multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, humerus ** 2 - along ** 2)));
  const upperGoal = new Quaternion().setFromUnitVectors(lower.position.clone().normalize(), elbow.clone().normalize());
  const wrist = direction.multiplyScalar(distance).sub(elbow).applyQuaternion(upperGoal.clone().invert()).normalize();
  const lowerGoal = new Quaternion().setFromUnitVectors(tip.position.clone().normalize(), wrist);
  upper.quaternion.slerp(upperGoal, amount);
  lower.quaternion.slerp(lowerGoal, amount);
}

export function castingHand(actor) {
  return actor.kind === "NorthAdept" ? "armR" : "armL";
}
