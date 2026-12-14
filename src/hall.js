import * as T from 'three'
import { Batch, pi, TAU, cos, sin, rand, pick, group, surface } from './geometry.js'
const H = pi / 2
export function hall(world, materials) {
  const b = new Batch(world, materials),
    lamps = []
  const arch = (m, x, y, z, r, g, shade = 1) => b.ring(m, x, y, z, r, g, 0, 0, 0, 40, 7, shade, pi)
  function circle(m, x, y, z, r, g, n = 36) {
    b.ring(m, x, y, z, r, g, 0, 0, 0, n, 6)
  }
  function wheel(x, y, z, r, n = 16, rich = false) {
    const w = rich ? 0.051 : 0.032
    for (let s of [0.96, 1, 0.35, 0.32, 0.07])
      circle(s == 0.35 ? 'gold' : 'iron', x, y, z, r * s, w * (s == 1 ? 2 : 1), rich ? 90 : 32)
    for (let i = 0; i < n; i++) {
      let a = (i * TAU) / n
      b.beam(
        'iron',
        [x + r * 0.07 * cos(a), y + r * 0.07 * sin(a), z],
        [x + r * cos(a), y + r * sin(a), z],
        w,
      )
      let k = a + pi / n
      if (rich) {
        const cx = x + cos(k) * r * 0.781,
          cy = y + sin(k) * r * 0.781
        circle('iron', cx, cy, z, r * 0.155, 0.032, 20)
        circle('brass', cx, cy, z, r * 0.119, 0.018, 20)
        b.ball('gold', x + r * 0.34 * cos(a), y + r * 0.34 * sin(a), z + 0.026, 0.069, 1, 7)
        b.beam('iron', [x + cos(k) * r * 0.35, y + sin(k) * r * 0.35, z], [cx, cy, z], w * 0.5)
      }
    }
  }
  function fan(x, y, z, r, h, n) {
    let sill = y - h
    for (let i = -n; i <= n; i++) {
      let u = (r * i) / n
      b.box('iron', x + u, y - h / 2, z, i % 3 ? 0.041 : 0.079, h, 0.076)
    }
    for (let i = 0; i <= h / 1.38; i++) b.box('iron', x, sill + i * 1.38, z, r * 2, 0.054, 0.078)
    for (let k of [1, 0.938, 0.47]) arch('iron', x, y, z, r * k, k == 1 ? 0.092 : 0.042)
    b.box('iron', x, y, z, r * 2, 0.115, 0.184)
    for (let j = 0; j <= 12; j++) {
      let a = (j * pi) / 12
      b.beam('iron', [x, y, z], [x + cos(a) * r, y + sin(a) * r, z], j % 3 ? 0.025 : 0.052)
    }
    for (let j = 0; j < 6; j++) {
      let a = ((j + 0.5) * pi) / 6
      circle('brass', x + cos(a) * r * 0.714, y + sin(a) * r * 0.714, z, r * 0.168, 0.026, 18)
    }
  }
  function column(x, z, ht = 11.82) {
    let f = ht / 11.82
    b.at(x, 0, z, 0, () => {
      for (let [s, y, h, mat] of [
        [1.4, 0.74, 1.5, 'slate'],
        [1.47, 1.5, 0.145, 'stone'],
        [1.29, 1.68, 0.21, 'stone'],
        [1.6, ht - 0.14, 0.28, 'slate'],
        [1.48, ht - 0.37, 0.19, 'stone'],
      ])
        b.box(mat, 0, y, 0, s, h, s)
      b.lathe(
        'stone',
        0,
        0,
        0,
        [
          [0.67, 1.76],
          [0.69, 1.85],
          [0.584, 1.93],
          [0.57, 2.13],
          [0.51, 2.17],
          [0.405, ht - 1.24],
          [0.5, ht - 1.16],
          [0.54, ht - 0.89],
          [0.696, ht - 0.581],
          [0.69, ht - 0.436],
        ],
        32,
      )
      for (let k = 0; k < 14; k++) {
        const a = (TAU * k) / 14
        b.beam(
          'stone',
          [0.487 * cos(a), 2.08, 0.487 * sin(a)],
          [0.396 * cos(a), ht - 1.158, 0.396 * sin(a)],
          0.057,
          0,
          rand(0.78, 1.18),
        )
      }
      for (let [y, r, s, m] of [
        [1.83, 0.61, 0.081, 'iron'],
        [1.978, 0.57, 0.08, 'brass'],
        [2.198, 0.544, 0.057, 'iron'],
        [2.31, 0.52, 0.02, 'gold'],
        [ht - 1.32, 0.464, 0.044, 'brass'],
        [ht - 1.15, 0.485, 0.061, 'iron'],
        [ht - 0.58, 0.645, 0.067, 'brass'],
      ])
        b.ring(m, 0, y, 0, r, s, H, 0, 0, 32, 6)
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8
        b.at(0, ht - 0.868, 0, a, () => {
          b.ball('brass', 0, 0, 0.557, 0.102, 1, 7, 0.276, 0.129)
          b.ball('stone', 0, 0.178, 0.634, 0.145, 1, 7, 0.17, 0.156)
        })
      }
    })
  }
  function hanging(x, y, z, w, h) {
    const flutter = rand(0, 4)
    b.cyl('brass', x, y, z, 0.059, w + 0.53, 0.062, 12, 1, 0, H)
    for (let sign of [-1, 1]) b.ball('gold', x + sign * (w / 2 + 0.258), y, z, 0.093)
    b.add(
      'flag',
      surface(20, 24, (u, v) => {
        let d = 1 - v,
          wave =
            0.18 * sin(d * 6 + flutter) + 0.11 * sin(d * 4 + 8 * u) + 0.06 * sin(21 * u + flutter)
        return [
          w * (u - 0.5) + d * d * 0.14 * sin(d * 4 + flutter),
          -h * d + d ** 9 * Math.abs(u - 0.5) * 0.93 - 0.065 * sin(u * pi),
          wave * d + 0.056 * sin(28 * u),
        ]
      }),
      x,
      y,
      z,
    )
  }
  function light(x, y, z, k = 1) {
    const p = new T.Vector3(x, y, z).applyMatrix4(b.frame)
    lamps.push(p)
    let h = 0.57 * k
    b.cyl('light', x, y, z, 0.137 * k, h, 0.192 * k, 8)
    b.cyl('iron', x, y - h * 0.56, z, 0.16 * k, 0.084, 0.166 * k, 8)
    b.cyl('iron', x, y + h * 0.65, z, 0.247 * k, 0.222 * k, 0.074 * k, 8)
    b.ball('gold', x, y + h * 0.89, z, 0.072 * k, 1, 10, k * 0.11)
    for (let j = 0; j < 4; j++) {
      let a = 0.7854 + j * H
      b.beam(
        'brass',
        [x + cos(a) * 0.14 * k, y - h / 2, z + sin(a) * 0.14 * k],
        [x + cos(a) * 0.196 * k, y + h / 2, z + sin(a) * 0.196 * k],
        0.014 * k,
      )
    }
    b.ring('brass', x, y + h * 0.285, z, 0.189 * k, 0.013, H, 0, 0, 12)
  }
  function post(x, y, z, lamp = true) {
    b.box('slate', x, y + 0.53, z, 0.52, 1.09, 0.52)
    b.box('stone', x, y + 0.108, z, 0.61, 0.174, 0.61)
    b.box('stone', x, y + 1.084, z, 0.644, 0.119, 0.644)
    b.box('brass', x, y + 1.164, z, 0.512, 0.051, 0.512)
    if (lamp) light(x, y + 1.555, z, 1.04)
    else b.ball('stone', x, y + 1.334, z, 0.204)
  }
  function fence(x, y, z, l, decorated = false) {
    b.box('iron', x, y + 1, z, l, 0.076, 0.114)
    b.box('brass', x, y + 1.051, z, l, 0.034, 0.137)
    for (let h of [0.142, 0.32, 0.843]) b.box('iron', x, y + h, z, l, 0.041, 0.057)
    const n = Math.round(l / 0.245)
    for (let k = 0; k < n; k++) {
      let u = x - l / 2 + (k * l) / n
      b.box('iron', u, y + 0.586, z, k % 4 ? 0.028 : 0.056, 0.866, 0.046)
      if (decorated && k % 2 === 1) {
        let z1 = z + 0.02
        circle('brass', u, y + 0.58, z1, 0.199, 0.021, 12)
        b.ball('gold', u, y + 0.582, z1, 0.053, 1, 6, 0.116)
      }
    }
  }
  // The long sides of the nave, local +Z points inwards.
  for (let side of [-1, 1]) {
    b.at(9.3 * side, 0, 0, -side * H, () => {
      b.box('brick', 0, -0.23, -0.66, 37.2, 1.42, 6.67)
      for (let i = 0; i < 6; i++) {
        let x = (i - 2.5) * 6.2
        b.box('floor', x, 0.463, -0.86, 6.2, 0.216, 6.38, rand(0.86, 1.14))
        for (let k = 0; k < 5; k++) {
          let u = x + (k - 2) * 1.24
          for (let [j, y] of [0.514, 0.327, 0.145, -0.034].entries())
            b.bevel(
              j % 2 ? 'slate' : 'stone',
              u,
              y,
              2.551 + j * 0.4,
              1.233,
              0.192,
              0.422,
              0.023,
              rand(0.68, 1.093),
            )
        }
        b.box('mosaic', x, 0.571, -0.944, 6.2, 0.012, 1.82)
        for (let d of [-1.91, 0.023]) b.box('brass', x, 0.577, d, 6.2, 0.023, 0.044)
        // Façade
        b.box('brick', x, 1.084, -3.088, 6.2, 2.71, 0.88)
        b.box('slate', x, 2.461, -3.035, 6.2, 0.234, 1.18)
        b.box('brick', x, 13.42, -3.082, 6.2, 1.62, 1.01)
        fan(x, 10.06, -3.093, 2.74, 7.52, 5)
        arch('stone', x, 10.06, -2.86, 2.809, 0.226)
        arch('bronze', x, 10.06, -2.598, 2.784, 0.052)
        b.box('brick', x - 3.1, 6.62, -3.142, 0.814, 13.42, 1.18)
        // vaulted side passage
        arch('iron', x, 8.443, 0, 2.861, 0.187)
        for (let z of [-0.19, 0.183]) arch('brass', x, 8.443, z, 2.825, 0.047)
        arch('iron', x, 8.443, 0, 2.462, 0.063)
        for (let j = 0; j < 15; j++) {
          const a = ((j + 0.5) / 15) * pi
          b.beam(
            'iron',
            [x + 2.464 * cos(a), 8.443 + 2.464 * sin(a), 0],
            [x + 2.891 * cos(a), 8.443 + 2.891 * sin(a), 0],
            0.036,
          )
        }
        for (let s of [-1, 1]) {
          circle('iron', x + s * 2.12, 10.859, 0, 0.62, 0.051)
          circle('brass', x + s * 2.12, 10.859, 0, 0.493, 0.019)
        }
        b.box('iron', x, 11.892, 0, 6.2, 0.376, 0.91)
        b.box('brass', x, 11.753, 0.491, 6.2, 0.06, 0.116)
        b.box('iron', x, 12.258, -1.467, 6.2, 0.213, 3.944)
        fence(x, 12.358, 0.38, 6.2)
        for (let d of [1.89, 2.06]) {
          b.box('iron', x, 0.592, d, 6.2, 0.024, 0.066)
        }
        if (i === 1 || i === 4) {
          b.at(x, 0, 2.24, 0, () => {
            post(-2.14, 0.57, 0, false)
            post(2.14, 0.57, 0, false)
            fence(0, 0.57, 0, 4.14, true)
          })
        }
      }
      for (let j = -3; j <= 3; j++) {
        let x = 6.2 * j
        column(x, 0)
        b.box('iron', x, 8.503, -1.53, 0.15, 0.169, 3.27)
        if (Math.abs(j) < 3) {
          b.box('iron', x, 3.322, 0.753, 0.09, 0.123, 0.881)
          b.beam('brass', [x, 2.708, 0.41], [x, 3.266, 1.172], 0.045)
          light(x, 3.723, 1.039, 1.11)
          post(x, 0.57, 2.238, j % 2 == 0)
          if (j != 0) hanging(x, 10.033, 0.812, 1.757, 5.305 + rand(-0.14, 0.18))
        }
      }
    })
  }
  // Barrel-vaulted iron and glass roof
  for (let k = 0; k < 13; k++) {
    let z = -18.6 + k * 3.1,
      r = k % 2 ? 9.48 : 9.24
    arch('iron', 0, 12.171, z, r, k % 2 ? 0.096 : 0.176)
    if (k % 2) continue
    arch('iron', 0, 12.171, z, r - 0.792, 0.112)
    arch('bronze', 0, 12.171, z + 0.129, r - 0.811, 0.042)
    for (let j = 0; j < 42; j++) {
      let a = (j / 42) * pi,
        bb = ((j + 1) / 42) * pi
      b.beam(
        'iron',
        [cos(a) * r, 12.171 + sin(a) * r, z],
        [cos(bb) * (r - 0.79), 12.171 + sin(bb) * (r - 0.79), z],
        0.05,
      )
      b.beam(
        'iron',
        [cos(bb) * r, 12.171 + sin(bb) * r, z],
        [cos(bb) * (r - 0.79), 12.171 + sin(bb) * (r - 0.79), z],
        0.033,
      )
    }
    if (Math.abs(z) > 3) {
      b.cyl('iron', 0, 13.434, z, 0.046, 18.854, 0.046, 9, 1, 0, H)
      for (let x of [-6, 6]) {
        b.cyl('iron', x, 15.968, z, 0.031, 5.18, 0.031, 8)
        b.cyl('iron', x, 11.777, z, 0.023, 3.336, 0.023, 8)
        light(x, 9.822, z, 1.294)
      }
    }
  }
  for (let j = 0; j <= 32; j++) {
    let a = (pi * j) / 32
    b.box('iron', 9.42 * cos(a), 12.171 + sin(a) * 9.42, 0, 0.092, 0.124, 37.81)
  }
  // Old roof glazing. Leave open bays over the flooded centre.
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 12; j++) {
      let a = ((i + 0.5) * pi) / 32
      if (rand() < 0.3 + 0.21 * sin(a)) continue
      let T0 = -18.6 + 3.1 * j
      let tone = rand(0.34, 1.116)
      b.add(
        'glass',
        surface(1, 1, (u, v) => {
          let ang = ((i + u) * pi) / 32
          return [9.47 * cos(ang), 12.171 + 9.47 * sin(ang), T0 + 3.1 * v]
        }),
        0,
        0,
        0,
        1,
        1,
        1,
        null,
        [tone, tone * rand(0.859, 1.091), tone * rand(0.826, 1.01)],
      )
    }
  }
  // End walls and rose windows
  for (let end of [-1, 1]) {
    b.at(0, 0, end * 18.6, end === -1 ? 0 : pi, () => {
      b.box('brick', 0, 0.09, 2.642, 25.5, 1.04, 5.744)
      for (let i = -6; i <= 6; i++) {
        b.box('floor', i * 1.947, 0.562, 2.435, 1.947, 0.187, 5.338, rand(0.87, 1.16))
        for (let j = 0; j < 4; j++)
          b.bevel(
            j % 2 ? 'stone' : 'slate',
            i * 1.947,
            0.568 - 0.179 * j,
            5.298 + 0.386 * j,
            1.939,
            0.181,
            0.392,
            0.023,
            rand(0.76, 1.12),
          )
      }
      b.box('mosaic', 0, 0.654, 3.82, 23, 0.015, 0.82)
      for (let u of [-1, 1]) {
        b.box('brick', u * 11.002, 6.04, 0, 3.421, 12.466, 1.52)
        b.box('slate', u * 7.355, 3.039, 0, 5.084, 6.87, 0.86)
        b.box('stone', u * 7.574, 6.844, -0.19, 4.15, 1.146, 0.874)
        fan(u * 6.325, 3.98, 0.484, 2.254, 3.19, 4)
        arch('stone', u * 6.325, 3.98, 0.64, 2.364, 0.222)
        b.box('brick', u * 8.65, 10, 0, 1.507, 8.38, 0.98)
        b.box('brick', u * 3.54, 3.12, 0, 1.959, 6.959, 1.07)
        column(u * 3.717, 0.81, 7.493)
        hanging(u * 3.732, 6.278, 1.627, 1.36, 3.73)
        post(u * 4.55, 0.658, 5)
        post(u * 8.393, 0.658, 5, false)
        fence(u * 6.488, 0.66, 5, 3.64, true)
        for (let i = 0; i < 3; i++)
          b.box('iron', u * (6.383 + 0.704 * i), 10.762, 0, 0.07, 6.71, 0.109)
      }
      fan(0, 4, -0.056, 2.748, 3.341, 8)
      arch('stone', 0, 4, 0.477, 2.917, 0.318)
      arch('brass', 0, 4, 0.817, 2.811, 0.072)
      for (let y of [6.868, 7.433]) b.box('slate', 0, y, 0.159, 18.98, 0.289, 1.676)
      b.box('brick', 0, 7.1, 0.118, 18.83, 0.26, 1.058)
      fence(0, 7.525, 0.817, 18.69, true)
      const shift = 13.418,
        R = 5.84
      wheel(0, shift, 0.033, R, 20, true)
      for (let r of [R + 0.18, R + 0.424, R + 0.597])
        circle(r > R + 0.2 ? 'iron' : 'brass', 0, shift, 0, r, 0.112, 120)
      for (let i = -13; i <= 13; i++) {
        let x = i * 0.67,
          h = Math.sqrt(1 - (x / 9.3) ** 2) * 9.3 + 12.21
        b.box('iron', x, (h + 7.54) / 2, -0.28, 0.062, h - 7.54, 0.095)
      }
      for (let i = 0; i < 11; i++) {
        let y = 8.152 + i * 1.221
        b.box(
          'iron',
          0,
          y,
          -0.261,
          y < 12 ? 18.6 : 18.6 * Math.sqrt(1 - ((y - 12) / 9.3) ** 2),
          0.047,
          0.071,
        )
      }
    })
  }
  b.end()
  return lamps
}
