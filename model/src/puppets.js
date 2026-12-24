// Flexible paper reliefs keep their feet on the scored leaf while the printed surface bends.
import * as THREE from "three";

import { readLimbs, restLimbs, articulate, reach, castingHand } from "./limbs.js";

const dragons = new Set([
  "worm",
  "worm-coil",
  "Naga",
  "Argent",
  "Vulcan",
  "Hema",
]);
const clamp = THREE.MathUtils.clamp;
function rig(mesh, kind) {
  const pos = mesh.geometry.attributes.position;
  const first = new Float32Array(pos.count * 3),
    second = new Float32Array(first.length);
  mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox,
    w = bounds.max.x - bounds.min.x;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = clamp(pos.getY(i), 0, 1),
      u = clamp((x - bounds.min.x) / Math.max(w, 0.01), 0, 1),
      j = i * 3;
    if (dragons.has(kind)) {
      const wing =
        kind === "Vulcan"
          ? y * y * Math.pow(Math.abs(2 * u - 1), 1.15)
          : kind === "Argent"
            ? y * y * clamp((u - 0.16) * 2, 0, 1)
            : 0;
      const tail =
        kind === "Vulcan" || kind === "worm-coil" ? 0 : Math.pow(u, 2.8);
      first[j + 2] = wing * 0.28 + tail * 0.17;
      first[j + 1] = wing * 0.18 + tail * 0.084;
      first[j] = -Math.sign(u - 0.45) * wing * 0.1;
      second[j + 2] = wing * 0.39 - tail * 0.15;
      second[j + 1] = y * (1 - u) * 0.085 + tail * 0.068;
      second[j] = -0.048 * y * (1 - u);
    } else {
      // Shoulder/chest breathing and a nod from the neckline; the feet have zero weight.
      const head = clamp((y - 0.7) / 0.3, 0, 1);
      first[j + 2] = 0.022 * Math.sin(Math.PI * y) + 0.025 * head;
      first[j + 1] = 0.009 * y;
      second[j + 2] = head * 0.082;
      second[j] = head * 0.035;
      second[j + 1] =
        -0.032 * head + 0.022 * Math.abs(u - 0.5) * Math.sin(Math.PI * y);
    }
  }
  mesh.geometry.morphTargetsRelative = true;
  mesh.geometry.morphAttributes.position = [
    new THREE.BufferAttribute(first, 3),
    new THREE.BufferAttribute(second, 3),
  ];
  mesh.updateMorphTargets();
}
export function makePerformer(part) {
  const kind =
    part.userData.puppet ||
    (part.userData.paper_role === "seal"
      ? "Crystal"
      : /^Folding_bookcase/.test(part.name)
        ? "Shelf"
        : /^Training_target/.test(part.name)
          ? "Target"
          : /^Document_coffer/.test(part.name)
            ? "Coffer"
            : /^Hinged_brazier/.test(part.name)
              ? "Brazier"
              : null);
  if (!kind) return null;
  const flexible =
    part.userData.puppet && !["map", "silver", "gold", "Book"].includes(kind);
  const skins = [], limbs = readLimbs(part);
  part.traverse((o) => {
    if (!o.isMesh) return;
    if (limbs.length) {
      o.castShadow = true;
      o.receiveShadow = true;
      if (!(o.userData.paper_body || o.parent?.userData.paper_body)) return;
    }
    if (flexible && o.geometry.attributes.position.count > 200) {
      rig(o, kind);
      skins.push(o);
    }
  });
  const pose = part.rotation.clone(),
    phase = [...part.name].reduce((n, c) => n + c.charCodeAt(0), 0) * 0.13;
  return { part, kind, skins, limbs, pose, phase, until: -20 };
}
export function stagePlay({
  folios,
  scene,
  camera,
  mount,
  button,
  status,
  reduce,
}) {
  const ray = new THREE.Raycaster(),
    point = new THREE.Vector2(),
    fx = new THREE.Group();
  scene.add(fx);
  const focusPoint = new THREE.Vector3();
  let focusWeight = 0;
  let started = null;
  let cast = [],
    primary,
    index = 0,
    hand = null,
    turning = false;
  const glint = new THREE.MeshBasicMaterial({
    color: 0x96ff8d,
    transparent: true,
    depthWrite: false,
  });
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), glint);
  const light = new THREE.PointLight(0x89ff94, 0, 2.3);
  stone.add(light);
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0xc49bff,
    transparent: true,
    opacity: 0.88,
  });
  const spark = new THREE.SphereGeometry(0.032, 8, 6);
  const streams = Array.from(
    { length: 24 },
    () => new THREE.Mesh(spark, glowMaterial),
  );
  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(0.041, 0.006, 6, 40),
    new THREE.MeshBasicMaterial({ color: 0x844520 }),
  );
  const phases = THREE.MathUtils.smoothstep;
  function resetActors() {
    for (const a of cast) {
      a.part.position.set(0, 0, 0);
      a.part.rotation.copy(a.pose);
      restLimbs(a);
      for (const m of a.skins) m.morphTargetInfluences.fill(0);
    }
  }
  function switchTo(n) {
    resetActors();
    started = null;
    focusWeight = 0;
    index = n;
    turning = false;
    hand = null;
    fx.clear();
    cast = folios.performers();
    resetActors();
    primary = cast.find((a) => a.kind === scenes[n].action.lead);
    button.textContent = scenes[n].action.label;
    button.hidden = !primary;
  }
  function hit(event) {
    if (turning) return null;
    const b = mount.getBoundingClientRect();
    point.set(
      ((event.clientX - b.left) / b.width) * 2 - 1,
      1 - ((event.clientY - b.top) / b.height) * 2,
    );
    ray.setFromCamera(point, camera);
    const roots = folios.visiblePages(),
      hits = ray.intersectObjects(roots, true);
    for (const h of hits) {
      if (!h.object.isMesh) continue;
      let o = h.object,
        actor = null,
        visible = true;
      while (o) {
        if (!o.visible) visible = false;
        if (o.userData.performer) actor = o.userData.performer;
        o = o.parent;
      }
      if (visible)
        return actor && scenes[index].action.targets.includes(actor.kind)
          ? actor
          : null;
    }
    return null;
  }
  function react(actor) {
    const action = scenes[index].action;
    if (!actor || turning || !action.targets.includes(actor.kind)) return;
    resetActors();
    const subject = index === 7 ? cast.find((a) => a.kind === "Jean") : actor;
    const bounds = new THREE.Box3().setFromObject(subject.part);
    bounds.getCenter(focusPoint);
    fx.clear();
    started = performance.now() * 0.001;
    // The displayed words come from the exact passage assigned to this spread.
    document.getElementById("quote").textContent = action.passage;
    status.textContent = action.passage;
    if (index === 0) fx.add(stone);
    if (index === 3) fx.add(...streams);
    if (index === 7) fx.add(marker);
  }
  function rectPoint(actor, x, y, z) {
    const b = new THREE.Box3().setFromObject(actor.part);
    return new THREE.Vector3(
      THREE.MathUtils.lerp(b.min.x, b.max.x, x),
      THREE.MathUtils.lerp(b.min.y, b.max.y, y),
      THREE.MathUtils.lerp(b.min.z, b.max.z, z),
    );
  }
  function tick(now) {
    if (turning) return false;
    const time = now * 0.001,
      played = started !== null;
    const t = !played
      ? 0
      : reduce.matches
        ? 1
        : clamp((time - started) / 3.1, 0, 1);
    focusWeight = played && !reduce.matches
      ? phases(t, 0, .24) * (1 - phases(t, .72, 1))
      : 0;
    const beat = Math.sin(Math.PI * t),
      still = reduce.matches;
    const quake = index === 2 && !still ? beat * Math.sin(39 * t) : 0;
    for (const leaf of folios.visiblePages()) leaf.position.x = 0.055 * quake;
    for (const a of cast) {
      const { kind: k, part: p, pose, phase } = a;
      // Maldred is an immobilised image in the globe throughout both passages.
      const idle = still || k === "Maldred" ? 0 : Math.sin(time * 1.65 + phase);
      p.rotation.copy(pose);
      p.position.set(0, 0, 0);
      let bend = 0;
      if (a.skins.length) p.rotation.z += 0.009 * idle;
      if (index === 0 && played && (k === "Drake" || k === "worm"))
        bend = 0.72 * beat;
      if (index === 1 && played) {
        const order = ["worm-coil", "Vulcan", "Argent", "Hema"].indexOf(k);
        if (order >= 0) {
          const walk = phases(t, 0.07 + order * 0.105, 0.66 + order * 0.105);
          p.position.x -= walk * (order === 0 ? 0.55 : 0.8);
          p.position.z -= walk * (order === 0 ? 0.52 : 0.72);
          p.rotation.y += 0.23 * walk;
          bend =
            k === "worm-coil"
              ? Math.sin(Math.PI * phases(t, 0, 0.26))
              : beat * 0.65;
          if (!still)
            p.position.y += 0.045 * Math.abs(Math.sin(walk * Math.PI * 3));
        }
      }
      if (index === 2 && (k === "gold" || k === "silver"))
        p.rotation.y += 0.26 * beat;
      if (index === 4 && k === "Griffith")
        p.rotation.y += 0.24 * Math.sin(t * 4 * Math.PI) * beat;
      if (index === 4 && k === "Jean") p.rotation.y -= 0.14 * beat;
      if (index === 5) {
        if (k === "map") {
          p.position.y += 0.12 * phases(t, 0, 0.52);
          p.rotation.x -= 0.18 * phases(t, 0.12, 0.65);
        }
        if (k === "Darma") p.rotation.y += 0.21 * beat;
        if (k === "Griffith") bend = 0.6 * beat;
      }
      if (index === 6) {
        if (k === "Book") {
          p.position.y += 0.32 * phases(t, 0, 0.4);
          p.rotation.x += 0.37 * phases(t, 0, 0.4);
        }
        if (k === "Griffith") bend = 0.7 * phases(t, 0.15, 0.5);
      }
      if (index === 7) {
        if (k === "map") p.rotateX(-THREE.MathUtils.lerp(.35, Math.PI * .497, phases(t, 0, .49)));
        if (k === "Jean") {
          p.rotation.z += 0.14 * phases(t, 0.4, 0.72);
          p.position.x -= 0.10 * phases(t, 0.4, 0.72);
          bend = 0.4 * beat;
        }
        if (k === "Griffith") p.rotation.y += 0.22 * phases(t, 0.76, 1);
      }
      articulate(a, index, time, t, still);
      for (const m of a.skins) {
        m.morphTargetInfluences[0] = idle * 0.46;
        m.morphTargetInfluences[1] = bend;
      }
    }
    if (played && index === 0) {
      stone.position.copy(
        rectPoint(
          cast.find((a) => a.kind === "Drake"),
          0.5,
          0.64,
          1,
        ),
      );
      reach(cast.find((a) => a.kind === "Drake"), "armL", stone.position, beat * .95);
      const power = 0.2 + 0.8 * (still ? 1 : Math.sin(t * Math.PI));
      stone.scale.setScalar(power);
      light.intensity = 1.5 * power;
    }
    if (played && index === 3) {
      const wizards = cast.filter((a) =>
        ["Hulda", "FurAdept", "NorthAdept"].includes(a.kind),
      );
      const end = rectPoint(primary, 0.5, 0.65, 0.52);
      const tips = wizards.map((a) => {
        const hand = castingHand(a);
        reach(a, hand, end, phases(t, 0, .43) * .94);
        const pin = a.limbs.find((l) => l.name === hand).tip;
        return pin.localToWorld(new THREE.Vector3(0, 0, .09));
      });
      streams.forEach((m, j) => {
        const from = tips[j % tips.length],
          u = (j / streams.length + (still ? 0 : (time - started) * 0.64)) % 1;
        m.position.lerpVectors(from, end, u);
        m.position.y += 0.12 * Math.sin(u * Math.PI);
      });
    }
    if (played && (index === 5 || index === 6)) {
      const target = cast.find((a) => a.kind === (index === 5 ? "map" : "Book"));
      const reader = cast.find((a) => a.kind === (index === 5 ? "Darma" : "Griffith"));
      const amount = phases(t, .04, .5);
      reach(reader, index === 5 ? "armR" : "armL", rectPoint(target, .10, .45, .72), amount);
      if (index === 6) reach(reader, "armR", rectPoint(target, .9, .45, .72), amount);
    }
    if (played && index === 7) {
      marker.visible = t >= 0.5;
      const map = cast.find((a) => a.kind === "map").part;
      const face = map.children.find(
        (o) => o.isMesh && o.material.name === "map",
      );
      if (face) {
        face.geometry.computeBoundingBox();
        const b = face.geometry.boundingBox;
        marker.position.set(
          THREE.MathUtils.lerp(b.min.x, b.max.x, 0.4),
          THREE.MathUtils.lerp(b.min.y, b.max.y, 0.7),
          b.max.z + 0.018,
        );
        face.localToWorld(marker.position);
        face.getWorldQuaternion(marker.quaternion);
        reach(cast.find((a) => a.kind === "Jean"), "armL", marker.position, phases(t, .43, .75));
        reach(cast.find((a) => a.kind === "Darma"), "armR", rectPoint(cast.find((a) => a.kind === "map"), .05, .55, .5), Math.sin(Math.PI * phases(t, 0, .52)));

      }
    }
    return !still || played;
  }
  const area = mount.parentElement;
  area.addEventListener(
    "pointerdown",
    (e) => {
      if (mount.contains(e.target) && e.button === 0)
        hand = { x: e.clientX, y: e.clientY, id: e.pointerId, actor: hit(e) };
    },
    { capture: true },
  );
  area.addEventListener(
    "pointermove",
    (e) => {
      if (hand && Math.hypot(e.clientX - hand.x, e.clientY - hand.y) > 7)
        hand = null;
      if (!e.buttons && mount.contains(e.target))
        mount.style.cursor = hit(e) ? "pointer" : "grab";
    },
    { capture: true },
  );
  area.addEventListener(
    "pointerup",
    (e) => {
      if (hand?.id === e.pointerId && hand.actor && hit(e) === hand.actor)
        react(hand.actor);
      hand = null;
    },
    { capture: true },
  );
  area.addEventListener("pointercancel", () => {
    hand = null;
  });
  button.onclick = () => react(primary);
  return {
    switchTo,
    tick,
    focusPoint,
    get focusWeight() { return focusWeight; },
    fold() {
      turning = true;
      focusWeight = 0;
      hand = null;
      fx.clear();
    },
    wire() {
      for (const a of folios.allPerformers) a.part.userData.performer = a;
    },
  };
}
