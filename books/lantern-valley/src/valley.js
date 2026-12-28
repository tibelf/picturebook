import {
  T,
  V,
  group,
  mesh,
  box,
  ball,
  cyl,
  rod,
  cord,
  cut,
  ring,
  mat,
  lit,
  texture,
  pi,
  cos,
  sin,
  rand,
  bind,
  cream,
  red,
  navy,
  pine,
  gold,
  wood,
  dark,
  glow,
  smooth,
  pulse,
  pick,
  clamp,
} from './paper.js'
const greens = ['#316f52', '#729737', '#174e44', '#52833f', '#9dac42', '#347445']
function leaf(p, x, y, z, w, a, c = pick(greens)) {
  const m = ball(p, c, x, y, z, w * 0.47, w, w * 0.2, true)
  m.rotation.z = a
  m.rotation.y = rand() * 1.6 - 0.8
  return m
}
function flower(p, x, y, z, r, c) {
  cyl(p, '#578132', x, y / 2, z, 0.017, 0.021, y, 5)
  let o = group(p, x, y, z)
  o.rotation.x = -0.66
  for (let k = 0; k < 5; k++) {
    let a = (k * 2 * pi) / 5
    ball(o, c, r * sin(a), r * cos(a), 0, r * 0.78, r * 0.82, 0.037, true)
  }
  ball(o, '#ffab21', 0, 0, 0.045, r * 0.75, r * 0.75, 0.056, true)
  o.updateMatrix()
  for (const part of [...o.children]) {
    part.applyMatrix4(o.matrix)
    p.add(part)
  }
  o.removeFromParent()
}
function fir(p, x, z, h, color) {
  let trunk = group(p, x, 0, z, 'tree')
  trunk.scale.setScalar(h)
  cyl(trunk, wood, 0, 0.23, 0, 0.034, 0.057, 0.46, 7)
  for (let j = 0; j < 4; j++) {
    const r = 0.231 - j * 0.029,
      y = 0.17 + j * 0.15
    let pts = []
    for (let k = 0; k < 20; k++) {
      const a = (k * pi) / 10,
        r1 = k % 2 ? r : r * 0.61,
        a1 = a + pi / 10,
        r2 = k % 2 ? r * 0.61 : r
      const v = [sin(a) * r1, y + (k % 2 ? 0 : 0.054), cos(a) * r1],
        w = [sin(a1) * r2, y + (k % 2 ? 0.054 : 0), cos(a1) * r2],
        top = [0, y + 0.39, 0]
      pts.push(...v, ...w, ...top, ...v, 0, y + 0.08, 0, ...w)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.computeVertexNormals()
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        pts.flatMap((x, i) => (i % 3 === 2 ? [] : [x])),
        2,
      ),
    )
    mesh(trunk, g, new T.Color(color).multiplyScalar(0.8 + j * 0.1).getHex())
  }
  return bind(trunk)
}
function lantern(p, x, y, z, s) {
  const l = group(p, x, y, z, 'lantern')
  l.scale.setScalar(s)
  cyl(l, wood, 0, -0.119, 0, 0.021, 0.021, 0.24)
  for (let h of [-0.22, -0.755]) {
    cyl(l, navy, 0, h, 0, 0.173, 0.173, 0.081)
    cyl(l, gold, 0, h + 0.018, 0, 0.181, 0.181, 0.033)
  }
  const paper = texture(128, 256, (c) => {
    let g = c.createLinearGradient(0, 0, 0, 256)
    ;['#e2480e', '#ff9129', '#fff498', '#ffab31', '#dd3106'].forEach((v, j) => g.addColorStop(j / 4, v))
    c.fillStyle = g
    c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#ae36023a'
    for (let j = 0; j < 8; j++) c.fillRect(j * 16, 0, 2, 256)
  })
  ball(l, new T.MeshBasicMaterial({ map: paper }), 0, -0.49, 0, 0.243, 0.309, 0.243)
  cyl(l, red, 0, -0.927, 0, 0.024, 0.077, 0.21)
  ball(l, gold, 0, -0.82, 0, 0.052)
  const aura = glow(l, 0, -0.48, 0.127, 1.84, '#ff961d', 0.58)
  return { l, aura }
}
function meadow(land) {
  const ground = group(land)
  for (let j = 0; j < 3; j++) {
    let pts = [
      [-3.3, 3.81],
      [7.05, 3.81],
      [7.23, -2.55],
    ]
    for (let k = 0; k <= 70; k++)
      pts.push([7.23 - k * 0.145, -3.35 + 0.22 * cos(k * 0.52) + 0.18 * sin(k * 0.21) + rand() * 0.077])
    for (let k = 0; k < 17; k++) pts.push([-3 + 0.24 * cos(k * 0.62) + 0.11 * rand(), -3.16 + 0.39 * k])
    let turf = cut(ground, ['#31583b', '#669142', '#91a748'][j], pts, 0.032, 0, 0.061 + j * 0.031, 0)
    turf.scale.setScalar(1 - j * 0.019)
    turf.rotation.x = -pi / 2
  }
  const route = [
    [-2.56, -4.08],
    [-2.28, -3.64],
    [-1.28, -3.19],
    [-1.09, -2.59],
    [-0.94, -1.98],
    [-0.4, -1.54],
    [1.38, -1.04],
    [1.47, -0.59],
    [3.86, -0.59],
    [3.56, -1.08],
    [2.63, -1.75],
    [1.13, -2.29],
    [0.64, -2.68],
    [0.42, -3.2],
    [-0.45, -3.83],
    [-0.75, -4.21],
  ]
  cut(ground, '#e4b671', route, 0.032, 0, 0.15, 0).rotation.x = -pi / 2
  for (let j = 0; j < 70; j++) {
    let a = rand(),
      x = -1.61 + a * 4.6,
      z = 3.91 - 3.07 * Math.sqrt(a)
    ball(
      ground,
      pick(['#af7544', '#f9dfaa', '#d69358']),
      x,
      0.17,
      z + rand() * 0.66 - 0.25,
      0.04 + rand() * 0.084,
      0.013,
      0.026 + rand() * 0.036,
      true,
    )
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 7
    ball(
      ground,
      '#ffd996',
      -1.6 + a * 4.31,
      0.174,
      3.95 - 3.18 * Math.sqrt(a),
      0.33,
      0.038,
      0.175,
      true,
    ).rotation.y = a * 0.58
  }
  bind(ground)
}
export function valley(land) {
  meadow(land)
  const trees = [
    [-3.36, -1.74, 3.38],
    [-2.63, -2.12, 4.02],
    [-2.19, -1.05, 2.34],
    [-1.64, -1.82, 3.21],
    [-1.11, -0.43, 1.76],
    [-0.41, -1.79, 2.8],
    [0.47, -1.58, 4.12],
    [1.2, -2, 4.41],
    [1.96, -1.32, 3.59],
    [3.96, -1.34, 4.65],
    [4.46, -1.73, 4.06],
    [5.31, -2.38, 5.32],
    [6.47, -2.18, 4.34],
    [6.89, -1, 3.13],
    [6.76, 0.34, 2.28],
    [4.86, -0.41, 2.04],
    [-6.81, -2, 0.98],
    [-6.66, -1.62, 1.36],
  ].map(([x, z, h], j) =>
    fir(land, x, z, h, ['#1f6b5d', '#206458', '#35866a', '#17554c', '#609345'][j % 5]),
  )
  const details = group(land)
  const wire = Array.from({ length: 21 }, (_, j) => [
    -3.053 + j * 0.214,
    3.93 - 0.77 * sin((j * pi) / 20),
    -0.96 + 0.056 * j,
  ])
  cord(details, '#5a3328', wire, 0.027)
  for (let i of [0, 20]) {
    let [x, y, z] = wire[i]
    cyl(details, wood, x, y / 2, z, 0.056, 0.094, y + 0.21)
    ball(details, gold, x, y + 0.145, z, 0.095)
  }
  const lamps = [1, 5, 9, 13, 17].map((i, j) => lantern(land, ...wire[i], j % 2 ? 0.8 : 1))
  for (let s of [-1, 1]) {
    for (let j = 0; j < 35; j++) {
      const a = 0.156 + j * 0.036,
        x = 2.73 + 2.02 * s * cos(a),
        y = 2.45 + 1.99 * sin(a)
      if (j % 3 === 0) ball(details, '#d94622', x, y, 0.929, 0.063, 0.064, 0.059, true)
      leaf(
        details,
        x + 0.099 * s * cos(j * 2.1),
        y + 0.088 * sin(j * 2.1),
        0.887,
        0.108 + rand() * 0.101,
        j * 0.97,
      )
    }
  }
  const bush = group(land, 0, 0, 0, 'bush')
  for (let [x, z, r] of [
    [-2.61, 0.09, 0.6],
    [-2.13, 0.34, 0.69],
    [-1.41, -0.2, 0.64],
    [0.31, 0.1, 0.58],
    [-2.76, 3.12, 0.42],
    [4.23, 1.06, 0.59],
    [5.21, 0.78, 0.7],
    [6.54, 2.62, 0.65],
    [2.18, 3.05, 0.61],
    [3.09, 2.9, 0.58],
    [3.68, 2.7, 0.42],
  ]) {
    for (let j = 0; j < 9; j++) {
      const u = x + (rand() - 0.5) * r * 1.65
      ball(
        bush,
        pick(greens),
        u,
        0.16 + rand() * r * 0.36,
        z + 0.44 * rand(),
        r * 0.54,
        r * 0.57,
        r * 0.5,
        true,
      )
      leaf(bush, u, 0.4 + r * 0.45, z + 0.29, r * 0.51, (rand() - 0.5) * 2)
    }
  }
  bind(bush)
  const hedgehog = group(land, 2.62, 0.31, 3.14, 'bush')
  ball(hedgehog, wood, 0, 0, 0, 0.394, 0.422, 0.266, true)
  for (let j = 0; j < 12; j++) {
    const a = (j * pi) / 11
    rod(
      hedgehog,
      choc,
      [0.284 * cos(a), 0.31 * sin(a), 0],
      [0.474 * cos(a), 0.51 * sin(a), 0],
      0.103,
      0.012,
    )
  }
  ball(hedgehog, '#f8c489', 0, 0.007, 0.21, 0.306, 0.273, 0.231)
  for (let s of [-1, 1]) ball(hedgehog, dark, 0.132 * s, 0.066, 0.422, 0.04)
  ball(hedgehog, dark, 0, -0.021, 0.474, 0.062)
  bind(hedgehog)
  const flowers = group(land, 0, 0, 0, 'flowers')
  for (let j = 0; j < 52; j++) {
    let x = -2.7 + rand() * 9.35,
      z = 2.3 + rand() * 1.24
    if (x < 0.73 && x > -2.37) {
      z = 0.33 + rand() * 0.59
    }
    if (x > 0.3 && x < 1.19) z = 3.05 + rand() * 0.36
    if (x > 4.35) z = 3.19 + rand() * 0.22
    const y = 0.26 + rand() * 0.34
    leaf(details, x - 0.094, 0.265, z, 0.184, 0.81)
    leaf(details, x + 0.093, 0.24, z, 0.146, -0.81)
    flower(flowers, x, y, z, 0.041 + rand() * 0.042, pick(['#fff6bd', '#ea6440', '#ffbd26', cream]))
  }
  bind(flowers)
  const mushrooms = [
    [-2.67, 2.65, 0.78],
    [-2.31, 2.63, 0.55],
    [1.16, 3.66, 0.65],
    [1.53, 3.77, 0.45],
    [6.29, 3.43, 0.75],
    [6.71, 3.33, 0.59],
  ].map(([x, z, h]) => {
    const g = group(land, x, 0.13, z, 'mushroom')
    cyl(g, cream, 0, 0.245, 0, 0.116, 0.145, 0.49)
    ball(g, red, 0, 0.5, 0, 0.332, 0.212, 0.32)
    for (let i = 0; i < 6; i++)
      ball(g, cream, 0.234 * sin(i * 1.047), 0.639, 0.234 * cos(i * 1.047), 0.056, 0.032, 0.062)
    ball(g, cream, 0, 0.702, 0, 0.065, 0.026, 0.065)
    return [bind(g), h]
  })
  bind(details)
  const drops = Array.from({ length: 10 }, (_, i) => ball(land, '#bcf8ff', 0, 0, 0, 0.037, 0.048, 0.037))
  const leaves = Array.from({ length: 12 }, (_, i) => {
    let g = group(land, 0, 0, 0, 'leaf')
    leaf(g, 0, 0, 0, 0.124, 1.4, pick(['#df5b1d', '#ffba2e', '#d89317']))
    return [g, rand() * 6.7 - 2.46, rand() * 1.61 + 2.17]
  })
  const fly = group(land)
  for (let i of [-1, 1]) {
    let w = group(fly)
    w.scale.x = i
    ball(w, '#ff9a14', 0.125, 0.067, 0, 0.121, 0.157, 0.034)
    ball(w, '#ff6726', 0.119, -0.077, 0, 0.095, 0.1, 0.032)
  }
  return (t, b, age) => {
    const gust = pulse(age('tree') / 2)
    trees.forEach((o, i) => (o.rotation.z = (0.016 + 0.063 * gust) * sin(t * 1.18 + i)))
    lamps.forEach(({ l, aura }, i) => {
      l.rotation.z =
        0.085 * sin(t * 1.62 + i) +
        0.52 * pulse((age('lantern') - 0.106 * i) / 2) * sin(t * 6 + i * 0.26) +
        0.164 * pulse((age('bell') - 1) / 2) * sin(t * 6)
      aura.material.opacity = 0.53 + 0.11 * sin(t * 4 + i)
    })
    flowers.rotation.z = 0.005 * sin(t)
    mushrooms.forEach(([m, h], j) => {
      m.scale.set(
        h,
        h *
          (1 -
            0.38 * pulse((age('mushroom') - 0.036 * j) / 0.24) +
            0.21 * pulse((age('mushroom') - 0.036 * j - 0.24) / 0.48)),
        h,
      )
    })
    drops.forEach((drop, i) => {
      const q = (age('mushroom') - 0.26) / 0.66
      drop.visible = q >= 0 && q < 1
      if (drop.visible) {
        const [g, h] = mushrooms[i % 6]
        drop.position
          .copy(g.position)
          .add(V((i % 2 ? 1 : -1) * q * 0.36, h * 0.58 * (1 - q) + 0.36 * pulse(q), q * 0.17))
      }
    })
    hedgehog.visible = age('bush') < 2.49
    hedgehog.position.y = 0.244 + 0.812 * pulse(age('bush') / 2.49)
    hedgehog.rotation.y = sin(5 * age('bush')) * 0.55
    leaves.forEach(([o, x, z], i) => {
      let a = pulse((age('leaf') - i * 0.03) / 1.78),
        fall = 1 - smooth((age('tree') - i * 0.065) / 2)
      o.position.set(
        x - 0.86 * a + fall * sin(i + t * 3),
        0.233 + fall * (2 + 0.13 * i) + a * 0.61,
        z - fall * 3,
      )
      o.rotation.x = pi / 2 + fall * 7 + a * 6
    })
    const a = clamp(age('flowers') / 3.25)
    fly.visible = a < 1
    fly.position.set(3.21 - 4.92 * a, 0.48 + 2.6 * sin(a * pi), 3.14 + 0.75 * sin(a * 2 * pi))
    fly.children.forEach((w, i) => (w.rotation.y = sin(t * 28) * (i ? 1 : -1)))
  }
}
const choc = '#552e29'
