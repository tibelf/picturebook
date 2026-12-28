import { MathUtils } from "three";
const ease = MathUtils.smoothstep;

// All hinges are local to a single leaf.
export function motionFor(kind, part) {
  if (kind === "Gate")
    return (t) => {
      part.rotation.y = part.userData.side * 1.23 * ease(t, 0.12, 0.84);
    };
  if (kind === "Hourglass") {
    const pivot = part.getObjectByName("Spindle"),
      sand = part.getObjectByName("TopSand"),
      base = part.getObjectByName("BottomSand"),
      stream = part.getObjectByName("Stream");
    return (t) => {
      pivot.rotation.z = Math.PI * ease(t, 0, 0.42);
      const fill = ease(t, 0.42, 1);
      sand.scale.y = 0.02 + fill;
      base.scale.y = 1.02 - fill;
      stream.visible = t > 0.43 && t < 0.99;
    };
  }
  if (kind === "Crystal") {
    const orb = part.children.find((c) => c.userData.paper_role === "crystal");
    if (orb)
      return (t, clock) => {
        orb.rotation.y =
          Math.PI * 2 * ease(t, 0, 1) + 0.055 * Math.sin(clock * 0.4);
      };
  }
  if (kind === "Book") {
    const left = part.getObjectByName("Verso"),
      right = part.getObjectByName("Recto");
    return (t) => {
      const a = 1 - ease(t, 0.02, 0.72);
      left.rotation.z = -0.28 * a;
      right.rotation.z = 2.32 * a;
    };
  }
  if (kind === "map" && part.getObjectByName("Roll")) {
    const rod = part.getObjectByName("Roll"),
      sheet = part.getObjectByName("Islands");
    const { position, uv } = sheet.geometry.attributes;
    const rest = position.array.slice(),
      w = 1.68;
    let last = -1;
    return (t) => {
      const open = 0.18 + 0.82 * ease(t, 0.015, 0.88);
      if (last === open) return;
      last = open;
      rod.position.x = (open - 0.5) * w;
      for (let j = 0; j < position.count; j++) {
        const f = rest[j * 3] / w + 0.5;
        position.setX(j, w * (f * open - 0.5));
        position.setZ(j, 0.04 + 0.07 * (1 - open) * Math.sin(f * Math.PI * 2));
        uv.setX(j, f * open);
      }
      uv.needsUpdate = position.needsUpdate = true;
      sheet.geometry.computeBoundingBox();
      sheet.geometry.computeBoundingSphere();
      sheet.geometry.computeVertexNormals();
    };
  }
  return null;
}

export function dragType(page, kind) {
  if (page === 0 && kind === "Gate") return "doors";
  if (page === 1 && kind === "worm-coil") return "lead";
  if (page === 3 && ["Crystal", "Maldred"].includes(kind)) return "spin";
  if (page === 4 && kind === "Hourglass") return "spin";
  if (page === 5 && kind === "map") return "unroll";
  if (page === 6 && kind === "Book") return "open";
  return null;
}
export function distanceAlong(hit, delta) {
  const { dx, dy, x, y } = delta;
  const { axis, drag } = hit;
  if (drag === "spin") {
    const angle = Math.atan2(y - hit.cy, x - hit.cx);
    const step = angle - hit.angle;
    hit.arc += Math.atan2(Math.sin(step), Math.cos(step));
    hit.angle = angle;
    return Math.max(Math.abs(hit.arc) / Math.PI, Math.abs(dx) / hit.span);
  }
  if (drag === "open") return Math.max(-dy, Math.abs(dx)) / hit.span;
  const l = Math.hypot(axis.x, axis.y);
  if (l < 12) return Math.hypot(dx, dy) / hit.span;
  return (axis.x * dx + axis.y * dy) / (l * l);
}
