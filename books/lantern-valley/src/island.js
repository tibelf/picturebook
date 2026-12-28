import {
  T,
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
} from './paper.js'
function hills(p, x, z, w, h, c) {
  let pts = [[-w, 0]]
  for (let i = 0; i <= 40; i++) {
    let a = i / 40
    pts.push([
      (a * 2 - 1) * w,
      0.14 + h * Math.pow(sin(pi * a), 0.7) * (0.88 + 0.13 * sin(a * 15) + rand() * 0.032),
    ])
  }
  cut(p, c, [...pts, [w, 0]], 0.075, x, 0, z)
  for (let s of [-1, 1])
    rod(p, c, [x + s * w * 0.32, 0.05, z - 0.47], [x + s * w * 0.32, h * 0.6, z], 0.064)
}
function tower(land) {
  const island = group(land, -5.04, 0, -1.59, 'rock')
  for (let i = 0; i < 13; i++) {
    let a = (i * pi * 2) / 13,
      r = 1.16,
      h = 0.37 + rand() * 1.03
    let m = cyl(
      island,
      pick(['#465569', '#516778', '#30495c', '#354057']),
      r * sin(a),
      h / 2,
      r * 0.85 * cos(a),
      0.36,
      0.69,
      h,
      5,
    )
    m.rotation.y = a
    ball(island, '#628052', r * sin(a), h, r * 0.85 * cos(a), 0.43, 0.133, 0.37, true)
  }
  cyl(island, '#36576b', 0, 0.8, 0, 1.13, 1.65, 1.6, 10)
  cyl(island, '#759650', 0, 1.63, 0, 1.1, 1.19, 0.15, 10)
  bind(island)
  const tower = group(island, 0, 1.7, 0, 'light')
  for (let i = 0; i < 5; i++)
    cyl(
      tower,
      i % 2 ? '#cc3529' : '#fff2d9',
      0,
      0.29 + i * 0.58,
      0,
      0.691 - 0.059 * (i + 1),
      0.691 - 0.059 * i,
      0.58,
      20,
    )
  for (let i of [0, 1, 2, 3]) {
    let w = group(tower)
    w.rotation.y = (i * pi) / 2 + 0.32
    for (let j of [1, 2]) {
      let z = 0.69 - j * 0.114
      box(w, navy, 0, 0.13 + j * 1.14, z, 0.178, 0.283, 0.06)
      box(w, '#60949a', 0, 0.15 + j * 1.14, z + 0.038, 0.106, 0.176, 0.01)
      box(w, cream, 0, j * 1.14, z + 0.04, 0.226, 0.041, 0.114)
    }
    box(w, wood, 0, 0.27, 0.659, 0.33, 0.54, 0.073)
    ball(w, gold, 0.11, 0.25, 0.71, 0.026)
    bind(w)
  }
  for (let y of [2.89, 3.01, 3.32]) cyl(tower, navy, 0, y, 0, 0.72, 0.67, y === 3.32 ? 0.034 : 0.09, 24)
  cyl(tower, '#e9c482', 0, 3.317, 0, 0.63, 0.63, 0.04, 24)
  for (let i = 0; i < 16; i++) {
    let a = (i * pi) / 8
    cyl(tower, navy, 0.65 * cos(a), 3.17, 0.65 * sin(a), 0.019, 0.019, 0.31, 6)
  }
  cyl(tower, navy, 0, 3.39, 0, 0.48, 0.48, 0.135)
  cyl(tower, '#1c455a', 0, 3.72, 0, 0.421, 0.421, 0.56, 12)
  for (let i = 0; i < 8; i++) {
    let a = (i * pi) / 4
    cyl(tower, cream, 0.437 * cos(a), 3.7, 0.437 * sin(a), 0.027, 0.027, 0.62, 6)
  }
  cyl(tower, navy, 0, 4, 0, 0.597, 0.596, 0.094)
  cyl(tower, '#bd3026', 0, 4.26, 0, 0.067, 0.64, 0.475, 12)
  ball(tower, gold, 0, 4.51, 0, 0.099)
  cyl(tower, navy, 0, 4.77, 0, 0.018, 0.027, 0.5)
  cut(
    tower,
    red,
    [
      [0, 0],
      [0.65, 0.04],
      [0.5, -0.09],
      [0.65, -0.22],
      [0, -0.26],
    ],
    0.035,
    0,
    5,
    0,
  )
  bind(tower)
  tower.scale.y = 0.884
  const shine = glow(tower, 0, 3.73, 0.45, 3.9, '#ffbb30', 1)
  const glass = cyl(tower, lit('#ffe58a'), 0, 3.71, 0, 0.427, 0.427, 0.53, 12)
  return [shine, glass]
}
export function island(land) {
  const bg = group(land)
  const sun = group(land, -1.83, 3.84, -4.06, 'sun')
  const sunset = texture(512, 512, (c) => {
    let g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#ffef99')
    g.addColorStop(0.58, '#ffb04d')
    g.addColorStop(1, '#f06e48')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  })
  cyl(sun, '#ffc952', 0, 0, 0, 1.45, 1.45, 0.088, 72).rotation.x = pi / 2
  mesh(sun, new T.CircleGeometry(1.45, 72), new T.MeshBasicMaterial({ map: sunset }), 0, 0, 0.051)
  mesh(
    sun,
    new T.CircleGeometry(1.45, 72),
    new T.MeshBasicMaterial({ map: sunset }),
    0,
    0,
    -0.051,
  ).rotation.y = pi
  const shine = glow(sun, 0, 0, -1.85, 8.5, '#ff9832', 0.43)
  for (let j = 0; j < 53; j++) {
    let a = (j * 2 * pi) / 53,
      r = 1.62 + rand() * 0.44
    rod(
      sun,
      lit('#ffcd75'),
      [1.53 * sin(a), 1.53 * cos(a), 0],
      [r * sin(a), r * cos(a), 0],
      0.008,
      0.003,
      4,
    )
  }
  for (let i of [-1, 1]) rod(sun, '#c97d48', [0.53 * i, -3.82, -0.27], [0.53 * i, -0.86, -0.07], 0.054)
  const clouds = [
    [-3.33, 4.41, 1.03],
    [-0.35, 3.83, 0.72],
    [1.37, 5.3, 0.62],
    [-6.02, 3.67, 0.64],
  ].map(([x, y, s]) => {
    const c = group(land, x, y, -3.78, 'cloud')
    let pts = [[-1.45, 0]]
    for (let j = -60; j <= 60; j++) {
      let x = j / 44
      pts.push([
        x,
        Math.max(
          ...[
            [-0.82, 0.44],
            [-0.214, 0.584],
            [0.395, 0.422],
            [0.91, 0.294],
          ].map(([a, r]) => Math.sqrt(Math.max(0, r * r - (x - a) ** 2)) * 0.84),
        ),
      ])
    }
    pts.push([1.58, 0], [0.85, -0.043], [-1, -0.043])
    cut(c, '#ffdea8', pts, 0.055)
    box(c, '#ffbf80', -0.09, -0.14, 0, 1.85, 0.038, 0.052)
    c.scale.setScalar(s)
    return [c, x]
  })
  for (let [x, z, w, h, c] of [
    [2.7, -3.71, 4.5, 5.22, '#46687a'],
    [-3.9, -3.62, 3.5, 3.62, '#547886'],
    [-0.95, -3.32, 4.88, 3.68, '#38717b'],
    [4.97, -2.95, 2.5, 4.13, '#285361'],
    [-2.87, -2.84, 3.49, 2.98, '#267075'],
    [0.56, -2.39, 3.72, 2.83, '#1b575d'],
    [-4.73, -2.15, 2.54, 1.8, '#31857b'],
  ])
    hills(bg, x, z, w, h, c)
  bind(bg)
  const [light, glass] = tower(land)
  const sea = group(land, 0, 0, 0, 'sea')
  const waves = []
  for (let j = 0; j < 8; j++) {
    let w = 2.45 - j * 0.056
    const row = group(sea, -4.84 - j * 0.024, 0.08, -1.1 + j * 0.68)
    const pts = [[-w, 0]]
    for (let k = 0; k <= 72; k++)
      pts.push([
        w * (k / 36 - 1),
        (0.42 + 0.16 * sin((k * pi) / 6) + 0.034 * cos((k * pi) / 3)) *
          (0.4 + 0.6 * sin((pi * k) / 72)) *
          (1 - j * 0.06),
      ])
    pts.push([w, 0])
    cut(row, ['#125f76', '#30969a', '#226985', '#4caeab'][j % 4], pts, 0.073)
    for (let k = 2; k < 70; k += 12)
      cord(
        row,
        '#fff0cc',
        pts.slice(k, k + 5).map(([x, y]) => [x, y, 0.04]),
        0.018,
      )
    box(row, '#227689', 0, 0.009, -0.34, 2 * w, 0.039, 0.68)
    waves.push(bind(row))
  }
  const ripple = ring(sea, '#ffefcb', -5, 0.42, 2, 0.41, 0.027)
  ripple.rotation.x = pi / 2
  const pebble = ball(sea, '#495467', -4, 0, 0, 0.135, 0.104, 0.113, true)
  const gulls = [
    [-3.8, 4.05, -2.48, 0.8],
    [-2.47, 4.7, -3.01, 0.56],
    [-1.36, 4.35, -2.78, 0.44],
  ].map(([x, y, z, s]) => {
    let o = group(land, x, y, z, 'gull')
    o.scale.setScalar(s)
    ball(o, cream, 0, 0, 0, 0.145, 0.085, 0.27)
    const wings = [-1, 1].map((side) => {
      const w = group(o)
      w.scale.x = side
      cut(
        w,
        cream,
        [
          [0, 0],
          [0.18, 0.185],
          [0.49, 0.29],
          [0.84, 0.22],
          [0.58, 0.21],
          [0.33, 0.111],
          [0.12, -0.035],
        ],
        0.065,
      )
      return w
    })
    return { o, x, y, z, wings }
  })
  return (t, b, age, f, intro) => {
    let flash = 1 - smooth((intro - 1.5) / 0.54)
    light.material.opacity = flash * (0.62 + 0.43 * cos(intro * 9))
    glass.visible = flash > 0.18 && cos(intro * 9) > -0.67
    let spread = pulse(Math.min(age('sun'), age('cloud')) / 3)
    shine.material.opacity = 0.45 + 0.38 * spread
    clouds.forEach(
      ([c, x], j) => (c.position.x = x + 0.25 * sin(t * 0.33 + j) + (j % 2 ? 1 : -1) * spread),
    )
    waves.forEach((w, i) => {
      w.position.x = -4.84 - i * 0.024 + 0.117 * sin(t * 1.22 + i)
      w.scale.y = 1 + 0.14 * sin(t * 2 + i) + pulse((age('sea') - 0.1 * i) / 0.8) * 0.53
    })
    let a = age('rock')
    pebble.visible = a < 0.81
    if (pebble.visible) pebble.position.set(-4.02 + a * 0.8, 1.5 - 1.8 * a * a, -0.84 + a * 2.39)
    let u = Math.min(age('sea'), a - 0.8)
    ripple.visible = u >= 0 && u < 1.3
    if (ripple.visible) {
      ripple.position.set(a < 2.14 ? -3.39 : -5, 0.46, a < 2.14 ? 1.11 : 2)
      ripple.scale.setScalar(0.2 + u * 1.8)
    }
    gulls.forEach(({ o, x, y, z, wings }, j) => {
      let dive = pulse((age('gull') - 0.28 * j) / 3.4)
      o.position.set(
        x + 0.48 * sin(0.56 * t + j) + dive * sin(2 * age('gull')),
        y + 0.175 * sin(0.9 * t + j) - (y - 0.99) * dive,
        z + 4.73 * dive,
      )
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.17 + 0.32 * dive) * sin(t * 4.7 + j)))
    })
  }
}
