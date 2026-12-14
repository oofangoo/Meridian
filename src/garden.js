import * as T from 'three'
import { Batch, pi, TAU, cos, sin, rand, pick, group, surface, V } from './geometry.js'
// Small, curved meshes share the same photogrammetry leaf atlases.
export function garden(parent, materials) {
  const g = group(parent),
    b = new Batch(g, materials),
    q = new T.Quaternion()
  const frond = surface(2, 6, (u, v) => [
    (u - 0.5) * 0.181,
    1.49 * v - 1.24 * v * v - 0.048 * Math.abs(u - 0.5),
    v,
    0.071 + u * 0.164,
    0.05 + v * 0.85,
  ])
  const twig = surface(2, 3, (u, v) => [
    (u - 0.5) * 0.61,
    0.32 * v - 0.5 * v * v,
    v,
    0.844 - v * 0.742,
    0.517 + u * 0.471,
  ])
  const leaf = surface(2, 2, (u, v) => [
    (u - 0.5) * 0.65,
    0.33 * v - 0.49 * v * v + 0.116 * Math.abs(u - 0.5),
    v,
    0.815 - 0.691 * v,
    0.202 + u * 0.326,
  ])
  const blade = surface(1, 2, (u, v) => [(u - 0.5) * 0.097 * (1.1 - v), v, 0.31 * v * v, u, v])
  const rock = new T.DodecahedronGeometry(1, 0)
  const pad = surface(18, 2, (u, v) => {
    let a = u * (TAU - 0.26) + 0.136
    return [
      cos(a) * (v + 0.02),
      v * v * (0.036 + 0.036 * cos(a * 5)) + 0.04 * sin(12 * u),
      sin(a) * (v + 0.02),
      0.5 + 0.5 * v * cos(a),
      0.5 + 0.5 * v * sin(a),
    ]
  })
  const petal = surface(2, 3, (u, v) => [
    (u - 0.5) * 0.49 * sin(0.295 + 2.75 * v),
    0.87 * v * v + 0.13 * Math.abs(u - 0.5),
    v,
    u,
    v,
  ])
  function plant(mesh, key, x, y, z, s, a, tilt, roll, col = 1, width = 1) {
    q.setFromEuler(new T.Euler(tilt, a, roll, 'YXZ'))
    b.add(key, mesh, x, y, z, s * width, s, s, q, col)
  }
  function tint() {
    const k = rand(0.55, 1.63)
    return [k * rand(0.77, 1.52), k, k * rand(0.51, 1.04)]
  }
  function fern(x, y, z, s) {
    for (let i = 0; i < 12; i++) {
      let d = rand(0.51, 1.14)
      plant(
        frond,
        'fern',
        x,
        y,
        z,
        s * d,
        (TAU * i) / 12 + rand(-0.21, 0.21),
        -0.88 * (1.18 - d) + rand(-0.21, 0.31),
        rand(-0.55, 0.55),
        tint(),
        rand(0.84, 1.31),
      )
    }
  }
  function foliage(x, y, z, s, n = 12) {
    for (let i = 0; i < n; i++) {
      plant(
        twig,
        'branch',
        x + rand(-0.27, 0.27) * s,
        y + rand(-0.18, 0.188) * s,
        z + rand(-0.27, 0.27) * s,
        s * rand(0.67, 1.3),
        rand(0, TAU),
        rand(-1.25, 0.79),
        rand(-0.96, 0.91),
        tint(),
        1.34,
      )
    }
  }
  function vine(x, y, z, len, dir = 0, size = 1) {
    let path = [],
      delta = rand(0.06, 0.25),
      ph = rand(0, 6)
    for (let i = 0; i <= 6; i++) {
      let f = i / 6
      path.push(
        V(x + delta * sin(f * 6 + ph) + dir * f, y - len * f, z + 0.15 * sin(f * 5 + ph + 1.46)),
      )
    }
    let curve = new T.CatmullRomCurve3(path)
    b.add('stem', new T.TubeGeometry(curve, 10, 0.016 * size, 4))
    for (let j = 0; j < len * 8; j++) {
      let f = j / (len * 8),
        p = curve.getPoint(f)
      let a = j * 2.4 + ph,
        k = rand(0.16, 0.42) * size * (1 - 0.65 * f * f)
      plant(leaf, 'vine', p.x, p.y, p.z, k, a, rand(0.204, 1.01), rand(-0.74, 0.74), tint(), 1.2)
    }
  }
  function trail(x, y, z, w, len) {
    for (let k = 0; k < 7; k++) {
      let xx = x + rand(-w, w),
        hh = len * rand(0.28, 1.24)
      foliage(xx, y, z, rand(0.52, 1), 6)
      vine(xx, y, z + rand(-0.26, 0.28), hh, rand(-0.24, 0.24), rand(0.73, 1.28))
    }
  }
  function shrub(x, y, z, s) {
    for (let i = 0; i < 22; i++) {
      plant(
        leaf,
        'vine',
        x,
        y,
        z,
        rand(0.54, 1.28) * s,
        i * 2.4,
        rand(-1.38, 0.28),
        rand(-0.65, 0.64),
        tint(),
        rand(0.56, 0.97),
      )
    }
  }
  function tuft(x, y, z, s) {
    for (let i = 0; i < 16; i++) {
      plant(
        blade,
        'grass',
        x + rand(-0.09, 0.09),
        y,
        z + rand(-0.09, 0.09),
        s * rand(0.55, 1.24),
        rand(0, TAU),
        rand(-0.13, 0.92),
        rand(-0.37, 0.37),
        [rand(0.5, 1.81), rand(0.59, 1.61), 0.68],
      )
    }
  }
  function bank(x, y, z, w, s) {
    for (let k = 0; k < 9; k++) {
      let xx = x + rand(-w, w),
        d = rand(0.151, 0.534) * s,
        zz = z + rand(-0.245, 0.194)
      b.add(
        'moss',
        rock,
        xx,
        y - 0.047,
        zz,
        d * 1.3,
        d * 0.515,
        d,
        q.setFromEuler(new T.Euler(rand(-0.2, 0.2), rand(0, TAU), rand(-0.15, 0.15))),
        rand(0.33, 1.04),
      )
      if (k % 2 == 0) tuft(xx, y, zz, s * 0.41)
      if (k % 3 == 0) shrub(xx, y + 0.064, zz, s * rand(0.43, 0.81))
    }
    fern(x, y + 0.053, z, s * 1.037)
    fern(x + w * 0.717, y, z, s * 0.71)
  }
  for (let side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      let z = i * 6.2
      b.at(side * 9.3, 0, z, (-side * pi) / 2, () => {
        trail(0.19, 12.28, 0.562, 1.57, rand(3, 5.7))
        if (i % 2 == 0) trail(-2.153, 11.31, 0.03, 0.7, rand(1.32, 3.6))
        vine(0.38, 9.3, 0.474, rand(3.92, 6.26), 0.18, 1.096)
        bank(0, 0.585, 0.634, 1.096, 1.47)
        bank(-0.753, 0.556, 2.615, 0.885, 1.086)
        bank(rand(1.32, 2.7), 0.041, 3.732, rand(0.42, 1.34), rand(0.76, 1.43))
        for (let j = 0; j < 4; j++) {
          const x = rand(-3.1, 3.1)
          foliage(x, 0.68, -2.111, rand(0.9, 2), 12)
          if (j < 2) fern(x, 0.652, -2.331, rand(0.96, 1.95))
        }
        for (let j = 0; j < 5; j++) {
          let h = rand(2.3, 8)
          foliage(rand(-2.9, 3.1), h, -4.49, rand(1.65, 2.67), 19)
        }
      })
    }
    b.at(0, 0, side * 18.6, side === 1 ? pi : 0, () => {
      for (let j = -2; j <= 2; j++) {
        let x = j * 3.587
        if (j) trail(x, 7.601, 1.23, 1.187, rand(1.826, 4.782))
        bank(x + rand(-1.5, 1.5), 0.659, 1.127, 1.47, 1.64)
        for (let k = 0; k < 4; k++)
          foliage(x + rand(-1.9, 1.9), rand(1.36, 9.99), -3, rand(1.1, 3.1), 16)
      }
      for (let x of [-7.451, -4.288, 4.288, 7.451]) {
        bank(x, 0.671, 4.854, 1, 1.342)
        bank(x - 0.411, 0.118, 6.154, 1, 1.14)
      }
      for (let j = 0; j < 6; j++)
        trail(rand(-8.2, 8.2), rand(18.85, 20.3), 0.453, 1.476, rand(1.7, 4.146))
    })
    for (let j = 0; j < 6; j++) {
      let a = rand(0.64, 2.51) * side
      b.at(4.248 * sin(a), 0.042, 4.248 * cos(a), a, () => {
        bank(0, 0, -0.062, rand(0.17, 0.63), rand(0.43, 0.745))
        if (j % 2 == 0) fern(0.24, 0.336, -0.74, 0.546)
      })
    }
  }
  // Broken tile and gravel deposited along the banks
  for (let i = 0; i < 640; i++) {
    let z = rand(-12.1, 12.1),
      x = rand(5.87, 8.73) * pick([-1, 1]),
      r = rand(0.028, 0.133)
    let h = Math.abs(x) < 6.1 ? 0.239 : Math.abs(x) < 6.55 ? 0.421 : 0.58
    if (Math.abs(x) > 7.19 && Math.abs(x) < 8) continue
    b.add(
      i % 5 ? 'moss' : 'brick',
      rock,
      x,
      h - 0.004,
      z,
      r * 1.26,
      r * 0.51,
      r,
      q.setFromEuler(new T.Euler(rand(-0.21, 0.21), rand(0, TAU), rand(-0.2, 0.2))),
      rand(0.42, 1.164),
    )
  }
  for (let side of [-1, 1]) {
    for (let z of [-11.8, -6.3, 0.4, 6.9, 12.2]) {
      let x = side * 8.14
      trail(x, 12.6, z, 0.82, rand(1.1, 3.3))
      for (let j = 0; j < 6; j++)
        foliage(x + rand(-0.71, 0.71), rand(11.87, 13.04), z + rand(-1.3, 1.3), rand(1.08, 2.02), 9)
    }
    for (let z of [-17, 17]) {
      for (let i = 0; i < 4; i++) {
        let x = side * rand(1.2, 7.3)
        foliage(x, rand(7.62, 8.32), z, 1.52, 22)
      }
    }
  }
  // Water lilies, reeds, and a scatter of fallen leaves
  function lily(x, z, s) {
    b.ball('pollen', x, 0.048, z, 0.25 * s, 1, 8)
    for (let i = 0; i < 13; i++) {
      plant(
        petal,
        'blossom',
        x,
        0.024,
        z,
        (i % 2 ? 0.713 : 1) * s,
        i * 2.412,
        rand(-0.29, 0.33),
        rand(-0.2, 0.2),
        [1, rand(0.42, 0.97), rand(0.64, 1)],
      )
    }
  }
  for (let j = 0; j < 51; j++) {
    const x = pick([-1, 1]) * rand(2.84, 5.659),
      z = rand(-11.63, 11.923)
    if (x * x + z * z < 21) continue
    for (let k = 0; k < rand(3, 10); k++) {
      let xx = x + rand(-0.827, 0.827),
        zz = z + rand(-0.587, 0.661)
      const r = rand(0.08, 0.324)
      plant(pad, 'lily', xx, rand(0.008, 0.019), zz, r, rand(0, TAU), 0, 0, tint())
      if (rand() < 0.151) lily(xx, zz, rand(0.082, 0.142))
    }
  }
  for (let k = 0; k < 940; k++) {
    let x = rand(-8.91, 8.91),
      z = rand(-13.9, 13.9),
      y = 0.024
    if (x * x + z * z < 20) continue
    if (Math.abs(x) > 6.661 || Math.abs(z) > 13.35) y = 0.604
    if (Math.abs(x) < 3.4 && rand() < 0.74) continue
    plant(
      leaf,
      'vine',
      x,
      y,
      z,
      rand(0.067, 0.214),
      rand(0, TAU),
      rand(-0.08, 0.088),
      0,
      pick([
        [6.1, 0.89, 0.16],
        [7.1, 2.12, 0.47],
        [3.832, 1.55, 0.31],
        [0.96, 1.11, 0.92],
      ]),
    )
  }
  b.end()
  return g
}
