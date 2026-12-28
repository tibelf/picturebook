// Green light comes from Worm. After the flash dies away, the only pulses
// travel between Drake's pendant and the dragon as they speak in their minds.
import { rollCall, spots } from "./opening-pose.js";
import * as T from "three";
const smooth = T.MathUtils.smoothstep;
export function arrivalLight(scene, halo) {
  const group = new T.Group();
  scene.add(group);
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xc2ffb1,
      transparent: true,
      depthWrite: false,
    }),
    72,
  );
  dust.frustumCulled = false;
  group.add(dust);
  const trail = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      color: 0xcaffc2,
      transparent: true,
      depthWrite: false,
    }),
    18,
  );
  trail.frustumCulled = false;
  group.add(trail);
  const tmp = new T.Object3D();
  function glow(color) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        color,
        map: halo,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    group.add(sprite);
    return sprite;
  }
  const haze = glow(0x31ff91),
    shine = glow(0x63ffa4),
    spark = glow(0x4cff89);
  const start = new T.Vector3(),
    end = new T.Vector3();
  const footlights = [0, 1].map(i => {
    const lamp = new T.Mesh(new T.PlaneGeometry(i ? 2.6 : 1.3, i ? 1.8 : 1),
      new T.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false,
        blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1 }));
    lamp.rotation.x = -Math.PI / 2;
    lamp.raycast = () => {};
    group.add(lamp);
    return lamp;
  });
  function paint(open, time, t, pendant, still, reading) {
    group.visible = open;
    if (!open) return;
    const flash = Math.sin(Math.PI * smooth(t, 0, 1));
    const clock = still ? 0 : time;
    haze.position.set(-1.75, 0.78, 1.13);
    haze.scale.set(3.4 + flash * 5, 2 + flash * 3, 1);
    const remaining = reading === null ? 1 : 1 - smooth(reading, 19.04, 21.36);
    haze.material.opacity = remaining * (0.24 + flash * 0.7);
    dust.visible = remaining > 0;
    dust.material.opacity = remaining;
    // A pair of soft footlights follows the roll call across the open leaves.
    const pair = reading === null ? null : rollCall.find(pair => reading >= pair.from && reading < pair.to);
    footlights.forEach((lamp, i) => {
      lamp.visible = Boolean(pair);
      if (!pair) return;
      const [x,z] = spots[i ? pair.dragon : pair.child];
      lamp.position.set(x, .23, z);
      lamp.material.color.setHex(pair.ink);
      lamp.material.opacity = .65 * Math.sin(Math.PI * smooth(reading, pair.from, pair.to));
    });
    // A few chips of lit paper remain around the coil at rest.
    const amount = still
      ? 0
      : Math.sin(Math.PI * smooth(pendant?.progress ?? 0, 0.1, 0.9));
    dust.count = still ? 12 : Math.round(19 + 53 * flash);
    for (let i = 0; i < dust.count; i++) {
      const s = (i * 0.42327 + clock * 0.32) % 1;
      const a = i * 2.39996 + s * 1.4;
      const r = (0.62 + (0.62 * ((i * 17) % 31)) / 31) * (1 + flash * 0.76);
      tmp.position.set(
        -1.78 + Math.cos(a) * r,
        0.25 + s * (1.48 + flash * 1.52),
        1.25 + Math.sin(a) * r * 0.67,
      );
      const size =
        0.021 *
        Math.sin(Math.PI * s) *
        (1 + flash + amount) *
        (1 + 0.6 * Math.sin(i * 3.7));
      tmp.scale.set(size * 0.62, size * 1.8, size * 0.62);
      tmp.rotation.set(0.1, a, 0.09 * Math.sin(a));
      tmp.updateMatrix();
      dust.setMatrixAt(i, tmp.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
    shine.visible = Boolean(pendant);
    trail.visible = spark.visible = amount > 0.01;
    if (!pendant) return;
    shine.position.copy(pendant.point);
    shine.scale.setScalar(0.31 + 0.34 * amount);
    shine.material.opacity = 0.85;
    if (!trail.visible) return;
    start.copy(pendant.point);
    end.copy(pendant.target);
    const path = smooth(pendant.progress, 0.12, 0.79);
    for (let i = 0; i < trail.count; i++) {
      const u = Math.max(0, path - i * 0.006);
      const v = Math.sin(Math.PI * u) ** 2;
      tmp.position.lerpVectors(start, end, v);
      tmp.position.y += Math.sin(v * Math.PI) * 0.23;
      tmp.position.z += Math.sin(2 * Math.PI * u) * 0.17;
      tmp.scale.setScalar(0.032 * (1 - i / trail.count) * amount);
      tmp.updateMatrix();
      trail.setMatrixAt(i, tmp.matrix);
      if (!i) spark.position.copy(tmp.position);
    }
    spark.scale.setScalar(0.55 * amount);
    trail.instanceMatrix.needsUpdate = true;
  }
  return paint;
}
