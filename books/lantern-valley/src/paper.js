import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export { T }
export const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  V = (...a) => new T.Vector3(...a)
export const clamp = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  pulse = (x) => sin(pi * clamp(x))
let seed = 1574
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
export const pick = (a) => a[Math.floor(rand() * a.length)]
export function place(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export function group(p, x, y, z, id) {
  const o = place(p, new T.Group(), x, y, z)
  if (id) o.name = id
  return o
}
export function texture(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const grain = texture(256, 256, (c, w, h) => {
  c.fillStyle = '#fafafa'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 38000; i++) {
    c.fillStyle = 'rgba(60,30,0,' + rand() * 0.134 + ')'
    c.fillRect(rand() * w, rand() * h, rand() * 2, 0.85)
  }
})
grain.wrapS = grain.wrapT = T.RepeatWrapping
const colors = new Map()
export function mat(c) {
  if (c.isMaterial) return c
  if (!colors.has(c))
    colors.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        map: grain,
        roughness: 0.89,
        flatShading: true,
        side: T.DoubleSide,
      }),
    )
  return colors.get(c)
}
export const lit = (c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
export const gold = new T.MeshStandardMaterial({
  color: 0xffba45,
  metalness: 0.32,
  roughness: 0.4,
  flatShading: true,
})
export const dark = '#342635',
  cream = '#fff1cf',
  red = '#b63d2d',
  pine = '#16615b',
  navy = '#173a49',
  wood = '#793e2e'
export function mesh(p, g, c, x, y, z) {
  let m = place(p, new T.Mesh(g, mat(c)), x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
const cube = new T.BoxGeometry(),
  round = new T.SphereGeometry(1, 16, 12),
  poly = new T.DodecahedronGeometry(1, 0)
export function box(p, c, x, y, z, w, h, d) {
  let m = mesh(p, cube, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function ball(p, c, x, y, z, w, h = w, d = w, low = false) {
  let m = mesh(p, low ? poly : round, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function cyl(p, c, x, y, z, top, bottom, h, n = 14) {
  return mesh(p, new T.CylinderGeometry(top, bottom, h, n), c, x, y, z)
}
export function rod(p, c, a, b, r, s = r, n = 8) {
  let v = V(...b).sub(V(...a)),
    m = cyl(
      p,
      c,
      ...V(...a)
        .addScaledVector(v, 0.5)
        .toArray(),
      s,
      r,
      v.length(),
      n,
    )
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return m
}
export function cord(p, c, pts, r) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((a) => V(...a))),
      Math.max(10, pts.length * 3),
      r,
      6,
      false,
    ),
    c,
  )
}
export function cut(p, c, pts, depth = 0.045, x = 0, y = 0, z = 0, bevel = 0) {
  const sh = new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b)))
  const g = new T.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: !!bevel,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  })
  g.translate(0, 0, -depth / 2)
  return mesh(p, g, c, x, y, z)
}
export function ring(p, c, x, y, z, r, w) {
  return mesh(p, new T.TorusGeometry(r, w, 6, 36), c, x, y, z)
}
export function glow(p, x, y, z, size, color, opacity) {
  const m = place(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    x,
    y,
    z,
  )
  m.scale.setScalar(size)
  m.raycast = () => {}
  return m
}
const halo = texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'white')
  g.addColorStop(0.35, '#ffffff62')
  g.addColorStop(1, '#fff0')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const printed = mat('#ffffff').clone()
printed.vertexColors = true
// Batch sheets that share one hinge, keeping articulated children independent.
export function bind(p) {
  const groups = new Map()
  const tint = 'vertexTint'
  for (const o of p.children)
    if (o.isMesh && !o.name && !o.children.length && o.castShadow && !o.material.transparent) {
      const key = o.material.map === grain ? tint : o.material
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(o)
    }
  for (const [c, parts] of groups)
    if (parts.length > 1) {
      let gg = parts.map((o) => {
        o.updateMatrix()
        p.remove(o)
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        if (c === tint) {
          let data = new Float32Array(g.attributes.position.count * 3)
          for (let i = 0; i < data.length; i += 3) o.material.color.toArray(data, i)
          g.setAttribute('color', new T.BufferAttribute(data, 3))
        }
        return g.applyMatrix4(o.matrix)
      })
      mesh(p, mergeGeometries(gg), c === tint ? printed : c)
    }
  return p
}
