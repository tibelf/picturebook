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
function envelope(p, s = 1) {
  const letter = group(p)
  letter.scale.setScalar(s)
  box(letter, cream, 0, 0, 0, 0.39, 0.263, 0.024)
  for (let side of [-1, 1]) rod(letter, wood, [side * 0.192, 0.128, 0.019], [0, -0.04, 0.019], 0.008)
  ball(letter, red, 0, -0.044, 0.027, 0.041, 0.041, 0.018)
  box(letter, '#e57b53', 0.112, 0.031, -0.017, 0.101, 0.125, 0.011)
  return bind(letter)
}
export function post(land) {
  const house = group(land, 5.675, 0.141, 0.25, 'house')
  house.rotation.y = -0.21
  cyl(house, wood, 0, 0.97, 0, 0.172, 0.29, 1.94, 9)
  for (let side of [-1, 1]) {
    rod(house, wood, [0, 0.65, 0], [side * 0.668, 1.64, 0], 0.109, 0.097)
  }
  box(house, '#572f2d', 0, 1.61, 0, 1.89, 0.154, 1.47)
  box(house, gold, 0, 1.704, 0, 1.86, 0.048, 1.453)
  cut(
    house,
    '#cb7138',
    [
      [-0.746, 1.73],
      [-0.746, 2.967],
      [0, 3.6],
      [0.746, 2.967],
      [0.746, 1.73],
    ],
    1.105,
  )
  for (let i = 0; i < 10; i++) {
    const h = 1.23 + 0.65 * (1 - Math.abs(i - 4.5) / 5)
    box(house, i % 2 ? '#ed9749' : '#de8640', (i - 4.5) * 0.145, 1.73 + h / 2, 0.57, 0.141, h, 0.057)
  }
  for (let side of [-1, 1]) {
    box(house, '#842e25', side * 0.479, 3.32, 0, 1.46, 0.161, 1.56).rotation.z = -side * 0.71
    for (let j = 0; j < 5; j++) {
      const shingle = box(
        house,
        j % 2 ? '#c93c25' : '#a62e23',
        side * (0.137 + j * 0.197),
        3.729 - j * 0.17,
        0,
        0.32,
        0.114,
        1.56,
      )
      shingle.rotation.z = -side * 0.58
    }
    box(house, wood, side * 0.702, 2.295, 0.61, 0.092, 1.237, 0.092)
  }
  ball(house, gold, 0, 3.86, 0, 0.107)
  ring(house, wood, 0, 3.21, 0.63, 0.135, 0.044)
  ball(house, lit('#ffe79c'), 0, 3.21, 0.615, 0.131, 0.131, 0.036)
  box(house, wood, 0, 2.42, 0.61, 1.06, 1.02, 0.091)
  box(house, lit('#ffcd60'), 0, 2.42, 0.666, 0.91, 0.876, 0.046)
  box(house, wood, 0, 2.42, 0.716, 0.05, 0.899, 0.069)
  box(house, wood, 0, 2.42, 0.716, 0.924, 0.057, 0.069)
  box(house, wood, 0, 1.946, 0.761, 1.29, 0.089, 0.45)
  const shutters = [-1, 1].map((s) => {
    const d = group(house, s * 0.46, 2.42, 0.751)
    box(d, pine, -s * 0.207, 0, 0, 0.432, 0.89, 0.044)
    for (let j of [-1, 1]) box(d, navy, -s * 0.211, 0.328 * j, 0.024, 0.454, 0.088, 0.032)
    ball(d, gold, -s * 0.341, 0, 0.04, 0.047)
    return bind(d)
  })
  glow(house, 0, 2.4, 0.946, 1.76, '#ff9a24', 0.26)
  bind(house)
  const mail = group(land, 4.98, 0.143, 2.335, 'mail')
  mail.rotation.y = -0.32
  cyl(mail, wood, 0, 0.61, 0, 0.072, 0.089, 1.22)
  box(mail, wood, 0, 1.137, 0, 0.742, 0.074, 1.02)
  const profile = [
    [-0.341, 0],
    ...Array.from({ length: 17 }, (_, j) => [
      -0.34 * cos((pi * j) / 16),
      0.339 + 0.34 * sin((pi * j) / 16),
    ]),
    [0.341, 0],
  ]
  cut(mail, '#c93527', profile, 0.896, 0, 1.18, 0)
  cut(mail, dark, profile, 0.014, 0, 1.18, 0.455)
  const lid = group(mail, 0, 1.18, 0.485)
  cut(lid, red, profile, 0.034)
  box(lid, '#ffbf61', 0, 0.415, 0.028, 0.441, 0.065, 0.029)
  const letter = envelope(mail, 1.31)
  let flag = group(mail, 0.369, 1.46, 0)
  rod(flag, gold, [0, 0, 0], [0, 0.604, 0], 0.026)
  box(flag, red, 0.121, 0.558, 0, 0.264, 0.184, 0.06)
  ball(flag, gold, 0, 0, 0, 0.069)
  bind(mail)
  bind(flag)
  bind(lid)
  const line = group(land, 5.968, 0.98, 1.598, 'letter')
  cord(
    line,
    wood,
    [
      [-0.82, 0.55, 0],
      [0, 0.373, 0],
      [0.923, 0.602, 0],
    ],
    0.019,
  )
  cyl(line, wood, 0.921, -0.065, 0, 0.034, 0.054, 1.67)
  const letters = [-0.39, 0.097, 0.569].map((x) => {
    const pivot = group(line, x, 0.386 + 0.271 * x * x, 0)
    const env = envelope(pivot)
    env.position.y = -0.146
    box(pivot, gold, 0, 0, 0.021, 0.05, 0.118, 0.052)
    return pivot
  })
  return (t, b, age, f, start) => {
    let open = pulse(age('house') / 3)
    shutters.forEach((o, j) => (o.rotation.y = (j ? 1 : -1) * (0.35 + 1.86 * open + 0.075 * sin(t * 2))))
    const a = age('mail'),
      out = smooth((a - 0.35) / 0.51) * (1 - smooth((a - 1.71) / 0.535))
    flag.rotation.z = 0.089 * sin(t * 2.15)
    lid.rotation.x = 1.72 * smooth(a / 0.41) * (1 - smooth((a - 2.26) / 0.47))
    letter.position.set(0, 1.372, 0.15 + 0.548 * out)
    letter.rotation.x = 1.47 - 0.48 * out
    letters.forEach((o, j) => {
      o.rotation.x = 0.181 * sin(t * 2.45 + j) + 2 * pi * smooth((age('letter') - 0.196 * j) / 1.54)
    })
  }
}
