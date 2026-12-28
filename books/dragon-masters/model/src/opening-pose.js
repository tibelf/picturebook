// The light arrives first. All eight travellers materialise together, then the
// named pair turns toward each other while the reader hears their names.
import { MathUtils } from "three";
const smooth = MathUtils.smoothstep;
export const spots = {
  Drake: [-.63, 2.1], worm: [-3, 1.72],
  Rori: [-3.84, -.04], Vulcan: [-2.58, -1.08],
  Jean: [3.84, -.14], Argent: [2.38, -1.12],
  Darma: [.95, 1.5], Hema: [2.96, 2.02],
};
export const rollCall = [
  {child: "Drake", dragon: "worm", from: 9.12, to: 11.4, ink: 0x7ee5ae},
  {child: "Rori", dragon: "Vulcan", from: 11.4, to: 13.82, ink: 0xffab68},
  {child: "Jean", dragon: "Argent", from: 13.82, to: 16.24, ink: 0xdbeafc},
  {child: "Darma", dragon: "Hema", from: 16.24, to: 19.04, ink: 0xffdf8c},
];

export function openingPose(actor, seconds, still, tapped, elapsed) {
  const {kind, part} = actor;
  if (kind === "ArrivalSeal") {
    actor.wheel.rotation.y = still ? 0 : seconds === null ? 0 : smooth(seconds, 0, 7.4) * Math.PI;
    return;
  }
  const pair = rollCall.find(({child, dragon}) => kind === child || kind === dragon);
  if (!pair) return;
  const {child, dragon, from, to} = pair;
  if (seconds !== null) {
    const rise = still ? Number(seconds >= 5.5) : smooth(seconds, 5.1, 6.7);
    part.visible = rise > .001;
    part.rotation.x -= (1 - rise) * 1.35;
    part.scale.copy(actor.size).multiplyScalar(.28 + .72 * rise);
  }
  if (still) return;
  const called = seconds === null ? 0 : Math.sin(Math.PI * smooth(seconds, from, to));
  const touched = tapped === child || tapped === dragon;
  const greeting = touched ? Math.sin(Math.PI * smooth(elapsed, 0, 1.4)) : 0;
  const gesture = Math.max(called, greeting);
  const toward = Math.sign(spots[dragon][0] - spots[child][0]);
  if (!actor.paper.root.userData.paper_dragon) {
    actor.paper.head.rotation.z -= toward * .19 * gesture;
    const arm = actor.limbs.find(l => l.name === (toward < 0 ? "armL" : "armR"));
    if (arm) {
      arm.upper.rotation.z += toward * .82 * gesture;
      arm.lower.rotation.z -= toward * .47 * gesture;
    }
    if (kind === "Drake" && seconds !== null) {
      const blink = Math.sin(Math.PI * smooth(seconds, 19.4, 19.76));
      actor.paper.eyes.scale.y *= 1 - .97 * blink;
    }
  } else {
    part.rotation.y -= toward * .27 * gesture;
    const pins = actor.paper.root.pins;
    pins.head.rotation.z += .22 * gesture;
    pins.neck.rotation.z += .09 * gesture;
    if (dragon !== "worm") {
      const lift = dragon === "Argent" ? .52 : .34;
      pins["near-wing"].rotation.x += lift * gesture;
      pins["far-wing"].rotation.x -= lift * gesture;
      pins.tail.rotation.z += .11 * gesture;
    }
  }
}
