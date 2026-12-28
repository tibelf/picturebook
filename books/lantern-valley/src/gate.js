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
  navy,
  gold,
  wood,
  dark,
  pine,
  glow,
  smooth,
  pulse,
} from './paper.js'
const arch = (r, h = 2.38) =>
  Array.from({ length: 41 }, (_, j) => [-cos((j * pi) / 40) * r, h + sin((j * pi) / 40) * r])
function sign(p, name, s) {
  const root = group(p, 0.755 * s, 2.15, 0.375, name)
  const paint = texture(768, 256, (c, w, h) => {
    c.fillStyle = '#ffdea0'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 6
    c.strokeStyle = '#a56b2a'
    c.strokeRect(13, 13, w - 26, h - 26)
    c.fillStyle = '#382027'
    c.font = 'bold 138px Georgia,serif'
    c.textAlign = 'center'
    c.fillText(name, w / 2, 174, w - 67)
  })
  box(root, '#673723', 0, 0, 0, 1.46, 0.61, 0.13)
  box(root, gold, 0, 0, 0.074, 1.446, 0.585, 0.04)
  let label = mesh(
    root,
    new T.PlaneGeometry(1.39, 0.53),
    new T.MeshBasicMaterial({ map: paint }),
    0,
    0,
    0.1,
  )
  root.visible = false
  return root
}
export function gate(land) {
  const g = group(land, 2.73, 0, 0.36, 'gate'),
    frame = group(g)
  cut(frame, '#5b342d', [[-1.78, 0], ...arch(1.78), [1.78, 0]], 0.48)
  for (let i = -7; i < 7; i++) {
    const x = i * 0.22 + 0.11,
      h = 2.38 + Math.sqrt(1.55 ** 2 - x * x)
    box(
      frame,
      ['#91422c', '#a6512d', '#ab5733', '#873d2d'][Math.abs(i) % 4],
      x,
      h / 2,
      0.27,
      0.209,
      h,
      0.11,
    )
    for (let j = 0; j < 3; j++) {
      let a = x + (rand() - 0.5) * 0.17,
        y = 0.3 + rand() * (h - 0.8)
      cord(
        frame,
        '#723329',
        [
          [a, y, 0.326],
          [a + 0.012, y + 0.2, 0.327],
          [a, y + 0.29, 0.326],
        ],
        0.005,
      )
    }
  }
  box(frame, lit('#ffc565'), 0, 1.88, 0.33, 0.016, 3.67, 0.012)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      box(frame, i % 2 ? '#435460' : '#4e5e68', s * 1.75, 0.2 + i * 0.4, 0, 0.49, 0.386, 0.79)
      box(frame, '#687177', s * 1.75, 0.38 + i * 0.4, 0.4, 0.46, 0.023, 0.02)
    }
    for (let y of [0.24, 2.34]) {
      box(frame, navy, s * 1.75, y, 0, 0.67, 0.21, 0.98)
      box(frame, gold, s * 1.75, y + 0.1, 0, 0.65, 0.035, 0.95)
    }
    for (let y of [0.42, 2.8]) {
      const hinge = group(frame, s * 1.46, y, 0.36)
      hinge.scale.x = -s
      cut(
        hinge,
        '#382e31',
        [
          [0, 0.094],
          [0.74, 0.05],
          [0.87, 0.11],
          [1, 0],
          [0.87, -0.11],
          [0.74, -0.05],
          [0, -0.094],
        ],
        0.05,
      )
      for (let j of [0.14, 0.5, 0.84]) ball(hinge, gold, j, 0, 0.043, 0.046)
      bind(hinge)
    }
    for (let y of [1.06, 1.39]) box(frame, '#623527', s * 0.75, y, 0.34, 1.49, 0.08, 0.04)
    // Rear buttresses
    rod(frame, wood, [s * 1.73, 0.02, -1.43], [s * 1.73, 2, -0.24], 0.115)
    box(frame, navy, 1.74 * s, 0.055, -0.82, 0.33, 0.11, 1.58)
  }
  for (let i = 0; i < 19; i++) {
    let a = (pi * (i + 0.5)) / 19
    let stone = box(
      frame,
      ['#53606a', '#62696c', '#485662'][i % 3],
      1.75 * cos(a),
      2.38 + 1.75 * sin(a),
      0,
      0.285,
      0.44,
      0.78,
    )
    stone.rotation.z = a - pi / 2
    ball(frame, gold, 1.78 * cos(a), 2.38 + 1.78 * sin(a), 0.404, 0.045)
  }
  for (const [r, c, d] of [
    [1.505, gold, 0.045],
    [1.98, navy, 0.11],
    [2.084, pine, 0.05],
  ])
    cord(
      frame,
      c,
      arch(r).map(([x, y]) => [x, y, 0.394]),
      d,
    )
  for (let s of [-1, 1]) box(frame, gold, s * 1.51, 1.18, 0.39, 0.067, 2.39, 0.07)
  ring(frame, gold, 0, 3.44, 0.377, 0.304, 0.042)
  ball(frame, navy, 0, 3.44, 0.37, 0.296, 0.296, 0.059)
  cut(
    frame,
    gold,
    Array.from({ length: 16 }, (_, i) => [
      cos((i * pi) / 8) * (i % 2 ? 0.078 : 0.235),
      sin((i * pi) / 8) * (i % 2 ? 0.078 : 0.235),
    ]),
    0.03,
    0,
    3.44,
    0.46,
  )
  bind(frame)
  const signs = [sign(g, 'Reminder', -1), sign(g, 'Notes', 1)]
  const doors = [-1, 1].map((s) => {
    let d = group(g, 0.755 * s, 1.84, 0.355)
    for (let j = -3; j < 4; j++)
      box(d, j % 2 ? '#9e4a2b' : '#a54d2d', j * 0.21, 0.31, 0, 0.206, 0.615, 0.045)
    for (let i of [-1, 1]) ball(d, gold, i * 0.61, 0.06, 0.037, 0.032)
    return bind(d)
  })
  const hook = group(g, -1.72, 2.96, 1.03, 'bell')
  rod(hook, navy, [0, 0, -0.8], [0, 0, 0.26], 0.082)
  rod(hook, gold, [0, -0.45, -0.66], [0, 0, 0.08], 0.04)
  ball(hook, gold, 0, 0, 0.26, 0.126)
  ring(hook, gold, 0, -0.16, 0.14, 0.12, 0.039)
  const bell = group(hook, 0, -0.21, 0.14)
  const pts = [
    [0.035, 0],
    [0.16, -0.035],
    [0.24, -0.12],
    [0.295, -0.43],
    [0.396, -0.565],
    [0.416, -0.63],
    [0.344, -0.63],
    [0.22, -0.47],
    [0.14, -0.165],
    [0, -0.12],
  ]
  mesh(
    bell,
    new T.LatheGeometry(
      pts.map((q) => new T.Vector2(...q)),
      32,
    ),
    gold,
  )
  for (let [y, r] of [
    [-0.17, 0.25],
    [-0.466, 0.318],
    [-0.599, 0.407],
  ])
    ring(bell, '#ffda69', 0, y, 0, r, 0.021).rotation.x = pi / 2
  const clapper = group(bell, 0, -0.31, 0)
  cyl(clapper, dark, 0, -0.177, 0, 0.032, 0.041, 0.36)
  ball(clapper, gold, 0, -0.37, 0, 0.109)
  const rope = group(hook, 0, -0.89, 0.14, 'rope')
  cyl(rope, '#ffd588', 0, -0.285, 0, 0.025, 0.025, 0.57)
  ring(rope, '#ffcc67', 0, -0.655, 0, 0.091, 0.028)
  // A finger inside the pull ring is still pulling the rope.
  const grip = mesh(
    rope,
    new T.CylinderGeometry(0.093, 0.129, 0.84, 8),
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    0,
    -0.481,
    0,
  )
  grip.castShadow = grip.receiveShadow = false
  ball(rope, '#d43723', 0, -0.792, 0, 0.074)
  cyl(rope, '#cc3723', 0, -0.91, 0, 0.042, 0.095, 0.18)
  const glint = glow(bell, -0.19, -0.3, 0.25, 0.63, '#ffc536', 0.44)
  return (t, b, age, focus) => {
    g.rotation.z = 0.012 * sin(age('gate') * 48) * pulse((age('gate') - 0.55) / 0.5)
    const hit = age('bell'),
      yank = pulse((hit - 0.56) / 0.79)
    const swing =
      0.56 * sin((hit - 0.85) * 9) * Math.exp(-Math.max(0, hit - 0.93) * 1.56) * smooth((hit - 0.7) * 6)
    bell.rotation.z = swing
    clapper.rotation.z = -1.6 * swing
    glint.material.opacity = 0.26 + 0.18 * sin(t * 1.84)
    rope.position.x = 0.51 * sin(swing) + 0.33 * sin(swing + clapper.rotation.z)
    rope.position.y = -0.21 - 0.51 * cos(swing) - 0.33 * cos(swing + clapper.rotation.z)
    rope.rotation.z = 0.065 * sin(t * 2.24) - yank * 0.19 + swing * 0.36
    rope.scale.y = 1 + 0.22 * yank
    signs.forEach((d, i) => {
      let q = b - 2.46 - i * 0.85,
        k = smooth(q / 0.8),
        v = focus[i]
      doors[i].rotation.x = -1.54 * k
      d.visible = q > 0.24
      const a = smooth((q - 0.24) / 0.66)
      d.rotation.x = (-pi / 2) * (1 - a) + pulse((q - 0.9) / 0.36) * 0.1
      d.position.set(
        (i ? 1 : -1) * (0.755 + 0.09 * v),
        2.15 + 0.31 * (1 - a) + v * 1.37,
        0.405 + 0.34 * pulse(a) + v * 1.16,
      )
      d.rotation.x -= 0.28 * v
      d.rotation.z = 0.025 * sin(hit * 15) * pulse((hit - 0.9) / 1.5)
      d.scale.setScalar(0.02 + 0.98 * a + 0.64 * v)
    })
  }
}
