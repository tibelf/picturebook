// Geometry checks complement the visual review specified in README.md.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
const file = read("figures.glb");
const jsonEnd = 20 + file.readUInt32LE(12);
const doc = JSON.parse(file.toString("utf8", 20, jsonEnd));

function array(id) {
  const a = doc.accessors[id];
  const v = doc.bufferViews[a.bufferView];
  const offset = jsonEnd + 8 + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const type = { 5121: Uint8Array, 5126: Float32Array }[a.componentType];
  const components = { VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  assert(!v.byteStride, "Expected tightly packed attributes");
  return new type(file.buffer, file.byteOffset + offset, a.count * components);
}

test("Offline GLB matches the archived figures and dragon meshes", () => {
  const encoded = read("offline-figures.js").toString().split('"')[1];
  assert(gunzipSync(Buffer.from(encoded, "base64")).equals(file));
});

for (const name of [
  "Drake", "Rori", "Jean", "Darma", "Griffith", "Hulda", "Maldred",
  "FurAdept", "NorthAdept",
]) {
  test("Archived GLB study of " + name + " has head depth and a stable torso", () => {
    const index = doc.meshes.findIndex((m) => m.name === name);
    const { attributes: a } = doc.meshes[index].primitives[0];
    const p = array(a.POSITION);
    const uv = array(a.TEXCOORD_0);
    const body = doc.nodes.find((n) => n.mesh === index);
    const skin = doc.skins[body.skin];
    if (name === "Maldred") assert.equal(skin, undefined);
    else assert(skin);
    const ids = skin && array(a.JOINTS_0);
    const weights = skin && array(a.WEIGHTS_0);
    const moving = new Set();
    let front = -Infinity, back = Infinity, width = 0;
    let blended = 0;
    for (let i = 0; i < p.length / 3; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      // Isolate the face chart, excluding the blank vertex-color swatch.
      const u = uv[i * 2], v = uv[i * 2 + 1];
      const face = v < 0.47 && u > 0.04;
      if (face || (name.endsWith("Adept") && y > 0.73 && y < 0.83)) {
        front = Math.max(front, z);
        back = Math.min(back, z);
        width = Math.max(width, Math.abs(x) * 2);
      }
      if (!skin) continue;
      let sum = 0;
      for (let q = 4 * i; q < 4 * i + 4; q++) {
        sum += weights[q];
        if (!weights[q] || !ids[q]) continue;
        moving.add(doc.nodes[skin.joints[ids[q]]].extras.paper_joint);
        // Printed garment and portrait charts must never follow an elbow.
        assert(v < 0.04 && u < 0.04, "Skinning pulled the garment or face");
        if (weights[q] < 255) blended++;
      }
      assert.equal(sum, 255);
    }
    assert(width > 0 && front - back > width * 0.65, "Flat head profile");
    if (skin) {
      for (const joint of ["armLUpper", "armLLower", "armRUpper", "armRLower"])
        assert(moving.has(joint), joint);
      assert(blended > 0);
    }
  });
}
