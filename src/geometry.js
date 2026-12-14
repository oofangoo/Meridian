import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const pi = Math.PI,
  TAU = 2 * pi,
  { sin, cos, pow } = Math
export const V = (...v) => new T.Vector3(...v)
let seed = 40922
export function rand(l = 0, h = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return l + (h - l) * (seed / 4294967296)
}
export const pick = (a) => a[Math.floor(rand(0, a.length))]
export const group = (obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  let g = new T.Group()
  obj.add(g)
  g.position.set(x, y, z)
  g.rotation.set(rx, ry, rz, 'YXZ')
  return g
}
const cache = {},
  geom = (id, fn) => cache[id] || (cache[id] = fn())
const cube = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 6, 1, true)
const mat = new T.Matrix4(),
  normalMat = new T.Matrix3(),
  v = V(),
  n = V(),
  q = new T.Quaternion(),
  u = V(0, 1, 0)
const Q = (rx, ry, rz) => q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
const origin = new T.Matrix4()
function buffer(g) {
  const b = new T.BufferGeometry()
  for (const [k, l] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ])
    if (g[k]?.length) b.setAttribute(k, new T.Float32BufferAttribute(g[k], l))
  b.setIndex(g.index)
  if (!g.normal?.length) b.computeVertexNormals()
  return b
}
export function surface(nx, ny, fn) {
  let g = { position: [], uv: [], index: [] }
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const s = i / nx,
        t = j / ny,
        [x, y, z, a = s, b = t] = fn(s, t, i, j)
      g.position.push(x, y, z)
      g.uv.push(a, b)
      const k = i + j * (nx + 1)
      if (i < nx && j < ny) g.index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1)
    }
  return buffer(g)
}
export class Batch {
  constructor(parent, materials) {
    this.parent = parent
    this.materials = materials
    this.chunks = new Map()
    this.frame = origin
  }
  at(x, y, z, ry, fn, rx = 0, rz = 0) {
    const old = this.frame
    this.frame = new T.Matrix4().compose(V(x, y, z), Q(rx, ry, rz), V(1, 1, 1)).premultiply(old)
    fn()
    this.frame = old
  }
  add(
    m,
    geo,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    rot = null,
    shade = 1,
    U = 1,
    W = 1,
    boxUV = false,
  ) {
    let b = this.chunks.get(m)
    if (!b) {
      this.chunks.set(m, (b = { position: [], normal: [], uv: [], color: [], index: [] }))
    }
    const off = b.position.length / 3
    mat.compose(v.set(x, y, z), rot || q.identity(), n.set(sx, sy, sz)).premultiply(this.frame)
    normalMat.getNormalMatrix(mat)
    let { position: p, normal: no, uv: uv } = geo.attributes
    const tr = Array.isArray(shade) ? shade : [shade, shade, shade],
      tiled = this.materials[m].tile
    let su = tiled ? rand() : 0,
      sv = tiled ? rand() : 0,
      du = U,
      dv = W
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mat)
      n.fromBufferAttribute(no, i)
      if (boxUV) {
        let h = Math.abs(n.y) > 0.6
        du = h || Math.abs(n.z) > 0.6 ? sx : sz
        dv = h ? sz : sy
      }
      n.applyNormalMatrix(normalMat).normalize()
      b.position.push(v.x, v.y, v.z)
      b.normal.push(n.x, n.y, n.z)
      b.uv.push(su + uv.getX(i) * du, sv + uv.getY(i) * dv)
      b.color.push(tr[0], tr[1], tr[2])
    }
    if (geo.index) {
      const inds = geo.index.array
      for (let i = 0; i < inds.length; i++) b.index.push(inds[i] + off)
    } else for (let i = 0; i < p.count; i++) b.index.push(i + off)
    if (b.position.length > 250000) this.flush(m)
  }
  box(m, x, y, z, w, h, d, shade = 1, rx = 0, ry = 0, rz = 0) {
    this.add(m, cube, x, y, z, w, h, d, Q(rx, ry, rz), shade, 1, 1, true)
  }
  bevel(m, x, y, z, w, h, d, r = 0.03, shade = 1, ry = 0) {
    const a = geom('b' + [w, h, d, r], () => {
      const a = new RoundedBoxGeometry(w, h, d, 1, r)
      let { uv, normal } = a.attributes
      for (let i = 0; i < uv.count; i++) {
        const Y = Math.abs(normal.getY(i)) > 0.6
        uv.setXY(
          i,
          uv.getX(i) * (Y || Math.abs(normal.getZ(i)) > 0.6 ? w : d),
          uv.getY(i) * (Y ? d : h),
        )
      }
      return a
    })
    this.add(m, a, x, y, z, 1, 1, 1, Q(0, ry, 0), shade)
  }
  cyl(m, x, y, z, r, h, R = r, seg = 32, shade = 1, rx = 0, rz = 0, ry = 0) {
    const a = geom(
      'c' + [Math.round((R / r) * 1000), seg],
      () => new T.CylinderGeometry(R / r, 1, 1, seg),
    )
    this.add(
      m,
      a,
      x,
      y,
      z,
      r,
      h,
      r,
      Q(rx, ry, rz),
      shade,
      this.materials[m].tile ? r * TAU : 1,
      this.materials[m].tile ? Math.max(h, 0.12) : 1,
    )
  }
  ball(m, x, y, z, r, shade = 1, count = 12, h = r, d = r) {
    this.add(
      m,
      geom('s' + count, () => new T.SphereGeometry(1, count, Math.ceil(count * 0.63))),
      x,
      y,
      z,
      r,
      h,
      d,
      null,
      shade,
      this.materials[m].tile ? r * TAU : 1,
      this.materials[m].tile ? h * pi : 1,
    )
  }
  ring(m, x, y, z, r, b, rx = 0, ry = 0, rz = 0, s = 72, k = 7, shade = 1, arc = TAU) {
    const g = geom(
      'r' + [s, k, arc, +(b / r).toFixed(5)],
      () => new T.TorusGeometry(1, b / r, k, s, arc),
    )
    this.add(
      m,
      g,
      x,
      y,
      z,
      r,
      r,
      r,
      Q(rx, ry, rz),
      shade,
      this.materials[m].tile ? r * arc : 1,
      this.materials[m].tile ? b * TAU : 1,
    )
  }
  beam(m, a, b, w, d = 0, shade = 1) {
    let v1 = V(...a),
      v2 = V(...b),
      pos = v1.clone().lerp(v2, 0.5),
      h = v1.distanceTo(v2)
    if (h < 0.0001) return
    this.add(
      m,
      d ? cube : rod,
      pos.x,
      pos.y,
      pos.z,
      w,
      h,
      d || w,
      q.setFromUnitVectors(u, v2.sub(v1).normalize()),
      shade,
      TAU * w,
      h,
      !!d,
    )
  }
  cable(m, pts, r, s = 16, k = 6, shade = 1) {
    const curve = new T.CatmullRomCurve3(pts.map((a) => V(...a)))
    const g = new T.TubeGeometry(curve, s, r, k, false)
    this.add(m, g, 0, 0, 0, 1, 1, 1, null, shade, curve.getLength(), TAU * r)
  }
  lathe(m, x, y, z, points, seg = 64, shade = 1) {
    let g = geom(
      'l' + [points, seg],
      () =>
        new T.LatheGeometry(
          points.map((p) => new T.Vector2(...p)),
          seg,
        ),
    )
    this.add(
      m,
      g,
      x,
      y,
      z,
      1,
      1,
      1,
      null,
      shade,
      points[0][0] * TAU,
      Math.max(0.08, points.at(-1)[1] - points[0][1]),
    )
  }
  flush(key) {
    const data = this.chunks.get(key),
      geom = buffer(data)
    geom.computeBoundingSphere()
    const obj = new T.Mesh(geom, this.materials[key].mat)
    obj.name = key
    this.parent.add(obj)
    this.chunks.delete(key)
  }
  end() {
    for (const key of this.chunks.keys()) this.flush(key)
  }
}
