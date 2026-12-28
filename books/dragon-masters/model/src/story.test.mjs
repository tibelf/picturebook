// Run with node --test model/src/story.test.mjs from the project directory.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (path) => readFileSync(new URL(path, import.meta.url));
const { scenes, manuscript } = runInNewContext(
  read("../../story.js") +
    "\n" +
    read("../../source.js") +
    "\n({scenes, manuscript})",
);
function glb(path) {
  const data = read(path);
  return JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
}

test("The first two chapters mention the Naga without staging the dragon", () => {
  const { nodes } = glb("../pop-up-book.glb");
  const models = glb("../figures.glb").meshes.map((mesh) => mesh.name);
  assert(!models.includes("Naga"));
  assert(manuscript[2].includes("Naga"));
  for (const [index, scene] of scenes.entries()) {
    const suffix = "Mount_Spread" + String(index + 1).padStart(2, "0");
    const mounts = nodes.filter((node) => node.name.endsWith(suffix));
    assert.equal(mounts.length, 2);
    const cast = mounts.flatMap((mount) =>
      mount.children.map((id) => nodes[id].extras?.puppet).filter(Boolean),
    );
    const prints = scene.figures.map(([name]) => name);
    for (const name of [...cast, ...prints, ...scene.action.targets]) {
      assert(
        !["Naga", "silver", "gold"].includes(name),
        scene.title + " / " + name,
      );
    }
    if (index === 2) {
      for (const name of ["Drake", "Rori", "Griffith", "Jean", "Darma"]) {
        assert(cast.includes(name) && prints.includes(name), name);
      }
      assert.equal(scene.action.lead, "Rori");
      assert.equal(scene.action.reply.speaker, "Jean");
      for (const { passage } of [scene.action, scene.action.reply]) {
        assert(manuscript[index].includes(passage), passage);
      }
    }
  }
});
