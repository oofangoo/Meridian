import { engine } from './engine.js'
import { icon } from './icons.js'
import { Ambience } from './audio.js'
import { MathUtils } from 'three'

const $ = (id) => document.getElementById(id)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const { hypot, atan2, cos, sin, PI, max, min } = Math,
  { clamp, lerp } = MathUtils
const views = [
  ['The Orrery', 2.4, 1.5, 14.45, 3.37, 51],
  ['Water Garden', -3.63, 0.71, 8.62, 2.41, 64],
  ['The Atlas', -4.45, 5.71, 4.64, 4.91, 43],
  ['West Gallery', -5.05, 3.62, -10.5, 4.48, 55],
  ['Upper Vault', 4.47, 11.3, -3.51, 3.66, 58],
]
const labels = ['Golden hour', 'Moonlight', 'Rain']
const canvas = $('world'),
  panel = $('panel'),
  busy = $('busy')
const modes = [...document.querySelectorAll('[data-mode]')]
const preset = (i) => {
  const [, x, y, z, focus, fov] = views[i]
  return { a: atan2(x, z), r: hypot(x, z), y, focus, fov, yaw: 0, pitch: 0 }
}
let current = 0,
  mood = 0,
  playing = false,
  transition = null,
  pose = preset(0),
  app = null
let dirty = true,
  isMuted = true,
  ambience,
  flashTimer,
  last = 0,
  t = 0,
  mechanism = 0,
  speed = 1,
  raf = 0,
  scale = 1,
  lastMotion = 0
let quality = 'auto',
  qualityRes = '',
  manualFrames = 0,
  perfTotal = 0,
  perfSamples = 0,
  paused = false
const keys = new Set(),
  pointers = new Map()
const wake = () => {
  dirty = true
  if (app && !raf && !paused) raf = requestAnimationFrame(frame)
}
function flash(message, ms = 1900) {
  clearTimeout(flashTimer)
  $('status').textContent = message
  $('status').classList.add('show')
  flashTimer = setTimeout(() => $('status').classList.remove('show'), ms)
}
function togglePanel(on = panel.hidden) {
  panel.hidden = !on
  $('adjust').setAttribute('aria-expanded', String(on))
  if (on) $('close').focus({ preventScroll: true })
}
function toggleHud() {
  togglePanel(false)
  const hidden = document.body.classList.toggle('hidden')
  document.querySelector('.interface').inert = hidden
  if (hidden) flash('Double tap to show controls', 1500)
}
function updateTour() {
  $('tour').setAttribute('aria-pressed', String(playing))
  $('tourText').textContent = playing ? 'Pause tour' : 'Play tour'
  icon($('tour').firstElementChild, playing ? 'pause' : 'play')
}
function labelView(i) {
  current = i
  $('number').textContent = '0' + (i + 1)
  $('location').textContent = views[i][0]
  $('bar').style.width = (i + 1) * 20 + '%'
  if (!reduced)
    $('location').animate(
      [
        { opacity: 0.2, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 470 },
    )
}
const angularDiff = (d) => atan2(sin(d), cos(d))
function moveTo(i, duration = 1.62) {
  labelView((i + views.length) % views.length)
  const to = preset(current)
  to.a = pose.a + angularDiff(to.a - pose.a)
  if (!playing && (reduced || app?.software)) {
    pose = to
    transition = null
  } else {
    transition = { from: { ...pose }, to, duration, elapsed: 0 }
  }
  wake()
}
function cancel() {
  if (playing) {
    playing = false
    updateTour()
  }
  transition = null
}
function jump(i) {
  cancel()
  moveTo(i)
}
function tour() {
  if (playing) {
    cancel()
    wake()
    return
  }
  playing = true
  updateTour()
  moveTo(current + 1, 9)
  last = 0
}
function setMode(i) {
  mood = i
  for (const el of modes) el.setAttribute('aria-pressed', String(Number(el.dataset.mode) === mood))
  app?.lighting(mood)
  ambience?.change(i)
  wake()
}
function drive(dt) {
  if (transition) {
    let { from, to, duration } = transition
    transition.elapsed += dt
    let f = min(1, transition.elapsed / duration),
      a = playing ? f * f * (3 - 2 * f) : f * f * f * (10 + f * (6 * f - 15))
    for (let key of Object.keys(from)) pose[key] = lerp(from[key], to[key], a)
    if (playing) pose.y += sin(f * PI) * 0.43
    if (f >= 1) {
      transition = null
      if (playing) moveTo(current + 1, 10.4)
    }
  }
  if (keys.size) {
    cancel()
    let f = Number(keys.has('w')) - Number(keys.has('s')),
      r = Number(keys.has('d')) - Number(keys.has('a')),
      up = Number(keys.has('e')) - Number(keys.has('q'))
    let step = (keys.has('shift') ? 5 : 2.42) * dt
    let yaw = pose.a + pose.yaw,
      pitch = atan2(pose.focus - pose.y, pose.r) + pose.pitch
    let x = pose.r * sin(pose.a) + step * (cos(yaw) * r - sin(yaw) * f)
    let z = pose.r * cos(pose.a) + step * (-sin(yaw) * r - cos(yaw) * f)
    pose.a = atan2(x, z)
    pose.r = hypot(x, z)
    pose.y += up * step
    confine()
    pose.yaw = angularDiff(yaw - pose.a)
    pose.pitch = pitch - atan2(pose.focus - pose.y, pose.r)
  }
}
function confine() {
  const maxR = min(
    6.42 / max(0.001, Math.abs(sin(pose.a))),
    14.92 / max(0.001, Math.abs(cos(pose.a))),
  )
  pose.r = clamp(pose.r, 4.87, maxR)
  pose.y = clamp(
    pose.y,
    0.48 + MathUtils.smoothstep(Math.abs(cos(pose.a) * pose.r), 10.7, 13.6) * 1.017,
    11.65,
  )
  pose.fov = clamp(pose.fov, 20, 78)
}
function camera() {
  confine()
  let { a, r, y, focus, fov, yaw, pitch } = pose
  let portrait = clamp((0.94 - innerWidth / innerHeight) / 0.44, 0, 1)
  let angle = atan2(focus + 0.4 * portrait - y, r) + pitch
  app.cam.position.set(sin(a) * r, y, cos(a) * r)
  app.cam.rotation.set(clamp(angle, -1.49, 1.49), a + yaw, 0, 'YXZ')
  app.cam.fov = min(90, fov * (1 + 0.286 * portrait))
  app.cam.updateProjectionMatrix()
}
function resize() {
  const q =
    quality === 'auto'
      ? app.software
        ? playing || keys.size || pointers.size
          ? 0
          : 2
        : scale < 0.89
          ? 0
          : scale > 1.03
            ? 2
            : 1
      : +quality
  let mul =
    quality === 'auto'
      ? app.software
        ? 1.14
        : Math.min(devicePixelRatio, 1.46) * scale
      : [0.76, 1, min(1.65, devicePixelRatio + 0.25)][q]
  let maxPix = app.software && quality === 'auto' ? 1490000 : [980000, 2200000, 4650000][q]
  if (app.software && quality === 'auto' && (playing || pointers.size || keys.size)) maxPix = 440000
  mul = min(mul, Math.sqrt(maxPix / (innerWidth * innerHeight)))
  const w = Math.round(innerWidth * mul),
    h = Math.round(innerHeight * mul)
  const code = [w, h, q].join('_')
  if (qualityRes !== code) {
    qualityRes = code
    app.resize(w, h, q)
  }
}
function frame(now) {
  raf = 0
  if (paused || document.hidden) return
  const low = app.software && quality === 'auto',
    continuous = !low && !reduced
  let elapsed = last ? (now - last) * 0.001 : lastMotion ? min(0.11, (now - lastMotion) * 0.001) : 0
  last = now
  if (!continuous && !dirty && !playing && !transition && !keys.size && !manualFrames) {
    last = 0
    return
  }
  if (quality === 'auto' && !app.software && elapsed > 0 && elapsed < 0.21) {
    perfSamples++
    perfTotal += elapsed
    if (perfSamples > 50) {
      const avg = perfTotal / perfSamples
      if (avg > 0.043) scale = max(0.63, scale - 0.15)
      if (avg < 0.019) scale = min(1.1, scale + 0.07)
      perfSamples = perfTotal = 0
    }
  }
  const dt = min(low ? (playing ? 0.74 : 0.32) : 0.108, elapsed)
  if (!reduced || playing || manualFrames) {
    t += dt
    mechanism += dt * speed
  }
  drive(dt)
  resize()
  camera()
  app.draw(t, mechanism)
  dirty = false
  if (manualFrames > 0) manualFrames--
  if ($('cover').classList.contains('live') === false) {
    $('cover').classList.add('live')
    busy.hidden = true
    document.body.dataset.ready = 'true'
  }
  if (continuous || playing || transition || keys.size || manualFrames)
    raf = requestAnimationFrame(frame)
  else {
    lastMotion = now
    last = 0
  }
}
function pair(p) {
  const [a, b] = p.values()
  return hypot(a.x - b.x, a.y - b.y)
}
let moved = 0,
  lastTap = -999,
  ptX = 0,
  ptY = 0
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('pointerdown', (e) => {
  if (!panel.hidden) {
    togglePanel(false)
    return
  }
  canvas.setPointerCapture(e.pointerId)
  const pt = { x: e.clientX, y: e.clientY, right: e.button === 2 || e.shiftKey }
  pointers.set(e.pointerId, pt)
  moved = pointers.size > 1 ? 100 : 0
})
canvas.addEventListener('pointermove', (e) => {
  const pt = pointers.get(e.pointerId)
  if (!pt) return
  let dx = e.clientX - pt.x,
    dy = e.clientY - pt.y
  const dist = pointers.size === 2 ? pair(pointers) : 0
  pt.x = e.clientX
  pt.y = e.clientY
  moved += hypot(dx, dy)
  if (moved < 3) return
  cancel()
  if (pointers.size === 2) {
    pose.fov *= max(4, dist) / max(4, pair(pointers))
  } else if (pt.right) {
    pose.yaw -= dx * 0.0041
    pose.pitch = clamp(pose.pitch - dy * 0.0041, -1.55, 1.51)
  } else {
    const k = (Math.min(1, pose.fov / 51) * 3.62) / min(innerWidth, innerHeight)
    pose.a -= dx * k
    pose.y += dy * k * min(5.2, pose.r * 0.62)
  }
  confine()
  wake()
})
function endDrag(e) {
  if (!pointers.has(e.pointerId)) return
  pointers.delete(e.pointerId)
  if (moved < 5 && e.type === 'pointerup' && e.button === 0) {
    let x = e.clientX,
      y = e.clientY,
      now = performance.now()
    if (now - lastTap < 340 && hypot(x - ptX, y - ptY) < 27) {
      toggleHud()
      lastTap = -999
    } else {
      lastTap = now
      ptX = x
      ptY = y
      if (app?.touch((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight, t)) {
        if (!isMuted) ambience.drop()
        manualFrames = app.software ? 4 : reduced ? 220 : 0
      }
    }
  }
  wake()
}
canvas.addEventListener('pointerup', endDrag)
canvas.addEventListener('pointercancel', endDrag)
canvas.addEventListener('lostpointercapture', endDrag)
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    cancel()
    pose.fov *= Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1) * 0.00083, -0.27, 0.27))
    confine()
    wake()
  },
  { passive: false },
)
function updateSliders() {
  let ev = +$('light').value
  speed = +$('speed').value
  $('lightText').textContent = (ev > 0 ? '+' : '') + ev + ' EV'
  $('speedText').textContent = speed === 0 ? 'Stopped' : speed + '×'
  if (app) app.post.u.exposure.value = 2 ** ev
  wake()
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.documentElement.requestFullscreen)
      await document.documentElement.requestFullscreen()
    else toggleHud()
  } catch {
    toggleHud()
  }
}
function hint(node, txt) {
  node.setAttribute('aria-label', txt)
  node.dataset.tip = txt
}
document.addEventListener('fullscreenchange', () => {
  let full = !!document.fullscreenElement
  icon($('expand'), full ? 'shrink' : 'expand')
  hint($('expand'), full ? 'Exit fullscreen' : 'Full screen')
  wake()
})
async function sound() {
  try {
    ambience ??= new Ambience()
    await ambience.set(isMuted, mood)
    isMuted = !isMuted
    icon($('sound'), isMuted ? 'muted' : 'volume')
    hint($('sound'), isMuted ? 'Enable sound' : 'Mute sound')
    $('sound').setAttribute('aria-pressed', String(!isMuted))
  } catch {
    flash('Audio is unavailable in this browser.')
  }
}
async function photo() {
  if (!app || paused) return flash('Preparing the 3D scene…')
  const button = $('snapshot')
  button.disabled = paused = true
  busy.hidden = false
  flash('Rendering photograph…', 12000)
  await new Promise((resolve) => setTimeout(resolve, 95))
  try {
    const f = Math.min(
      2560 / max(innerWidth, innerHeight),
      Math.sqrt(4000000 / innerWidth / innerHeight),
    )
    app.resize(innerWidth * f, innerHeight * f, 2)
    camera()
    app.draw(t, mechanism)
    let url = URL.createObjectURL(
      await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'Meridian – ' + views[current][0] + ' – ' + labels[mood] + '.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    flash('Photograph saved')
  } catch {
    flash('Could not save this frame')
  } finally {
    button.disabled = paused = false
    qualityRes = ''
    last = 0
    busy.hidden = true
    wake()
  }
}
$('prev').onclick = () => jump(current - 1)
$('next').onclick = () => jump(current + 1)
$('tour').onclick = tour
$('adjust').onclick = () => togglePanel()
$('close').onclick = () => togglePanel(false)
$('expand').onclick = fullscreen
$('sound').onclick = sound
$('snapshot').onclick = photo
for (const btn of modes) btn.onclick = () => setMode(+btn.dataset.mode)
$('speed').oninput = () => {
  if (app?.software || reduced) manualFrames = app?.software ? 3 : 90
  updateSliders()
}
$('light').oninput = updateSliders
$('quality').onchange = () => {
  quality = $('quality').value
  $('soft-note').hidden = !app?.software || quality !== 'auto'
  scale = 1
  wake()
}
$('restore').onclick = () => {
  $('speed').value = '1'
  $('light').value = '0'
  $('quality').value = quality = 'auto'
  scale = 1
  t = mechanism = 0
  $('soft-note').hidden = !app?.software
  setMode(0)
  updateSliders()
  togglePanel(false)
  jump(0)
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  let k = e.key.toLowerCase()
  if (k === 'escape') {
    if (document.body.classList.contains('hidden')) toggleHud()
    else if (!panel.hidden) togglePanel(false)
    else cancel()
    return
  }
  if (/INPUT|SELECT/.test(e.target.tagName)) return
  if (['w', 'a', 's', 'd', 'q', 'e', 'shift'].includes(k)) {
    keys.add(k)
    wake()
    return
  }
  if (e.repeat) return
  if (k === 'arrowright') jump(current + 1)
  else if (k === 'arrowleft') jump(current - 1)
  else if (k === ' ' && e.target.tagName !== 'BUTTON') {
    e.preventDefault()
    tour()
  } else if (k === 'h') toggleHud()
  else if (k === 'm') sound()
  else if (k === 'f') fullscreen()
  else if (k === 'p') photo()
  else if (k === 'r') jump(current)
  else if (k >= '1' && k <= '5') jump(+k - 1)
})
addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase())
  wake()
})
addEventListener('resize', wake)
addEventListener('blur', () => keys.clear())
document.addEventListener('visibilitychange', () => {
  last = 0
  keys.clear()
  if (!document.hidden) wake()
})
function fallback() {
  busy.hidden = true
  $('unavailable').hidden = false
  for (let node of document.querySelectorAll('footer, .tools')) node.hidden = true
  document.body.classList.add('unsupported')
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  paused = true
  fallback()
})
canvas.addEventListener('webglcontextrestored', () => location.reload())
try {
  app = await engine(canvas)
  $('soft-note').hidden = !app.software
  app.lighting(mood)
  updateSliders()
  wake()
} catch (error) {
  console.error(error)
  fallback()
}
