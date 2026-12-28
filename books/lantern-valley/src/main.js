import { T, V, group, box, ball, pi, sin, cos, rand, clamp, smooth, pulse } from './paper.js'
import { book } from './book.js'
import { gate } from './gate.js'
const canvas = document.querySelector('#world'),
  main = document.querySelector('main'),
  caption = document.querySelector('footer')
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(28, 1, 0.1, 110)
scene.add(new T.HemisphereLight(0xfff5ea, 0xf5c7bc, 1.77))
const sun = new T.DirectionalLight(0xffebc3, 2.09)
sun.position.set(-6, 10, 5)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 0.2, far: 36 })
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.012
sun.shadow.bias = -0.00032
scene.add(sun)
const rim = new T.DirectionalLight(0xffb55e, 2.1)
rim.position.set(2, 5, -9)
scene.add(rim)
const { land, ribbon } = book(scene)
import { island } from './island.js'
import { actors } from './actors.js'
import { valley } from './valley.js'
import { post } from './post.js'
const tick = [gate(land), island(land), actors(land), valley(land), post(land)]
const state = { yaw: 0, pitch: 0.435, zoom: 1 }
function resize() {
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(3350000 / w / h)))
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  const el = document.querySelector('#stars'),
    c = el.getContext('2d')
  el.width = w * 2
  el.height = h * 2
  c.scale(2, 2)
  for (let j = 0; j < (w * h) / 1830; j++) {
    let x = rand() * w,
      y = rand() * h,
      r = rand() * 1.25 + 0.22
    c.fillStyle = j % 3 ? '#ffcf7a' : '#fff6df'
    c.globalAlpha = 0.14 + 0.63 * rand()
    c.beginPath()
    c.arc(x, y, r, 0, pi * 2)
    c.fill()
    if (j % 12 === 0) {
      c.fillRect(x - 0.5, y - r * 4, 1, 8 * r)
      c.fillRect(x - r * 3, y - 0.5, 6 * r, 1)
    }
  }
}
resize()
addEventListener('resize', () => {
  resize()
  view()
  renderer.render(scene, camera)
})
import { effect, unlock, mute, clearAudio } from './sound.js'
const quiet = matchMedia('(prefers-reduced-motion: reduce)')
function view() {
  const { yaw, pitch, zoom } = state,
    dist = 32
  const v = Math.max(...focus),
    near = v * (camera.aspect < 0.96 ? 1 : 0)
  const height = Math.max(
    6.86 + 2.56 * Math.abs(sin(yaw)) + 0.82 * Math.max(0, -cos(yaw)) + 0.63 * Math.abs(sin(yaw * 2)),
    (9.6 + 1.04 * Math.abs(sin(yaw * 2))) / camera.aspect,
  )
  camera.fov =
    (360 / pi) *
    Math.atan(
      T.MathUtils.lerp(
        height / zoom,
        Math.min(height / zoom, Math.max(6.8, 3.64 / camera.aspect)),
        near,
      ) / dist,
    )
  const target = V(near * (focus[1] > focus[0] ? 3.48 : 1.975), 1.63 + near * 0.45, near * 0.86)
  camera.position
    .set(sin(yaw) * cos(pitch) * dist, sin(pitch) * dist, cos(yaw) * cos(pitch) * dist)
    .add(target)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
let t = 0,
  start = 0,
  first = -1000,
  events = {},
  focus = [0, 0],
  selected = '',
  current = -1,
  reset = -10,
  restarted = true
const age = (id) => t - (events[id] ?? -100)
function act(id) {
  if (t - reset < 1.78) return
  if (id === 'rope') id = 'bell'
  if (id === 'ribbon') {
    reset = t
    restarted = false
    selected = ''
    clearAudio()
    effect('page')
  } else if (id === 'bell') {
    if (age('bell') < 5.9) return
    start = Math.min(start, t - 3.55)
    if (first < 0) first = t
    events.bell = t
    selected = ''
    for (const key of ['gate', 'wren', 'mail', 'pip', 'light', 'bag']) delete events[key]
  } else if (id === 'Reminder' || id === 'Notes') {
    if (first < 0 || t - first < 4.38) return
    selected = selected === id ? '' : id
  } else if (selected) selected = ''
  else if (id && age(id) > 1.42) {
    if (['wren', 'gate', 'pip', 'light', 'bag', 'house', 'mail'].includes(id) && age('bell') < 4.66)
      return
    if (id === 'mail' || id === 'wren') {
      delete events.mail
      delete events.wren
    }
    if (id === 'gate') start = Math.min(start, t - 3.55)
    events[id] = t
    if (id !== 'gate') effect(id)
  }
}
const ray = new T.Raycaster()
function hit(x, y) {
  const exact = trace(x, y)
  if (camera.aspect >= 0.96 || ['bell', 'rope', 'ribbon', 'Reminder', 'Notes'].includes(exact))
    return exact
  // Probe nearby visible edges only on small touch targets.
  for (let [dx, dy] of [
    [-8, 0],
    [8, 0],
    [0, 8],
    [0, -8],
    [-13, 0],
    [13, 0],
  ]) {
    const candidate = trace(x + dx, y + dy)
    if (['bell', 'rope', 'ribbon'].includes(candidate)) return candidate
  }
  return exact
}
function trace(x, y) {
  ray.setFromCamera({ x: (2 * x) / innerWidth - 1, y: 1 - (2 * y) / innerHeight }, camera)
  for (let { object: o } of ray.intersectObjects(scene.children, true)) {
    let id = '',
      shown = true
    for (; o; o = o.parent) {
      if (!o.visible) shown = false
      if (!id && o.name) id = o.name
    }
    if (shown) return id
  }
  return ''
}
const touches = new Map(),
  zoom = (z) => (state.zoom = T.MathUtils.clamp(z, 0.68, 4))
let down = null,
  pinch = null,
  tap = -500
function gap() {
  let [a, b] = touches.values()
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.onpointerdown = (e) => {
  unlock()
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (touches.size > 1) {
    down = null
    pinch = { gap: gap(), zoom: state.zoom }
    return
  }
  down = { x: e.clientX, y: e.clientY, id: hit(e.clientX, e.clientY), ...state }
}
canvas.onpointermove = (e) => {
  if (!touches.has(e.pointerId)) return
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pinch && touches.size === 2) {
    zoom((gap() / Math.max(1, pinch.gap)) * pinch.zoom)
    return
  }
  if (!down) return
  let dx = e.clientX - down.x,
    dy = e.clientY - down.y
  if (Math.hypot(dx, dy) > 5) down.drag = true
  if (!down.id && down.drag) {
    state.yaw = down.yaw - (dx / innerWidth) * pi * 2
    state.pitch = T.MathUtils.clamp(down.pitch + (dy / innerHeight) * 2, 0.07, 1.43)
  }
  if (down.id === 'ribbon') ribbon.position.z = 4.21 + 0.22 * clamp(dy / 45)
}
function cancel(e) {
  touches.delete(e.pointerId)
  down = pinch = null
  ribbon.position.z = 4.21
}
canvas.onpointerup = (e) => {
  if (down && (!down.drag || down.id === 'ribbon')) {
    if (!down.id && performance.now() - tap < 320) home()
    else act(down.id)
    tap = down.id ? -500 : performance.now()
  }
  cancel(e)
}
canvas.onpointercancel = cancel
addEventListener('blur', () => {
  touches.clear()
  down = pinch = null
  ribbon.position.z = 4.21
})
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(state.zoom * Math.exp(-e.deltaY * 0.001))
}
function home() {
  Object.assign(state, { yaw: 0, pitch: 0.435, zoom: 1 })
  selected = ''
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  unlock()
  switch (e.key) {
    case 'Escape':
    case 'Home':
      home()
      break
    case 'Enter':
    case ' ':
      act('bell')
      break
    case '1':
      act('Reminder')
      break
    case '2':
      act('Notes')
      break
    case 'ArrowRight':
      state.yaw += pi / 4
      break
    case 'ArrowLeft':
      state.yaw -= pi / 4
      break
    case 'ArrowUp':
      state.pitch = Math.min(1.43, state.pitch + 0.154)
      break
    case 'ArrowDown':
      state.pitch = Math.max(0.07, state.pitch - 0.154)
      break
    case '+':
    case '=':
      zoom(state.zoom * 1.2)
      break
    case '-':
      zoom(state.zoom / 1.2)
      break
    case 'm':
      mute()
      break
    case 'r':
      act('ribbon')
      break
    default:
      return
  }
  e.preventDefault()
})
function cues(dt, b) {
  const cue = (a, at, id) => {
    if (a >= at && a - dt < at) effect(id)
  }
  cue(age('bell'), 0.974, 'strike')
  cue(age('bell'), 1, 'fly')
  cue(b, 2.027, 'gear')
  cue(b, 3.29, 'panel')
  cue(b, 4.14, 'panel')
  cue(age('gate'), 0.714, 'gate')
  cue(age('rock'), 0.8, 'splash')
  for (let j = 0; j < 8; j++) cue(t - start, 0.54 + j * 0.332, 'step')
}
let last = performance.now()
function draw(now) {
  const dt = Math.min(0.25, (now - last) * 0.001)
  last = now
  t += dt
  const r = t - reset
  if (!restarted && r >= 0.89) {
    home()
    start = t
    events = {}
    first = -1000
    restarted = true
    focus = [0, 0]
  }
  const fold = quiet.matches ? 0 : smooth(r / 0.87) * (1 - smooth((r - 0.92) / 0.86))
  land.matrixAutoUpdate = false
  land.matrix.set(
    1,
    0,
    0,
    0,
    0,
    1 - 0.998 * fold,
    0,
    0.16 * fold,
    0,
    0.44 * fold,
    1 - 0.56 * fold,
    0,
    0,
    0,
    0,
    1,
  )
  land.matrixWorldNeedsUpdate = true
  land.visible = fold < 0.99
  const b = first < 0 ? -100 : t - first
  cues(dt, b)
  const line = b >= 4.4 ? 4 : b >= 0.69 ? 3 : t - start < 6.6 ? 0 : t - start < 13.4 ? 1 : 2
  if (current !== line) {
    current = line
    caption.replaceChildren(document.querySelectorAll('#story p')[line].cloneNode(true))
  }
  focus = focus.map((q, i) =>
    T.MathUtils.lerp(q, +(selected === ['Reminder', 'Notes'][i]), 1 - Math.exp(-10 * dt)),
  )
  for (let f of tick) f(quiet.matches ? 0 : t, b, age, focus, t - start, dt)
  view()
  renderer.render(scene, camera)
  requestAnimationFrame(draw)
}
draw(last)
main.classList.remove('fallback')
