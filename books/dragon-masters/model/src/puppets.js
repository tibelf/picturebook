import { openingPose } from "./opening-pose.js";
import { motionFor, dragType, distanceAlong } from "./mechanisms.js";
import { animatePaper } from "./paper-cast.js";
// Paper people and dragons stay on their leaf while the paper folds.
import * as THREE from "three";

import {
  readLimbs,
  restLimbs,
  articulate,
  reach,
  castingHand,
} from "./limbs.js";

const clamp = THREE.MathUtils.clamp;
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
  const limbs = readLimbs(part);
  let paper = null;
  if (part.userData.cutout) {
    const eyes = part.getObjectByName("gaze");
    paper = {
      root: part.getObjectByName(kind + " paper"),
      eyes,
      restEyeY: eyes.position.y,
      restEyeX: eyes.position.x,
      head: part.getObjectByName("nod"),
      left: part.getObjectByName("bootL"),
      right: part.getObjectByName("bootR"),
    };
  }
  const size = part.scale.clone();
  const pose = part.rotation.clone(),
    phase = [...part.name].reduce((n, c) => n + c.charCodeAt(0), 0) * 0.13;
  const move = motionFor(kind, part);
  move?.(0, 0);
  return { part, kind, limbs, pose, phase, size, paper, move, wheel: kind === "ArrivalSeal" ? part.getObjectByName("Engraved_wheel") ?? part.getObjectByName("Engraved wheel") : null };
}
export function stagePlay({ folios, scene, camera, mount, button, reduce }) {
  const ray = new THREE.Raycaster(),
    point = new THREE.Vector2(),
    fx = new THREE.Group();
  scene.add(fx);
  const pendant = { target: new THREE.Vector3(), point: new THREE.Vector3(), progress: 0 };
  let started = null;
  let renderedStill = false;
  let cast = [],
    primary,
    speaker,
    index = 0,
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
  // Each thread starts at a live fingertip. The sparks run along the same arc.
  const threadMaterial = new THREE.LineBasicMaterial({
    color: 0xffd8ff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const threads = Array.from({ length: 5 }, () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(21 * 3), 3),
    );
    const line = new THREE.Line(geometry, threadMaterial);
    line.frustumCulled = false;
    return line;
  });
  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(0.041, 0.006, 6, 40),
    new THREE.MeshBasicMaterial({ color: 0x844520 }),
  );
  const phases = THREE.MathUtils.smoothstep;
  function resetActors() {
    for (const a of cast) {
      a.part.visible = true;
      a.part.position.set(0, 0, 0);
      a.part.rotation.copy(a.pose);
      a.part.scale.copy(a.size);
      a.move?.(0, 0);
      if (a.paper) animatePaper(a, index, 0, 0, 0, 0, true);
      else restLimbs(a);
    }
  }
  function switchTo(n) {
    resetActors();
    started = null;
    speaker = null;
    renderedStill = false;
    held = hover = ack = null;
    index = n;
    turning = false;

    fx.clear();
    cast = folios.performers();
    resetActors();
    primary = cast.find((a) => a.kind === scenes[n].action.lead);
    button.textContent = readings[n][1];
    button.hidden = !primary;
  }
  let held = null,
    hover = null,
    ack = null,
    ackAt = 0;
  function hit(event) {
    if (turning) return { kind: "paper" };
    const b = mount.getBoundingClientRect();
    point.set(
      ((event.clientX - b.left) / b.width) * 2 - 1,
      1 - ((event.clientY - b.top) / b.height) * 2,
    );
    ray.setFromCamera(point, camera);
    const hits = ray.intersectObjects(folios.visiblePages(), true);
    for (const h of hits) {
      if (!h.object.isMesh) continue;
      let actor = null,
        visible = true;
      for (let o = h.object; o; o = o.parent) {
        if (!o.visible) {
          visible = false;
          break;
        }
        if (o.userData.performer) actor = o.userData.performer;
      }
      if (!visible) continue;
      if (
        !actor ||
        (!actor.paper &&
          !scenes[index].action.targets.includes(actor.kind))
      )
        return { kind: "paper" };
      const drag = dragType(index, actor.kind);
      const result = { kind: "prop", actor, drag, point: h.point };
      if (!drag) return result;
      const p = actor.part;
      const origin = p.getWorldPosition(new THREE.Vector3());
      const end = origin.clone();
      if (drag === "doors") end.x += p.userData.side * 1.05;
      if (drag === "lead") end.z -= 2.7;
      if (drag === "unroll")
        end.copy(p.localToWorld(new THREE.Vector3(1.36, 0, 0)));
      if (drag === "spin") origin.y += index === 3 ? 1.34 : 0.81;
      origin.project(camera);
      end.project(camera);
      result.axis = {
        x: (end.x - origin.x) * b.width * 0.5,
        y: (origin.y - end.y) * b.height * 0.5,
      };
      result.cx = b.left + ((origin.x + 1) * b.width) / 2;
      result.cy = b.top + ((1 - origin.y) * b.height) / 2;
      result.angle = Math.atan2(
        event.clientY - result.cy,
        event.clientX - result.cx,
      );
      result.span = clamp(Math.min(b.width, b.height) * 0.145, 38, 148);
      result.arc = 0;
      return result;
    }
    return { kind: "table" };
  }
  function attend(actor) {
    hover = actor;
  }
  function pull(hit, delta, state) {
    if (turning || !cast.includes(hit.actor)) return;
    if (state === "start") {
      if (index === 0 && firstReading.time !== null) firstReading.reset();
      perform(hit.actor);
      held = 0;
    }
    if (held === null) return;
    if (state === "cancel" || state === "finish") {
      if (state === "cancel" || held < 0.24) {
        started = null;
        fx.clear();
        resetActors();
        document.getElementById("narration").textContent = readings[index][0];
        document.getElementById("quote").textContent = scenes[index].quote;
      } else started = performance.now() * 0.001 - held * 3.1;
      held = null;
    } else held = clamp(distanceAlong(hit, delta), 0, 1);
    renderedStill = false;
  }
  function react(actor, selection) {
    if (!actor || turning || !cast.includes(actor)) return;
    if (index === 0 && ["worm", "Drake", "ArrivalSeal"].includes(actor.kind)) {
      firstReading.toggle();
      return;
    }
    if (!scenes[index].action.targets.includes(actor.kind)) {
      if (actor.kind !== "Maldred") {
        ack = actor;
        ackAt = performance.now() * 0.001;
      }
      return;
    }
    if (index === 7 && selection && actor.kind === "map") {
      const face = actor.part.children.find((o) => o.material?.name === "map");
      if (face) {
        face.geometry.computeBoundingBox();
        const uv = face.geometry.boundingBox.getParameter(
          face.worldToLocal(selection.point.clone()),
          new THREE.Vector3(),
        );
        if (Math.hypot(uv.x - 0.4, uv.y - 0.7) > 0.19) {
          button.textContent = "Look for a dot on the head. Tap Jean for help.";
          return;
        }
      }
    }
    perform(actor);
  }
  function perform(actor) {
    const action = scenes[index].action;
    if (!actor || turning || !action.targets.includes(actor.kind)) return;
    resetActors();
    let passage = action.passage;
    if (action.reply) {
      speaker = actor.kind;
      const answering = speaker === action.reply.speaker;
      if (answering) passage = action.reply.passage;
      const next = answering ? action.lead : action.reply.speaker;
      primary = cast.find((a) => a.kind === next);
      button.textContent = answering ? readings[index][1] : action.reply.cue;
    }
    fx.clear();
    renderedStill = false;
    started = performance.now() * 0.001;
    // The reader can open the doors without advancing the conversation.
    if (index === 0 && actor.kind === "Gate") return;
    // The displayed words come from the exact passage assigned to this spread.
    document.getElementById("quote").textContent = passage;
    document.getElementById("narration").textContent = passage;
    if (index === 0) {
      fx.add(stone);
      if (!reduce.matches)
        document.getElementById("narration").textContent = scenes[0].quote;
    }
    if (index === 3) fx.add(...threads, ...streams);
    if (index === 7) {
      fx.add(marker);
      button.textContent = readings[7][1];
    }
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
    const reading = index === 0 ? firstReading.time : null;
    if (turning || (reduce.matches && renderedStill && reading === null)) return false;
    renderedStill = reduce.matches;
    const time = now * 0.001,
      played = reading !== null ? reading >= 27.70 : started !== null;
    const t = reading !== null
      ? (reading < 42.45 ? .5 * phases(reading, 27.70, 31.8) : .5 + .5 * phases(reading, 42.45, 43.90))
      : held ??
      (!played ? 0 : reduce.matches ? 1 : clamp((time - started) / 3.1, 0, 1));
    const dialogue = index === 0 && reading !== null && played;
    const beat = Math.sin(Math.PI * t),
      still = reduce.matches;
    for (const a of cast) {
      const { kind: k, part: p, pose, phase } = a;
      // Maldred is an immobilised image in the globe throughout both passages.
      const idle = still || k === "Maldred" ? 0 : Math.sin(time * 1.65 + phase);
      p.rotation.copy(pose);
      p.position.set(0, 0, 0);
      let bend = 0;
      if (dialogue) {
        if (k === "Drake") {
          bend = 0.75 * Math.sin(Math.PI * phases(t, 0.04, 0.52));
          p.rotation.y -= 0.21 * beat;
        }
        if (k === "worm") {
          bend = 0.71 * Math.sin(Math.PI * phases(t, 0.43, 0.97));
          // The neck bends while the long belly stays supported by the leaf.
        }
      }
      if (index === 1 && played) {
        const order = ["worm-coil", "Vulcan", "Argent", "Hema"].indexOf(k);
        if (order >= 0) {
          const walk = phases(t, 0.07 + order * 0.105, 0.66 + order * 0.105);
          // Pass under the arch in two files. The leader settles at the
          // back of the cave and the last dragon stays near the threshold.
          p.position.x += walk * [0.51, 0.28, 0.75, -0.72][order];
          p.position.z -= walk * [3.13, 0.26, 0.99, 1.46][order];
          p.rotation.y += [0.48, -0.16, 0.19, 0.36][order] * walk;

          bend =
            k === "worm-coil"
              ? Math.sin(Math.PI * phases(t, 0, 0.26))
              : beat * 0.65;
          if (!still && order > 0)
            p.position.y += 0.045 * Math.abs(Math.sin(walk * Math.PI * 3));
        }
      }
      if (speaker) {
        if (k === "Darma" || k === "Drake") {
          bend = 0.38 * beat;
          p.rotation.y += (k === "Darma" ? -0.18 : 0.18) * beat;
        }
        if (k === speaker) {
          p.position.z += 0.16 * beat;
          p.position.x += (speaker === "Rori" ? 0.32 : -0.29) * beat;
          p.rotation.y += (speaker === "Rori" ? 0.2 : -0.2) * beat;
          bend = 0.48 * beat;
        }
        if (k === "Griffith") {
          p.rotation.y += (speaker === "Rori" ? -0.13 : 0.47) * beat;
          bend = 0.65 * Math.sin(Math.PI * phases(t, 0.38, 1));
        }
      }
      if (index === 3 && (k === "Drake" || k === "Rori")) {
        p.rotation.y += 0.25 * beat;
        bend = -0.37 * beat;
      }
      if (index === 4 && k === "Griffith")
        p.rotation.y += 0.24 * Math.sin(t * 4 * Math.PI) * beat;
      if (index === 4 && k === "Jean") p.rotation.y -= 0.14 * beat;
      if (index === 5) {
        if (k === "map") {
          p.rotation.x -= 0.07 * phases(t, 0.12, 0.65);
        }
        if (k === "Darma") p.rotation.y += 0.21 * beat;
        if (k === "Griffith") bend = 0.6 * beat;
      }
      if (index === 6) {
        if (k === "Book") {
          p.position.y += 0.094 * phases(t, 0, 0.4);
          p.rotation.x += 0.37 * phases(t, 0, 0.4);
        }
        if (k === "Griffith") bend = 0.7 * phases(t, 0.15, 0.5);
      }
      if (index === 7) {
        if (k === "map")
          p.rotateX(
            -THREE.MathUtils.lerp(0.68, Math.PI * 0.497, phases(t, 0, 0.49)),
          );
        if (k === "Jean") {
          p.rotation.y += 0.24 * phases(t, 0.4, 0.72);
          p.position.x += 0.32 * phases(t, 0.4, 0.72);
          p.position.z += 0.18 * phases(t, 0.4, 0.72);
          bend = 0.4 * beat;
        }
        if (k === "Griffith") p.rotation.y += 0.22 * phases(t, 0.76, 1);
      }
      a.move?.(reading !== null && k === "Gate" ? 0 : t, still ? 0 : time);
      const greet =
        !still && index !== 0 && ack === a
          ? Math.sin(Math.PI * phases(time - ackAt, 0, 0.86))
          : 0;
      if (a.paper) {
        animatePaper(a, index, time, t, idle, bend + greet * 0.6, still);
        if (!still && k !== "Maldred") {
          if (hover === a) a.paper.head.rotation.z += 0.095;
          if (hover && hover !== a && hover.kind !== "Shelf") {
            const dir = Math.sign(
              hover.part.parent.parent.position.x - p.parent.parent.position.x,
            );
            a.paper.eyes.position.x = a.paper.restEyeX + (a.paper.root.pins ? .65 : 3) * dir;
          }
          if (speaker && k !== speaker)
            a.paper.eyes.position.x = a.paper.restEyeX +
              beat * (a.paper.root.pins ? .65 : 3.4) *
              Math.sign(
                cast.find((c) => c.kind === speaker).part.parent.parent.position
                  .x - p.parent.parent.position.x,
              );
          if (greet > 0 && a.limbs[1]) a.limbs[1].upper.rotation.z += 1.26 * greet;
        }
      } else articulate(a, index, time, t, still);
      if (k === speaker) {
        const side = k === "Rori" ? 1 : -1;
        const arm = a.limbs.find(
          (l) => l.name === (side === 1 ? "armR" : "armL"),
        );
        if (arm) {
          arm.upper.rotation.z += side * beat * 0.53;
          arm.lower.rotation.z += side * beat * (k === "Rori" ? 1.92 : 0.92);
        }
      }
      if (index === 0) openingPose(a, reading, still, ack?.kind, time - ackAt);
    }
    if (index === 7 && played && t === 1) {
      const caption = document.getElementById("narration");
      if (caption.textContent !== scenes[index].quote)
        caption.textContent = scenes[index].quote;
    }
    if (dialogue) {
      const drake = cast.find((a) => a.kind === "Drake");
      if (reading !== null && !stone.parent) fx.add(stone);
      drake.part.localToWorld(stone.position.set(0, 0.375, 0.029));
      reach(drake, "armL", stone.position, beat * 0.92);
      pendant.point.copy(stone.position);
      cast.find(a => a.kind === "worm").paper.eyes.getWorldPosition(pendant.target);
      pendant.progress = t;
      const power = 0.32 + 0.52 * (still ? 1 : Math.sin(t * Math.PI));
      stone.scale.setScalar(power);
      light.intensity = 0.072 * power;
    }
    if (played && index === 3) {
      const wizards = cast.filter((a) =>
        ["Hulda", "FurAdept", "NorthAdept"].includes(a.kind),
      );
      const end = rectPoint(primary, 0.5, 0.65, 0.52);
      const tips = wizards.map((a) => {
        const hand = castingHand(a);
        reach(a, hand, end, phases(t, 0, 0.43) * 0.94);
        const pin = a.limbs.find((l) => l.name === hand).tip;
        return pin.localToWorld(new THREE.Vector3(0, 0, 1));
      });
      const strength = phases(t, 0, 0.43);
      threads.forEach((line, j) => {
        const pos = line.geometry.attributes.position;
        const from = tips[j];
        line.visible = !!from && strength > 0;
        if (!line.visible) return;
        for (let n = 0; n < pos.count; n++) {
          const u = (n / (pos.count - 1)) * strength;
          pos.setXYZ(
            n,
            from.x + (end.x - from.x) * u,
            from.y + (end.y - from.y) * u + 0.12 * Math.sin(Math.PI * u),
            from.z + (end.z - from.z) * u + 0.04 * Math.sin(u * 2 * Math.PI),
          );
        }
        pos.needsUpdate = true;
      });
      streams.forEach((m, j) => {
        const from = tips[j % tips.length],
          u =
            ((j / streams.length + (still ? 0 : (time - started) * 0.64)) % 1) *
            strength;
        m.position.lerpVectors(from, end, u);
        m.position.y += 0.12 * Math.sin(u * Math.PI);
      });
    }
    if (index === 4 && played) {
      const glass = cast.find((a) => a.kind === "Hourglass");
      reach(
        cast.find((a) => a.kind === "Griffith"),
        "armR",
        rectPoint(glass, 0.1, 0.8, 0.6),
        beat,
      );
    }
    if (index === 5 || (index === 6 && played)) {
      const target = cast.find(
        (a) => a.kind === (index === 5 ? "map" : "Book"),
      );
      const reader = cast.find(
        (a) => a.kind === (index === 5 ? "Darma" : "Griffith"),
      );
      const amount = index === 5 ? 1 : phases(t, 0.04, 0.5);
      reach(
        reader,
        index === 5 ? "armR" : "armL",
        rectPoint(
          target,
          index === 5 ? 0 : 0.1,
          index === 5 ? 0.19 : 0.45,
          0.72,
        ),
        amount,
      );
      if (index === 6)
        reach(reader, "armR", rectPoint(target, 0.9, 0.45, 0.72), amount);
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
        reach(
          cast.find((a) => a.kind === "Jean"),
          "armR",
          marker.position.clone().add(new THREE.Vector3(0, 0.135, 0)),
          phases(t, 0.43, 0.75),
        );
        reach(
          cast.find((a) => a.kind === "Darma"),
          "armL",
          rectPoint(
            cast.find((a) => a.kind === "map"),
            0.95,
            0.55,
            0.5,
          ),
          Math.sin(Math.PI * phases(t, 0, 0.52)),
        );
      }
    }
    return true;
  }
  button.onclick = () => react(primary);
  return {
    switchTo,
    revealEye() {
      if (index === 7) perform(primary);
    },
    tick,
    hit,
    react,
    pull,
    attend,
    get pendant() {
      return index === 0 && !turning && firstReading.time !== null && firstReading.time >= 27.70 ? pendant : null;
    },
    fold() {
      if (!turning) resetActors();
      turning = true;
      held = hover = ack = null;

      fx.clear();
    },
    wire() {
      for (const a of folios.allPerformers) a.part.userData.performer = a;
    },
  };
}
