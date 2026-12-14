import * as T from 'three'
import { Batch, pi, TAU, cos, sin, rand, pick, group, surface } from './geometry.js'
const horizontal = pi / 2
export function clockwork(scene, m) {
  const base = new Batch(scene, m),
    mobile = group(scene, 0, 4.98, 0),
    drives = []
  function rotor(x, y, z, axis, speed, phase = 0) {
    const carriage = group(mobile, 0, 0, 0, x, y, z),
      obj = group(carriage)
    drives.push([obj, axis, speed, phase])
    return new Batch(obj, m)
  }
  function circle(b, n, r, fn, offset = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + offset
      b.at(r * sin(a), 0, r * cos(a), a, () => fn(i, a))
    }
  }
  function stack(b, y, ...specs) {
    for (let [m, r, h, R = r] of specs) {
      b.cyl(m, 0, y + h / 2, 0, r, h, R, 96)
      y += h
    }
  }
  function gear(b, r, y, depth, n, tone = 'gold') {
    b.cyl(tone, 0, y, 0, r, depth, r, 96)
    circle(b, n, r, () => b.box(tone, 0, y, 0, (r * 2.9) / n, depth, (r * 5) / n))
    for (let j of [-1, 1]) b.ring('black', 0, y + j * depth * 0.48, 0, r - 0.07, 0.017, horizontal)
  }
  // Flood line, granite steps and tiered bronze gear housing
  stack(
    base,
    -0.65,
    ['brick', 4.45, 0.62],
    ['stone', 4.36, 0.125],
    ['slate', 4.03, 0.14],
    ['stone', 3.69, 0.185],
    ['slate', 3.39, 0.11],
    ['gold', 3.34, 0.037],
    ['stone', 3.21, 0.12],
    ['floor', 3.1, 0.115],
  )
  for (let [r, y] of [
    [4.31, 0.09],
    [3.65, 0.415],
    [3.09, 0.674],
    [2.71, 0.684],
    [2.6, 0.684],
    [2.02, 0.684],
  ])
    base.ring('gold', 0, y, 0, r, 0.017, horizontal, 0, 0, 128)
  circle(base, 120, 2.85, (i) =>
    base.box('brass', 0, 0.69, 0, i % 5 ? 0.014 : 0.043, 0.02, i % 5 ? 0.11 : 0.27),
  )
  base.lathe(
    'iron',
    0,
    0,
    0,
    [
      [2.18, 0.68],
      [2.18, 0.76],
      [2.08, 0.79],
      [2.05, 0.9],
      [1.98, 0.94],
      [1.89, 1],
      [1.76, 1.35],
      [1.69, 1.42],
      [1.76, 1.51],
      [1.86, 1.54],
      [1.88, 1.68],
      [1.61, 1.73],
      [1.5, 1.79],
      [0.72, 1.8],
    ],
    96,
  )
  for (let [r, y, s] of [
    [2.16, 0.75, 0.044],
    [2.03, 0.904, 0.035],
    [1.9, 1, 0.018],
    [1.8, 1.4, 0.032],
    [1.85, 1.61, 0.045],
    [1.64, 1.724, 0.03],
  ])
    base.ring('gold', 0, y, 0, r, s, horizontal, 0, 0, 112)
  circle(base, 64, 1.865, (i) => {
    base.box(i % 4 ? 'brass' : 'gold', 0, 1.188, 0, i % 4 ? 0.07 : 0.134, 0.456, 0.083, 1, -0.39)
    base.ball('gold', 0, 0.839, 0.195, 0.036, 1, 8)
    if (i % 4 == 0) {
      base.ball('brass', 0, 1.17, 0.05, 0.117, 1, 10)
      base.ball('light', 0, 1.17, 0.143, 0.045, 1, 8)
    }
  })
  gear(base, 1.62, 1.78, 0.08, 126, 'brass')
  stack(
    base,
    1.81,
    ['black', 1.42, 0.095],
    ['gold', 1.34, 0.025],
    ['iron', 1.13, 0.11, 0.9],
    ['gold', 0.87, 0.046],
    ['black', 0.78, 0.114, 0.52],
  )
  // Upright meridian
  const fixed = new Batch(mobile, m)
  function hoop(b, r, w, d, metal, edge = 'gold', label = false) {
    let pts = [
      [r - w / 2, -d / 2],
      [r + w / 2, -d / 2],
      [r + w / 2, d / 2],
      [r - w / 2, d / 2],
      [r - w / 2, -d / 2],
    ]
    b.lathe(metal, 0, 0, 0, pts, 160)
    for (let side of [-1, 1])
      for (let k of [-1, 1])
        b.ring(
          edge,
          0,
          k * d * 0.5,
          0,
          r + side * w * 0.5,
          Math.min(0.021, w * 0.2),
          horizontal,
          0,
          0,
          160,
          6,
        )
    if (label)
      b.add('dial', new T.CylinderGeometry(r + w / 2 + 0.002, r + w / 2 + 0.002, d, 192, 1, true))
  }
  fixed.at(
    0,
    0,
    0,
    0,
    () => {
      hoop(fixed, 3.255, 0.155, 0.216, 'brass', 'gold', true)
      for (let k of [-1, 1]) {
        const rim = surface(192, 1, (u, v) => {
          const a = u * TAU
          let r = 3.177 + v * 0.154
          return [r * sin(a), k * 0.111, r * cos(a), u, k < 0 ? v : 1 - v]
        })
        fixed.add('dial', rim)
      }
      fixed.ring('gold', 0, 0, 0, 3.48, 0.024, horizontal, 0, 0, 160)
      fixed.ring('gold', 0, 0, 0, 3.096, 0.029, horizontal, 0, 0, 160)
      circle(fixed, 180, 3.384, (i) => {
        fixed.box('gold', 0, 0, 0, i % 5 ? 0.018 : 0.042, 0.053, i % 5 ? 0.091 : 0.19)
        if (i % 15 == 0) {
          fixed.cyl('black', 0, 0.01, -0.135, 0.15, 0.283, 0.15, 20)
          fixed.cyl('gold', 0, 0.01, -0.135, 0.116, 0.31, 0.116, 20)
          for (let side of [-1, 1]) {
            fixed.ball('gem', 0, side * 0.155, -0.135, 0.078, 1, 14, 0.063)
            fixed.ring('gold', 0, side * 0.163, -0.135, 0.093, 0.01, horizontal, 0, 0, 18)
          }
          fixed.box('brass', 0, 0, -0.09, 0.148, 0.18, 0.46)
        }
      })
    },
    -horizontal,
  )
  // Equatorial drive, with indexed bronze gear teeth
  const zodiac = rotor(0.2, -0.12, -0.29, 'y', 0.042)
  hoop(zodiac, 3.738, 0.13, 0.28, 'black', 'gold', true)
  circle(zodiac, 216, 3.77, (i) => {
    zodiac.box('brass', 0, 0.154, 0, 0.054, 0.046, 0.155)
    if (i % 3 == 0) zodiac.ball('gold', 0, -0.152, 0.007, 0.032, 1, 7)
  })
  circle(zodiac, 24, 3.7, (i) => {
    zodiac.box('brass', 0, 0, -0.089, 0.09, 0.298, 0.451)
    zodiac.cyl('gold', 0, 0.183, 0, 0.034, 0.11, 0.031, 8)
    if (i % 6 === 0) {
      zodiac.cyl('gold', 0, 0.274, 0, 0.091, 0.19, 0.08, 18)
      zodiac.ball('gold', 0, 0.458, 0, 0.19, 1, 24)
      zodiac.ring('gold', 0, 0.46, 0, 0.261, 0.017, horizontal)
    }
  })
  zodiac.end()
  const globe = rotor(0, 0, -0.26, 'y', 0.046, -1.43)
  globe.ball('earth', 0, 0, 0, 1.89, 1, 160)
  for (let i of [-1, 1]) {
    globe.cyl('gold', 0, i * 1.916, 0, 0.248, 0.103, 0.23)
    globe.cyl('brass', 0, i * 2.13, 0, 0.08, 0.4)
    globe.ball('gold', 0, i * 2.129, 0, 0.124)
  }
  globe.ring('gold', 0, 0, 0, 1.89, 0.014, horizontal, 0, 0, 144)
  globe.end()
  const polar = rotor(0, 0, -0.26, 'y', 0.081, 0.65)
  polar.at(
    0,
    0,
    0,
    0,
    () => {
      hoop(polar, 2.291, 0.079, 0.143, 'brass', 'gold', true)
      circle(polar, 72, 2.366, (i) =>
        polar.box('gold', 0, 0, 0, 0.03, 0.064, i % 6 === 0 ? 0.167 : 0.065),
      )
    },
    horizontal,
  )
  polar.end()
  for (let [i, [r, x, y, z, sp, phase, size]] of [
    [2.66, -0.55, 0.34, 0.16, -0.145, 2.84, 0.182],
    [3.025, 0.21, -0.62, 0.69, 0.098, 1.55, 0.218],
    [4.236, 0.24, 0.1, 0.28, -0.076, -1.61, 0.291],
  ].entries()) {
    let orb = rotor(x, y, z, 'y', sp, phase)
    orb.ring('gold', 0, 0, 0, r, 0.025, horizontal, 0, 0, 160)
    if (i == 1) orb.ring('brass', 0, 0, 0, r - 0.085, 0.018, horizontal, 0, 0, 160)
    orb.ball('gold', 0, 0, r, size, 1, 32)
    orb.ring('gold', 0, 0, r, size * 1.25, 0.014, horizontal + 0.32, 0.3, 0, 48)
    orb.ball('brass', 0, 0, -r, 0.125)
    orb.ring('gold', 0, 0, -r, 0.21, 0.016, horizontal)
    orb.end()
  }
  // Pole caps and finial
  fixed.cyl('gold', 0, 3.494, 0, 0.12, 0.48, 0.093)
  fixed.ball('brass', 0, 3.746, 0, 0.19, 1, 24)
  fixed.cyl('gold', 0, 4, 0, 0.084, 0.466, 0.004)
  for (let i of [-1, 1]) {
    fixed.cyl('gold', i * 3.355, 0, 0, 0.116, 0.668, 0.113, 24, 1, 0, horizontal)
    fixed.ball('brass', i * 3.56, 0, 0, 0.181, 1, 24)
  }
  fixed.end()
  base.end()
  return {
    mobile,
    drives,
    update(t) {
      for (let [g, k, v, o] of drives) g.rotation[k] = o + t * v
    },
  }
}
