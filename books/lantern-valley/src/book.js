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
  smooth,
} from './paper.js'
export function book(scene) {
  const base = group(scene),
    land = group(scene)
  const paper = texture(1536, 960, (c, w, h) => {
    c.fillStyle = '#ffe7b5'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90000; i++) {
      c.fillStyle = 'rgba(122,63,28,' + rand() * 0.13 + ')'
      c.fillRect(rand() * w, rand() * h, rand() * 5, 1.5)
    }
    const col = c.createLinearGradient(0, 0, w, 0)
    ;[
      [0, '#78341575'],
      [0.03, '#8b421621'],
      [0.15, '#fff7da99'],
      [0.66, '#ffefcf88'],
      [0.96, '#eca86226'],
      [1, '#65351a45'],
    ].forEach(([a, b]) => col.addColorStop(a, b))
    c.fillStyle = col
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#ac672e'
    for (const d of [28, 36]) {
      c.lineWidth = d == 28 ? 3 : 1.5
      c.strokeRect(0, d, w - d, h - d * 2)
    }
    for (let i of [1, -1]) {
      c.save()
      c.translate(w - 47, i == 1 ? 47 : h - 47)
      c.scale(-1, i)
      c.fillStyle = '#ac672e'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(95, 0)
      c.quadraticCurveTo(6, 7, 0, 95)
      c.fill()
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.ellipse(24 + j * 15, 36 - j * 11, 4, 11, 0.3 + j * 0.35, 0, 2 * pi)
        c.fill()
      }
      c.restore()
    }
  })
  const pageMat = new T.MeshStandardMaterial({ map: paper, side: T.DoubleSide })
  for (let s of [-1, 1]) {
    let side = group(base)
    side.scale.x = s
    box(side, '#482331', 3.98, -0.47, 0, 7.99, 0.19, 9.82)
    box(side, '#903533', 3.98, -0.385, 0, 7.99, 0.084, 9.82)
    box(side, gold, 3.98, -0.43, 4.919, 7.95, 0.026, 0.015)
    for (let j = 0; j < 8; j++) {
      let g = new T.BoxGeometry(7.77 - j * 0.009, 0.05, 9.51 - j * 0.02, 48, 1, 1),
        pos = g.attributes.position
      for (let k = 0; k < pos.count; k++) {
        let x = pos.getX(k) + 3.89
        pos.setXYZ(
          k,
          x,
          pos.getY(k) -
            0.317 +
            j * 0.045 -
            (0.12 + 0.015 * j) * Math.exp(-x * 4) -
            0.098 * (x / 7.8) ** 6,
          pos.getZ(k),
        )
      }
      g.computeVertexNormals()
      mesh(side, g, j == 7 ? pageMat : ['#dbad70', '#ffe5ac', '#f6cb8f'][j % 3])
    }
    bind(side)
  }
  cyl(base, '#612835', 0, -0.39, 0, 0.24, 0.24, 9.8, 24).rotation.x = pi / 2
  const ribbon = group(base, 5.26, 0, 4.21, 'ribbon')
  const shape = [
    [0, 0, 0.1],
    [0.42, 0, 0.07],
    [0.71, 0.01, 0.022],
    [0.79, 0.02, -0.05],
    [0.827, 0.032, -0.16],
    [0.91, 0.07, -0.7],
    [0.964, 0.08, -0.85],
  ]
  for (const edge of [0, -1, 1]) {
    const coords = [],
      width = edge ? 0.009 : 0.233
    const path = shape.flatMap(([z, x, y], i) =>
      [-1, 1].map((k) => [
        x + k * width + edge * 0.191,
        y + (i < 4 && edge ? 0.014 : 0),
        z + (edge ? 0.014 : 0),
      ]),
    )
    for (let j = 0; j < path.length - 2; j++)
      coords.push(...path[j + (j % 2)], ...path[j + 1 - (j % 2)], ...path[j + 2])
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        coords.filter((_, i) => i % 3 !== 2),
        2,
      ),
    )
    g.computeVertexNormals()
    mesh(ribbon, g, edge ? '#f1a242' : '#c92124')
  }
  cut(
    ribbon,
    '#cb2029',
    [
      [-0.232, 0],
      [0.232, 0],
      [0.232, -0.25],
      [0, -0.1],
      [-0.232, -0.25],
    ],
    0.021,
    0.08,
    -0.836,
    0.964,
  ).rotation.x = -0.33
  const shade = texture(512, 512, (c) => {
    c.filter = 'blur(21px)'
    c.fillRect(48, 50, 416, 416)
  })
  let shadow = mesh(
    scene,
    new T.PlaneGeometry(21, 13.8),
    new T.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.78, depthWrite: false }),
    0.08,
    -0.69,
    0.1,
  )
  shadow.castShadow = false
  shadow.rotation.x = -pi / 2
  return { land, ribbon }
}
