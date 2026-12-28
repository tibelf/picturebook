// Non-musical foley. All sources are local and start on the first gesture.
let ctx,
  master,
  noise,
  fx,
  muted = false
document.addEventListener('visibilitychange', () => {
  if (document.hidden) ctx?.suspend()
  else if (ctx?.state === 'suspended') ctx.resume()
})
export function unlock() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    master.gain.value = muted ? 0 : 0.72
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    for (const [hz, amp, rate] of [
      [460, 0.133, 0.17],
      [175, 0.143, 0.09],
      [1600, 0.019, 0.212],
    ]) {
      const n = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        g = ctx.createGain()
      n.buffer = noise
      n.loop = true
      f.type = 'lowpass'
      f.frequency.value = hz
      g.gain.value = amp
      n.connect(f).connect(g).connect(master)
      const lfo = ctx.createOscillator(),
        depth = ctx.createGain()
      lfo.frequency.value = rate
      depth.gain.value = amp * 0.79
      lfo.connect(depth).connect(g.gain)
      lfo.start()
      n.start(0, Math.random() * 2)
    }
    clearAudio()
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function clearAudio() {
  if (!ctx) return
  fx?.disconnect()
  fx = ctx.createGain()
  fx.connect(master)
}
export function mute() {
  muted = !muted
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.02)
}
function sound(freq, end, amp, len, delay = 0, type = 'sine', attack = 0.008) {
  const start = ctx.currentTime + delay,
    g = ctx.createGain(),
    h = type === 'noise'
  let src = h ? ctx.createBufferSource() : ctx.createOscillator(),
    f = h ? ctx.createBiquadFilter() : src
  if (h) {
    src.buffer = noise
    src.loop = true
    f.type = 'bandpass'
    f.Q.value = 0.78
    src.connect(f)
  } else src.type = type
  f.frequency.setValueAtTime(freq, start)
  f.frequency.exponentialRampToValueAtTime(end, start + len)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.linearRampToValueAtTime(amp, start + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, start + len)
  f.connect(g).connect(fx)
  src.start(start)
  src.stop(start + len + 0.01)
}
export function effect(id) {
  if (!ctx) return
  switch (id) {
    case 'strike':
      for (let [k, a, d] of [
        [1, 0.147, 2.84],
        [1.007, 0.048, 2.15],
        [2.411, 0.066, 1.56],
        [3.91, 0.033, 0.79],
        [5.29, 0.022, 0.41],
      ]) {
        sound(762 * k, 760 * k, a, d)
        sound(762 * k, 760 * k, a * 0.22, d * 0.68, 0.342)
      }
      sound(2300, 760, 0.161, 0.077, 0, 'noise')
      break
    case 'gear':
      for (let j = 0; j < 11; j++) sound(430 - j * 12, 117, 0.112, 0.143, j * 0.071, 'noise')
      break
    case 'panel':
    case 'gate':
    case 'mail':
    case 'house':
      sound(194, 63, 0.182, 0.256)
      sound(513, 168, 0.14, 0.37, 0, 'noise')
      break
    case 'gull':
    case 'wren':
    case 'fly':
      for (let i = 0; i < 6; i++) sound(700, 200, 0.072, 0.234, i * 0.14, 'noise', 0.068)
      if (id !== 'fly') {
        sound(1511, 2304, 0.04, 0.175, 0.071)
        sound(2251, 1448, 0.037, 0.284, 0.19)
      }
      break
    case 'sea':
    case 'splash':
    case 'cloud':
    case 'sun':
    case 'light':
      sound(id === 'splash' ? 1890 : 640, 197, 0.186, 2.4, 0, 'noise', 0.356)
      break
    case 'step':
      sound(270, 107, 0.074, 0.12, 0, 'noise')
      break
    case 'mushroom':
      sound(306, 814, 0.054, 0.15)
      break
    default:
      sound(1852, 385, 0.048, 0.648, 0, 'noise', 0.071)
  }
}
