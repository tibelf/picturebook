// A spread has two printed leaves. Each leaf carries its own ink, cutouts and feet.
// The verso of the moving leaf is the facing page of the next spread.
import * as THREE from "three";

import { dressLeaf } from "./scenery.js";
import { makePerformer } from "./puppets.js";
const gutterHeight = 0.075;
const smooth = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);

function makeLeaf(mount, batch, openingScene) {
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
    const seal = ["seal", "arrival"].includes(part.userData.paper_role);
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
    if (!part.isMesh && !part.userData.articulated) batch(part);
    if (lid) {
      part.add(lid);
      batch(lid);
    }
    if (crystal) {
      part.add(crystal);
      batch(crystal);
      crystals.push(crystal);
    }
    // Measure after staging and before any animation. Radius determines how
    // much space the moving paper leaves for this pop-up near the binding.
    const size = new THREE.Box3()
      .setFromObject(part)
      .getSize(new THREE.Vector3());
    const radius = Math.max(0.1, Math.abs(foot.position.x) - size.x * 0.32);
    const clearance = Math.atan2(size.y, radius) / Math.PI;
    objects.push({
      clearance,
      height: size.y,
      foot,
      hinge,
      part,
      seal,
      rest: foot.position.y,
      x: foot.position.x,
      lean: foot.position.z < 0 ? 1 : -1,
    });
  }
  function pose(
    angle,
    camber,
    opening,
    margin = 0,
    curl = 0,
    measured = false,
  ) {
    pivot.rotation.z = angle;
    // Offset along the local face normal, keeping recto and verso correctly ordered.
    pivot.position.set(
      -Math.sin(angle) * margin,
      gutterHeight + Math.cos(angle) * margin,
      0,
    );
    // Use the same local slope for the print and the feet, on both faces.
    const base = measured ? 0.31 : 0.28,
      taper = (measured ? 0.36 : 0.91) / 5.22;
    for (const { mesh, pos, rest } of surfaces) {
      for (let j = 0; j < rest.length; j += 3) {
        const x = rest[j],
          h = (rest[j + 1] - gutterHeight) * camber;
        const bend = curl * (base - taper * Math.abs(x)),
          c = Math.cos(bend),
          s = Math.sin(bend);
        pos.array[j] = x * c - h * s;
        pos.array[j + 1] = gutterHeight + x * s + h * c;
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
    for (const o of objects) {
      const bend = curl * (base - taper * Math.abs(o.x)),
        h = o.rest * camber;
      o.foot.position.x = o.x * Math.cos(bend) - h * Math.sin(bend);
      o.foot.position.y = o.x * Math.sin(bend) + h * Math.cos(bend);
      o.foot.rotation.z = bend - Math.atan(curl * taper * Math.abs(o.x));
      // On the turning sheet, fold broad wings toward the print before
      // the leaf reaches vertical. The two stationary sides rise earlier.
      const spread = measured && margin ? .28 * Math.min(1, o.height / 2.2) : 0;
      const fold = measured
        ? smooth(
            opening,
            0.065 + 0.42 * o.clearance + spread * .76,
            Math.min(.97, .42 + (margin ? .85 : .55) * o.clearance + spread),
          )
        : smooth(opening, 0, o.lean > 0 ? 0.9 : 1);
      o.hinge.visible = fold > 0.002 || o.seal;
      if (o.seal) {
        o.hinge.scale.y = 0.025 + 0.975 * opening;
      } else {
        o.hinge.rotation.x = o.lean * (1 - fold) * 1.545;
        const packed = measured
          ? Math.min(
              1,
              (2.84 + Math.abs(o.foot.position.z)) / Math.max(0.01, o.height),
            )
          : 0.88;
        o.hinge.scale.set(
          1,
          packed + (1 - packed) * fold,
          0.045 + 0.955 * fold,
        );
      }
    }
  }
  // When looking in from outside, slide the rear flats into the page.
  // The foot remains the hinge for both sides of the turning leaf.
  const flats = objects.filter(
    (o) =>
      (o.foot.position.z < -1.86 &&
        !o.part.userData.cutout &&
        (!o.part.userData.puppet || o.part.userData.puppet === "Gate")) ||
      /^Folding_bookcase/.test(o.part.name),
  );
  return {
    cutaway(amount) {
      if (openingScene) return;
      for (const o of flats) {
        o.foot.scale.y = 1 - 0.87 * amount;
        for (const child of o.part.children)
          if (child.isSprite) child.visible = amount < 0.4;
      }
    },
    pivot,
    pose,
    openingScene,
    crystals,
    lamps: objects.map((o) => o.part).filter((part) => part.userData.wicks),
    performers: objects.map((o) => makePerformer(o.part)).filter(Boolean),
  };
}

export function bindSpreads(model, scene, batch) {
  const book = model.getObjectByName("Book");
  scene.add(book);
  batch(book);
  const spreads = [...model.children]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((spread, n) => {
      const leaves = ["left_leaf", "right_leaf"].map((role) => {
        const mount = spread.children.find(
          (n) => n.userData.paper_role === role,
        );
        if (!mount) throw new Error("Missing page mount: " + spread.name);
        dressLeaf(mount, n, role === "left_leaf" ? -1 : 1);
        return makeLeaf(mount, batch, n === 0);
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
    if (active === 0 || target === 0) {
      const bend = dir * 0.51 * Math.sin(theta);
      old[side].pose(dir * theta, camber, 1 - p, 0.009, bend, true);
      next[1 - side].pose(
        dir * (theta - Math.PI),
        -camber,
        p,
        0.009,
        bend,
        true,
      );
      old[1 - side].pose(0, 1, 1 - p, 0, 0, true);
      next[side].pose(0, 1, p, 0, 0, true);
      return;
    }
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
    cutaway(yaw) {
      const amount = smooth(-Math.cos(yaw), 0.12, 0.85);
      for (const n of live) for (const leaf of spreads[n]) leaf.cutaway(amount);
    },
    lamps: spreads.flatMap((s) => s.flatMap((l) => l.lamps)),
    allPerformers: spreads.flatMap((s) => s.flatMap((l) => l.performers)),
    performers: () => spreads[active].flatMap((l) => l.performers),
    visiblePages: () => [book, ...spreads[active].map((l) => l.pivot)],
    turn,
    unfold(t) {
      spreads[active].forEach((l) => l.pose(0, 1, t, 0, 0, l.openingScene));
    },
    crystals: spreads.flatMap((s) => s.flatMap((l) => l.crystals)),
    activeCrystals() {
      return spreads[active]
        .flatMap((s) => s.crystals)
        .filter((c) => c.visible);
    },
  };
}
