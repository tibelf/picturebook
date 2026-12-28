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
  clamp,
} from './paper.js'
const orange = '#f56621',
  rust = '#ba3517',
  choc = '#45232a',
  teal = '#007e80',
  white = '#ffefd3',
  black = '#201927'
const sides = [-1, 1]
function eye(p, x, y, z, size) {
  const e = group(p, x, y, z)
  e.scale.setScalar(size)
  ball(e, black, 0, 0, 0, 1, 1.3, 0.67)
  ball(e, lit('#ffffff'), -0.26, 0.54, 0.52, 0.307)
  ball(e, lit('#fff1ba'), 0.37, -0.33, 0.55, 0.122)
  return bind(e)
}
function link(m, a, b) {
  m.position.copy(a).lerp(b, 0.5)
  m.scale.y = a.distanceTo(b)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
}
function fox(land) {
  const root = group(land, 0, 0, 0, 'pip'),
    body = group(root),
    head = group(body, 0, 1.49, 0)
  ball(body, orange, 0, 0.81, 0, 0.387, 0.595, 0.35)
  ball(body, white, 0, 0.82, 0.2, 0.283, 0.481, 0.185)
  const tail = group(body, -0.23, 0.55, -0.16)
  const path = [
    [-0.08, 0, 0, 0.14],
    [-0.49, 0.035, -0.08, 0.318],
    [-0.935, 0.22, -0.23, 0.39],
    [-1.175, 0.425, -0.308, 0.332],
    [-1.441, 0.71, -0.32, 0.18],
    [-1.54, 1.03, -0.28, 0.02],
  ]
  path.slice(1).forEach(([x, y, z, r], i) => {
    let [a, b, c, d] = path[i]
    rod(tail, i < 3 ? orange : white, [a, b, c], [x, y, z], d, r, 14)
    if (i < 4) ball(tail, i < 3 ? orange : white, x, y, z, r, r * 0.94, r)
  })
  bind(tail)
  const feet = sides.map((s) => {
    const f = group(root, s * 0.19, 0.48, 0)
    cyl(f, orange, 0, -0.108, 0, 0.164, 0.112, 0.32)
    cyl(f, choc, 0, -0.321, 0, 0.109, 0.12, 0.214)
    ball(f, choc, 0, -0.384, 0.06, 0.139, 0.106, 0.2)
    return bind(f)
  })
  const arm = cyl(body, orange, 0, 0, 0, 0.117, 0.125, 1),
    wrist = cyl(body, choc, 0, 0, 0, 0.107, 0.114, 1),
    paw = ball(body, choc, 0, 0, 0, 0.133)
  const other = group(body, -0.303, 0.99, 0.071)
  rod(other, orange, [0, 0, 0], [-0.105, -0.281, 0.114], 0.124, 0.097)
  ball(other, choc, -0.092, -0.312, 0.138, 0.11, 0.164, 0.107)
  ball(body, teal, 0, 1.157, 0, 0.485, 0.155, 0.445)
  ball(body, '#076269', 0, 1.075, 0, 0.435, 0.105, 0.412)
  cut(
    body,
    teal,
    [
      [-0.1, 1.21],
      [-0.69, 1.08],
      [-1.02, 1.2],
      [-0.94, 0.94],
      [-0.61, 0.86],
    ],
    0.059,
    0,
    0,
    0.012,
  )
  ball(body, gold, -0.22, 1.12, 0.399, 0.07)
  ball(head, orange, 0, 0.135, 0, 0.675, 0.592, 0.536)
  const ears = [],
    eyes = []
  for (let s of sides) {
    let ear = group(head, 0.4 * s, 0.451, -0.074)
    ear.rotation.z = -0.25 * s
    cut(
      ear,
      choc,
      [
        [-0.264, 0],
        [0.24, 0],
        [0.15, 0.38],
        [0.04, 0.748],
        [-0.1, 0.492],
      ],
      0.171,
      0,
      0,
      0,
      0.028,
    )
    cut(
      ear,
      orange,
      [
        [-0.279, -0.038],
        [0.255, -0.038],
        [0.171, 0.374],
        [0.037, 0.66],
        [-0.199, 0.352],
      ],
      0.126,
      0,
      0,
      0.059,
    )
    cut(
      ear,
      '#f99869',
      [
        [-0.177, 0.053],
        [0.161, 0.068],
        [0.046, 0.498],
      ],
      0.031,
      0,
      0,
      0.122,
    )
    ears.push(bind(ear))
    let cheek = group(head)
    cheek.scale.x = s
    cut(
      cheek,
      orange,
      [
        [0.4, 0.36],
        [0.61, 0.27],
        [0.776, 0.035],
        [0.676, 0.034],
        [0.816, -0.066],
        [0.4, -0.26],
      ],
      0.26,
      0,
      0,
      0,
      0.02,
    )
    let lip = ball(cheek, white, 0.295, -0.083, 0.297, 0.379, 0.207, 0.196)
    lip.rotation.z = 0.31
    cut(
      cheek,
      white,
      [
        [0.275, -0.222],
        [0.777, 0.022],
        [0.68, -0.117],
        [0.747, -0.108],
        [0.38, -0.268],
      ],
      0.12,
      0,
      0,
      0.161,
    )
    const e = eye(head, 0.307 * s, 0.231, 0.477, 0.087)
    e.rotation.y = s * 0.37
    eyes.push(e)
    let brow = ball(cheek, choc, 0.302, 0.393, 0.41, 0.089, 0.026, 0.031)
    brow.rotation.z = -0.21
    ball(cheek, '#e88153', 0.452, 0.02, 0.485, 0.096, 0.037, 0.022)
    bind(cheek)
  }
  ball(head, white, 0, -0.057, 0.462, 0.316, 0.22, 0.245)
  ball(head, black, 0, 0.039, 0.691, 0.129, 0.084, 0.083)
  ball(head, '#fff2bd', -0.041, 0.073, 0.756, 0.025, 0.012, 0.013)
  cord(
    head,
    choc,
    [
      [-0.125, -0.076, 0.669],
      [0, -0.115, 0.702],
      [0.125, -0.076, 0.669],
    ],
    0.013,
  )
  for (let j = 0; j < 3; j++)
    cut(
      head,
      orange,
      [
        [-0.18, 0],
        [0.07, 0.205],
        [0.17, -0.069],
      ],
      0.104,
      0.084 * j - 0.12,
      0.55,
      0.143,
    )
  bind(head)
  const rope = land.getObjectByName('rope')
  return (t, b, age, f, start, dt) => {
    const hit = age('bell'),
      pull = smooth(hit / 0.59) * (1 - smooth((hit - 1.25) / 0.56))
    const push = pulse(age('gate') / 1.75) * (1 - pull)
    const walk = smooth(start / 3.55),
      moving = pulse(walk),
      curious = pulse(age('pip') / 2.1)
    const look = pulse(age('light') / 2.16) + 0.72 * pulse((((start + 1) % 13) - 7) / 2.85)
    const step = walk * 10 * pi
    root.position.set(
      -0.251 - 1.86 * (1 - walk) + 0.526 * pull + 2.278 * push,
      0.184 + 0.047 * Math.abs(sin(step)) * moving + 0.083 * pull,
      1.82 - 0.96 * (1 - walk) - 0.369 * push,
    )
    root.rotation.y = 0.465 + 0.84 * (1 - walk) + 0.67 * pull + 1.9 * push - 1.21 * look
    feet.forEach((foot, i) => {
      foot.rotation.x =
        (i ? 1 : -1) * 0.64 * sin(step) * moving + 0.32 * sin(push * 10) * push * (i ? 1 : -1)
    })
    body.position.y = 0.016 * sin(t * 3)
    tail.rotation.z = 0.14 * sin(t * 1.85) + 0.09 * sin(t * 3.54)
    tail.rotation.y = -0.15 + 0.2 * sin(t * 1.72)
    ears.forEach((e, i) => {
      e.rotation.x = 0.18 * pulse(((t + i * 0.3) % 3.3) / 0.39) - 0.36 * look
    })
    eyes.forEach((e) => (e.scale.y = 0.087 * (1 - 0.948 * pulse((t % 3.44) / 0.2))))
    const watching = b > 2 ? 1 : 0
    head.rotation.order = 'YXZ'
    const track = pulse(age('wren') / 3.5)
    head.rotation.y =
      0.19 +
      0.22 * sin(t * 0.85) -
      0.87 * curious -
      0.88 * look +
      0.11 * pull +
      watching * (0.375 + 0.327 * f[1] - 0.21 * f[0]) -
      track * 0.69

    ears.forEach((e) => (e.rotation.z = -Math.sign(e.position.x) * (0.25 + 0.48 * look)))
    head.rotation.x = -0.19 - 0.065 * sin(t * 2.1) - 0.164 * watching - 0.22 * pulse(age('wren') / 3)
    head.rotation.z = 0.044 * sin(t * 1.39) + 0.25 * curious
    other.rotation.x = 0.15 * sin(t * 2.32) - 0.6 * moving
    let shoulder = V(0.32, 0.937, 0.112),
      rest = V(0.433, 0.605, 0.277)
    rest.y += 0.133 * pulse((start - 3.67) / 1.36)
    if (pull > 0) rest.lerp(body.worldToLocal(rope.localToWorld(V(0, -0.652, 0))), pull)
    if (push > 0) rest.lerp(body.worldToLocal(land.localToWorld(V(2.166, 1.09, 0.803))), push)
    let elbow = shoulder.clone().lerp(rest, 0.59)
    elbow.y -= 0.069
    link(arm, shoulder, elbow)
    link(wrist, elbow, rest)
    paw.position.copy(rest)
  }
}
export function actors(land) {
  const pip = fox(land),
    bird = wren(land)
  return (...a) => {
    bird(...a)
    pip(...a)
  }
}
function wren(land) {
  const bird = group(land, 0, 0, 0, 'wren'),
    plum = '#934625'
  const body = group(bird, 0, 0.431, 0)
  rod(body, plum, [0, 0.03, -0.2], [0, 0.31, -0.871], 0.131, 0.071)
  ball(body, plum, 0, 0, 0, 0.382, 0.411, 0.376)
  ball(body, '#ffe3a0', 0, -0.024, 0.17, 0.337, 0.336, 0.291)
  for (let s of sides) {
    cyl(bird, '#dc8038', 0.12 * s, 0.129, 0, 0.033, 0.036, 0.233)
    ball(bird, '#f5a338', 0.12 * s, 0.048, 0.033, 0.074, 0.055, 0.157)
  }
  const head = group(body, 0, 0.451, 0.052)
  ball(head, '#ac542b', 0, 0, 0, 0.394, 0.355, 0.372)
  for (let s of sides) {
    ball(head, '#ffdc96', s * 0.174, -0.027, 0.259, 0.195, 0.192, 0.103)
    eye(head, s * 0.188, 0.003, 0.345, 0.072)
  }
  rod(head, '#ffb335', [0, -0.086, 0.35], [0, -0.107, 0.61], 0.115, 0.004)
  const hat = group(head, 0, 0.29, 0)
  hat.rotation.z = 0.165
  cyl(hat, navy, 0, 0.069, 0, 0.421, 0.333, 0.155)
  cyl(hat, '#195668', 0, 0.16, 0, 0.31, 0.414, 0.065)
  cyl(hat, gold, 0, 0, 0, 0.344, 0.335, 0.05)
  ball(hat, navy, 0, -0.012, 0.316, 0.28, 0.036, 0.193)
  ball(hat, gold, 0, 0.092, 0.38, 0.069, 0.069, 0.028)
  bind(hat)
  bind(head)
  const wings = sides.map((s) => {
    let w = group(body, 0.283 * s, 0.163, 0)
    w.scale.x = s
    for (let j = 0; j < 4; j++) {
      let feather = ball(
        w,
        j % 2 ? '#6c3528' : '#824025',
        0.405 - 0.059 * j,
        0,
        -0.105 * j,
        0.445 - 0.029 * j,
        0.057,
        0.085,
      )
      feather.rotation.y = j * 0.12
    }
    ball(w, '#b56832', 0.19, 0.021, -0.066, 0.251, 0.082, 0.222)
    return bind(w)
  })
  const bag = group(body, 0.219, -0.216, 0.345, 'bag')
  cord(
    bag,
    wood,
    [
      [-0.465, 0.468, -0.175],
      [-0.33, 0.24, 0.064],
      [0, 0.02, 0.027],
    ],
    0.037,
  )
  box(bag, wood, 0, 0, 0, 0.434, 0.315, 0.162)
  box(bag, '#cb7026', 0, 0.076, 0.096, 0.433, 0.18, 0.05)
  ball(bag, gold, 0, 0.024, 0.133, 0.044)
  const paper = box(bag, cream, 0.021, 0.177, 0, 0.31, 0.108, 0.028)
  bind(body)
  const perch = V(3.83, 4.126, 0.676),
    cabin = V(5.46, 2.17, 1.59),
    side = V(0.91, 3.098, 1.312)
  let prev = perch.clone()
  return (t, b, age, f, start, dt) => {
    let hit = age('bell'),
      a = age('wren'),
      mail = age('mail'),
      gaze = pulse(age('house') / 3),
      tidy = pulse(age('bag') / 1.9)
    let fly = smooth((start - 0.67) / 2.28)
    let pos = cabin.clone().lerp(perch, fly)
    pos.y += 0.77 * pulse(fly)
    if (a < 6.6) {
      let circle = smooth(a / 3.38),
        ang = circle * 2 * pi
      pos.copy(perch).lerp(side, circle)
      pos.x += 1.66 * sin(ang) - 2.06 * pulse(circle)
      pos.z += 2.3 * pulse(circle)
      pos.y += 0.57 * sin(ang) - 0.53 * pulse(circle)
      pos.lerp(perch, smooth((a - 5) / 1.6))
      pos.y += 0.69 * pulse((a - 5) / 1.6)
    }
    let deliver = smooth(mail / 1.32) * (1 - smooth((mail - 2.131) / 1.53))
    pos.lerp(V(4.071, 1.242, 3.38), deliver)
    pos.z += 0.83 * pulse(deliver)
    let jump = pulse((hit - 0.85) / 3.8)
    pos.x -= 2.41 * jump
    pos.y += 1.01 * jump
    pos.z += 1.05 * jump
    let diff = pos.clone().sub(prev),
      speed = clamp(diff.length() / Math.max(dt, 0.001))
    if (start < 0.1) speed = 0
    prev.copy(pos)
    bird.position.copy(pos)
    let yaw = -1.024 + 0.17 * sin(t * 1.56) + gaze * 1.971
    if (speed > 0.33) yaw = Math.atan2(diff.x, diff.z)
    if (deliver > 0.88) yaw = 2.23
    bird.rotation.y += Math.atan2(sin(yaw - bird.rotation.y), cos(yaw - bird.rotation.y)) * clamp(9 * dt)
    body.rotation.x = 0.086 + 0.04 * sin(t * 3.41) + tidy * 0.48 + deliver * 0.51
    head.rotation.y = 0.162 * sin(t * 1.37) + 0.287 * (f[1] - f[0]) + gaze * 0.58 + tidy * 0.85
    head.rotation.x = 0.166 + 0.47 * (f[0] + f[1]) + 0.43 * tidy
    head.rotation.z = 0.15 * sin(t * 1.89)
    bag.rotation.z = 0.12 + 0.16 * sin(t * 6) * speed + 0.22 * tidy
    paper.position.y = 0.181 - 0.12 * tidy
    wings.forEach((w, i) => {
      w.rotation.z =
        (i ? 1 : -1) * T.MathUtils.lerp(-0.836 + 0.078 * sin(t * 3.11), sin(26 * t) * 0.91, speed)
      w.rotation.y = (i ? 1 : -1) * 1.36 * (1 - speed)
    })
  }
}
