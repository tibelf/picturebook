import { openingPose, rollCall } from "./opening-pose.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, Group, Vector3 } from "three";
import { layoutCast, makePaperFigure, animatePaper } from "./paper-cast.js";
import { makePerformer } from "./puppets.js";
import { reach } from "./limbs.js";

import { readFileSync } from "node:fs";
import { dragonNames } from "./cast-art.js";
const sheets = Object.fromEntries(dragonNames.map(name => [
  name, readFileSync(new URL("../../assets/dragons/" + name + ".svg", import.meta.url), "utf8"),
]));
const { catalog, svg } = layoutCast(sheets);
function actor(name) {
  const foot = new Group(),
    hinge = new Group(),
    part = new Group();
  foot.add(hinge);
  hinge.add(part);
  foot.position.set(-1, 0, 1.6);
  part.userData = { puppet: name, cutout: true };
  part.add(makePaperFigure(catalog, name));
  return makePerformer(part);
}

test("Paper characters and dragons have independent layered cards", () => {
  assert.equal(catalog.size, 14);
  assert(makePaperFigure(catalog, "worm"));
  for (const name of ["Drake", "Rori", "Jean", "Darma", "Griffith", "Hulda", "Maldred", "FurAdept", "NorthAdept"]) {
    const a = actor(name),
      b = actor(name);
    const child = ["Drake", "Darma", "Jean", "Rori"].includes(name);
    assert.equal(Boolean(a.paper.left && a.paper.right), child);
    assert.equal(a.limbs.length, 2);
    assert.notEqual(a.paper.head, b.paper.head);
    assert.equal(
      a.paper.head.children[0].geometry,
      b.paper.head.children[0].geometry,
    );
    a.part.traverse((node) => {
      if (!node.isMesh) return;
      assert(node.castShadow);
      assert(svg.includes('id="' + name + "-" + node.name + '"'));
      for (const coord of node.geometry.attributes.uv.array)
        assert(coord >= 0 && coord <= 1);
    });
    animatePaper(a, 0, 1, 0.3, 0.7, 0, false);
    assert.equal(b.paper.head.rotation.z, 0);
  }
});

test("Dragon cutouts expose movable head, wings and tail", () => {
  for (const name of ["worm", "worm-coil", "Vulcan", "Argent", "Hema"]) {
    const a = actor(name);
    assert(a.paper.root.userData.paper_dragon);
    assert(a.paper.head && a.paper.eyes);
    assert(a.paper.root.getObjectByName("wingL"));
    assert(a.paper.root.getObjectByName("wingR"));
    animatePaper(a, 0, 1, 0.4, 0.6, 0.5, false);
  }
});

test("Worm uses separate head and body cards", () => {
  const a = actor("worm");
  const body = a.paper.root.getObjectByName("body");
  const head = a.paper.root.getObjectByName("nod");
  assert(body.children.some((node) => node.isMesh));
  assert(head.children.some((node) => node.isMesh));
  assert.notEqual(body.children[0].geometry, head.children[0].geometry);
  animatePaper(a, 0, 0.2, 0.3, 0.2, 0, false);
  const first = head.rotation.z;
  animatePaper(a, 0, 1.7, 0.3, 0.8, 0, false);
  assert.notEqual(head.rotation.z, first);
});

test("Vulcan wings flap on mirrored three-dimensional hinges", () => {
  const a = actor("Vulcan");
  const left = a.paper.root.getObjectByName("wingL");
  const right = a.paper.root.getObjectByName("wingR");
  animatePaper(a, 0, 0.35, 0.4, 0.2, 0, false);
  const first = [left.rotation.x, right.rotation.x, left.position.y];
  animatePaper(a, 0, 1.9, 0.4, 0.2, 0, false);
  assert.notEqual(left.rotation.x, first[0]);
  assert.notEqual(right.rotation.x, first[1]);
  assert(Math.sign(left.rotation.x) === -Math.sign(right.rotation.x));
  assert.notEqual(left.position.y, first[2]);
  assert(a.paper.root.getObjectByName("legs").position.y > 119);
});

test("Argent keeps the wing and head as separate paper cards", () => {
  const a = actor("Argent");
  const wing = a.paper.root.getObjectByName("wingL");
  const farWing = a.paper.root.getObjectByName("wingR");
  const head = a.paper.root.getObjectByName("nod");
  assert(wing.children.some((node) => node.isMesh));
  assert(farWing.children.some((node) => node.isMesh));
  assert(head.children.some((node) => node.isMesh));
  assert.notEqual(wing.children[0].geometry, head.children[0].geometry);
  animatePaper(a, 0, 0.2, 0.3, 0.2, 0, false);
  const first = [wing.rotation.z, farWing.rotation.z, head.rotation.z];
  animatePaper(a, 0, 1.7, 0.3, 0.8, 0, false);
  assert.notEqual(wing.rotation.z, first[0]);
  assert.notEqual(farWing.rotation.z, first[1]);
  assert.notEqual(head.rotation.z, first[2]);
});

test("Vulcan tail and legs stay anchored to the torso card", () => {
  const root = makePaperFigure(catalog, "Vulcan");
  root.updateMatrixWorld(true);
  const body = new Box3().setFromObject(root.getObjectByName("body"));
  for (const name of ["tail", "legs"]) {
    const piece = new Box3().setFromObject(root.getObjectByName(name));
    assert(
      piece.intersectsBox(body),
      `${name} should overlap the torso at its bind pose`,
    );
  }
});

test("The left hand folds across the coat to the stone while the boots stay planted", () => {
  const a = actor("Drake");
  a.part.rotation.y = -0.31;
  a.part.scale.setScalar(1.3);
  const before = a.paper.left.getWorldPosition(new Vector3());
  animatePaper(a, 0, 1, 0.4, 0.6, 0.5, false);
  const arm = a.limbs.find((l) => l.name === "armL");
  const stone = a.part.localToWorld(new Vector3(0, 0.375, 0));
  reach(a, "armL", stone, 1);
  assert(arm.tip.getWorldPosition(new Vector3()).distanceTo(stone) < 0.02);
  assert(arm.lower.getWorldPosition(new Vector3()).y < stone.y);
  assert(before.equals(a.paper.left.getWorldPosition(new Vector3())));
});

test("Maldred remains motionless in the globe throughout casting", () => {
  const a = actor("Maldred");
  function pose(time, t) {
    animatePaper(a, 3, time, t, 0, 0, false);
    a.part.updateMatrixWorld(true);
    const result = [];
    a.part.traverse((n) => result.push(...n.matrixWorld.elements));
    return result;
  }
  const rest = pose(0, 0);
  for (const t of [0.2, 0.5, 0.85, 1]) assert.deepEqual(pose(t * 3.1, t), rest);
});


test("The roll call and a tap animate both partners and leave the other pairs alone", () => {
  for (const { child, dragon, from, to } of rollCall) {
    const pair = [actor(child), actor(dragon)];
    const bystander = actor(child === "Jean" ? "Rori" : "Jean");
    for (const a of [...pair, bystander]) {
      openingPose(a, 4, false);
      assert.equal(a.part.visible, false);
      openingPose(a, (from + to) / 2, false);
      assert(a.part.visible);
      assert.equal(Math.abs(a.paper.head.rotation.z) > .01, a !== bystander);
      a.paper.head.rotation.z = 0;
      openingPose(a, null, false, dragon, .7);
      assert.equal(Math.abs(a.paper.head.rotation.z) > .01, a !== bystander);
    }
  }
});

test("All dragon eyes follow the skull and blink without rotating a jaw", () => {
  for (const name of dragonNames) {
    const a = actor(name);
    const {eyes, head, root} = a.paper;
    assert.equal(eyes.parent, head);
    assert(eyes.children.some(node => node.isMesh));
    assert(!root.getObjectByName("jaw"));
    if (name.startsWith("worm")) assert(!root.getObjectByName("legs"));
    animatePaper(a, 0, 0, 0, 0, 0, true);
    assert.equal(eyes.scale.y, 1);
    animatePaper(a, 0, 0, 0, 0, 0, false);
    assert(eyes.scale.y < .1);
    const before = eyes.getWorldPosition(new Vector3());
    animatePaper(a, 0, 1, .3, .5, .4, false);
    assert(eyes.scale.y > .9);
    assert(before.distanceTo(eyes.getWorldPosition(new Vector3())) > .001);
  }
});
