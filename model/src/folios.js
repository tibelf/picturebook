// A spread has two printed leaves. Each leaf carries its own ink, cutouts and feet.
// The verso of the moving leaf is the facing page of the next spread.
import * as THREE from "three";

import { makePerformer } from "./puppets.js";
const gutterHeight = 0.075;
const smooth = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);

function makeLeaf(mount, batch) {
  const pivot = new THREE.Group();
  pivot.position.copy(mount.position);
  const objects = [],
    surfaces = [],
    crystals = [];
  for (const part of [...mount.children]) {
    if (part.userData.paper_role === "printed_leaf") {
      pivot.add(part);
      part.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.geometry = mesh.geometry.clone();
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        const pos = mesh.geometry.attributes.position;
        surfaces.push({ mesh, rest: pos.array.slice(), pos });
      });
      continue;
    }
    const foot = new THREE.Group(),
      hinge = new THREE.Group();
    foot.position.copy(part.position);
    part.position.set(0, 0, 0);
    hinge.add(part);
    foot.add(hinge);
    pivot.add(foot);
    const seal = part.userData.paper_role === "seal";
    const crystal = part.children.find(
      (n) => n.userData.paper_role === "crystal",
    );
    const boards = part.children.filter((c) =>
      /^(Folded_lid|Lid_clasp)/.test(c.name),
    );
    let lid;
    if (boards.length) {
      lid = new THREE.Group();
      lid.name = "CofferLid";
      lid.position.set(0, 0.36, -0.27);
      part.add(lid);
      boards.forEach((board) => lid.attach(board));
      lid.removeFromParent();
    }
    if (crystal) crystal.removeFromParent();
    if (!part.isMesh && !part.children.some((o) => o.userData.paper_joint)) batch(part);
    if (lid) {
      part.add(lid);
      batch(lid);
    }
    if (crystal) {
      part.add(crystal);
      batch(crystal);
      crystals.push(crystal);
    }
    objects.push({
      foot,
      hinge,
      part,
      seal,
      rest: foot.position.y,
      x: foot.position.x,
      lean: foot.position.z < 0 ? 1 : -1,
    });
  }
  function pose(angle, camber, opening, margin = 0, curl = 0) {
    pivot.rotation.z = angle;
    // Offset along the local face normal, keeping recto and verso correctly ordered.
    pivot.position.set(
      -Math.sin(angle) * margin,
      gutterHeight + Math.cos(angle) * margin,
      0,
    );
    for (const { mesh, pos, rest } of surfaces) {
      for (let j = 0; j < rest.length; j += 3) {
        const x = rest[j],
          h = (rest[j + 1] - gutterHeight) * camber;
        const bend = curl * (0.28 - (0.91 * Math.abs(x)) / 5.22),
          c = Math.cos(bend),
          s = Math.sin(bend);
        pos.array[j] = x * c - h * s;
        pos.array[j + 1] = gutterHeight + x * s + h * c;
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
    for (const o of objects) {
      const bend = curl * (0.28 - (0.91 * Math.abs(o.x)) / 5.22),
        h = o.rest * camber;
      o.foot.position.x = o.x * Math.cos(bend) - h * Math.sin(bend);
      o.foot.position.y = o.x * Math.sin(bend) + h * Math.cos(bend);
      o.foot.rotation.z =
        bend - Math.atan((curl * 0.91 * Math.abs(o.x)) / 5.22);
      o.hinge.visible = opening > 0.002 || o.seal;
      if (o.seal) {
        o.hinge.scale.y = 0.025 + 0.975 * opening;
      } else {
        o.hinge.rotation.x = o.lean * (1 - opening) * 1.47;
        o.hinge.scale.set(1, 0.88 + 0.12 * opening, 0.045 + 0.955 * opening);
      }
    }
  }
  return {
    pivot,
    pose,
    crystals,
    performers: objects.map((o) => makePerformer(o.part)).filter(Boolean),
  };
}

export function bindSpreads(model, scene, batch) {
  const book = model.getObjectByName("Book");
  scene.add(book);
  batch(book);
  const spreads = [...model.children]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((spread) => {
      const leaves = ["left_leaf", "right_leaf"].map((role) => {
        const mount = spread.children.find(
          (n) => n.userData.paper_role === role,
        );
        if (!mount) throw new Error("Missing page mount: " + spread.name);
        return makeLeaf(mount, batch);
      });
      for (const leaf of leaves) {
        leaf.pivot.visible = false;
        scene.add(leaf.pivot);
      }
      return leaves;
    });
  let active = 0,
    live = [];
  function visible(indices) {
    for (const old of live)
      if (!indices.includes(old))
        spreads[old].forEach((l) => (l.pivot.visible = false));
    for (const n of indices)
      spreads[n].forEach((l) => (l.pivot.visible = true));
    live = indices;
  }
  function open(n) {
    active = n;
    visible([n]);
    spreads[n].forEach((l) => l.pose(0, 1, 1));
  }
  function turn(target, p) {
    if (target === active || !spreads[target] || p <= 0) {
      open(active);
      return;
    }
    visible([active, target]);
    const dir = Math.sign(target - active),
      side = dir > 0 ? 1 : 0,
      theta = Math.PI * p,
      camber = Math.cos(theta);
    const old = spreads[active],
      next = spreads[target];
    const curl = dir * 0.65 * Math.sin(theta);
    old[side].pose(dir * theta, camber, 1 - smooth(p, 0.13, 0.73), 0.009, curl);
    next[1 - side].pose(
      dir * (theta - Math.PI),
      -camber,
      smooth(p, 0.33, 0.95),
      0.009,
      curl,
    );
    old[1 - side].pose(0, 1, 1 - smooth(p, 0.46, 0.94));
    next[side].pose(0, 1, smooth(p, 0.065, 0.56));
  }
  return {
    open,
    allPerformers: spreads.flatMap((s) => s.flatMap((l) => l.performers)),
    performers: () => spreads[active].flatMap((l) => l.performers),
    visiblePages: () => spreads[active].map((l) => l.pivot),
    turn,
    unfold(t) {
      spreads[active].forEach((l) => l.pose(0, 1, t));
    },
    crystals: spreads.flatMap((s) => s.flatMap((l) => l.crystals)),
    activeCrystals() {
      return spreads[active]
        .flatMap((s) => s.crystals)
        .filter((c) => c.visible);
    },
  };
}
