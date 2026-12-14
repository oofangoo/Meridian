import * as T from 'three'
import { TAU, pi, cos, sin, rand } from './geometry.js'
export function canvasTexture(w, h, draw) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  let ctx = c.getContext('2d')
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = ctx.strokeStyle = 'white'
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 8
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
function circle(ctx, x, y, r, fill = false) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  fill ? ctx.fill() : ctx.stroke()
}
const roman = 'XII I II III IV V VI VII VIII IX X XI'.split(' ')
function seal(c, r) {
  for (const k of [1, 0.98, 0.76, 0.73, 0.43, 0.39]) circle(c, 0, 0, r * k)
  for (let i = 0; i < 120; i++) {
    c.rotate(TAU / 120)
    c.fillRect(-0.8, r * 0.99, 1.6, -r * (i % 5 ? 0.045 : 0.095))
  }
  for (let i = 0; i < 16; i++) {
    c.rotate(pi / 8)
    c.beginPath()
    c.moveTo(-0.073 * r, 0.43 * r)
    c.lineTo(0, r * (i % 2 ? 0.9 : 0.69))
    c.lineTo(0.073 * r, 0.43 * r)
    c.stroke()
    c.lineTo(0, 0.48 * r)
    c.lineTo(0, r * (i % 2 ? 0.9 : 0.69))
    c.fill()
  }
  c.save()
  c.rotate(-0.41)
  c.scale(1, 0.29)
  c.lineWidth *= 2.4
  circle(c, 0, 0, r * 0.84)
  c.restore()
  c.lineWidth = 2
  circle(c, 0, 0, r * 0.27)
  circle(c, 0, 0, r * 0.09, true)
}
export function makeAtlas(land) {
  let globe = canvasTexture(4096, 2048, (c, w, h) => {
    for (let poly of land) {
      c.beginPath()
      for (let [lon, lat] of poly) c.lineTo(((lon + 180) / 360) * w, ((90 - lat) / 180) * h)
      c.closePath()
      c.fillStyle = 'rgb(220,0,0)'
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = 'rgb(255,150,0)'
      c.stroke()
    }
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i <= 72; i++) {
      const major = i % 3 == 0
      c.fillStyle = major ? '#184d00' : '#081000'
      let f = major ? 1.6 : 1
      c.fillRect((i * w) / 72, 0, f, h)
      c.fillRect(0, (i * w) / 72, w, f)
    }
    for (let p of [-66.56, -23.44, 0, 23.44, 66.56]) {
      c.fillStyle = '#306600'
      let y = ((90 - p) / 180) * h
      c.fillRect(0, y - 3, w, 1)
      c.fillRect(0, y, w, 1.6)
      for (let i = 0; i < 720; i++) c.fillRect((i * w) / 720, y, 1, i % 10 ? 4 : 9)
    }
    c.fillStyle = 'rgb(190,195,0)'
    c.strokeStyle = c.fillStyle
    c.textAlign = 'center'
    c.font = 'italic 26px Georgia,serif'
    for (let [a, b, title] of [
      [-30, 25, 'A T L A N T I C V S'],
      [74, -12, 'I N D I C V S'],
      [-140, -8, 'P A C I F I C V S'],
      [158, 25, 'O C E A N V S'],
      [12, -46, 'A V S T R A L I S'],
    ]) {
      c.fillText(title, ((a + 180) / 360) * w, ((90 - b) / 180) * h)
    }
    for (let [a, b] of [
      [-29, -8],
      [85, 6],
      [-129, 29],
      [160, -30],
    ]) {
      c.save()
      c.translate(((a + 180) * w) / 360, ((90 - b) * h) / 180)
      c.lineWidth = 2
      seal(c, 72)
      c.restore()
    }
    for (let i = 0; i < 2200; i++) circle(c, rand(0, w), rand(0, h), rand(0.2, 1.8), true)
  })
  const band = canvasTexture(4096, 128, (c, w, h) => {
    c.font = '52px Georgia,serif'
    c.textAlign = 'center'
    for (let i = 0; i < 720; i++) {
      const x = (i * w) / 720,
        d = i % 10 ? (i % 2 ? 8 : 15) : 28
      c.fillRect(x, 8, 2, d)
      c.fillRect(x, h - 8, 2, -d)
    }
    for (let y of [3, 32, 93, 122]) c.fillRect(0, y, w, 2)
    for (let i = 0; i < 24; i++) {
      let x = ((i + 0.5) * w) / 24
      c.fillText(roman[i % 12], x, 81)
      circle(c, x - w / 48, 64, 8)
      circle(c, x - w / 48, 64, 3, true)
    }
  })
  const cloth = canvasTexture(512, 2048, (c, w, h) => {
    c.lineWidth = 3
    for (let a of [16, 27, 50, 63]) {
      c.strokeRect(a, 5, w - 2 * a, h - 180)
    }
    for (let j of [0, 1])
      for (let y = 40; y < h - 140; y += 28) {
        let x = j ? 38 : w - 38
        c.save()
        c.translate(x, y)
        c.rotate(pi * 0.25)
        c.fillRect(-4, -4, 8, 8)
        c.restore()
      }
    c.translate(256, 740)
    seal(c, 176)
    c.fillRect(-1, -700, 2, 475)
    c.fillRect(-1, 213, 2, 752)
    for (let j = 0; j < 6; j++) {
      circle(c, 0, 285 + j * 105, 22 - j * 2)
      circle(c, 0, 285 + j * 105, 6, true)
    }
    c.translate(0, 1004)
    seal(c, 63)
  })
  let noise = canvasTexture(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h)
    let a = new Float32Array(w * h),
      level = 0
    for (let size = 4; size <= 512; size *= 2) {
      const gr = Float32Array.from({ length: size * size }, () => rand(-1, 1))
      const v = (x, y) => gr[(y % size) * size + (x % size)]
      let mult = Math.pow(0.65, level++)
      for (let i = 0; i < a.length; i++) {
        let x = ((i % w) * size) / w,
          y = (Math.floor(i / w) * size) / w,
          ix = x | 0,
          iy = y | 0
        x -= ix
        y -= iy
        x = x * x * (3 - 2 * x)
        y = y * y * (3 - 2 * y)
        a[i] +=
          ((1 - y) * (v(ix, iy) * (1 - x) + v(ix + 1, iy) * x) +
            y * (v(ix, iy + 1) * (1 - x) + v(ix + 1, iy + 1) * x)) *
          mult
      }
    }
    for (let i = 0; i < a.length; i++) {
      const x = i % w,
        y = (i / w) | 0,
        o = i * 4
      img.data[o] = 128 + (a[y * w + ((x + 1) % w)] - a[y * w + ((x + w - 1) % w)]) * 530
      img.data[o + 1] = 128 + (a[((y + 1) % w) * w + x] - a[((y - 1 + w) % w) * w + x]) * 530
      img.data[o + 2] = 128 + a[i] * 72
      img.data[o + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  })
  return { globe, band, cloth, noise }
}
export const asset = (name) => window.meridianFiles?.[name] || 'assets/' + name
// 128 px linear radiance faces stored with a fourth-root transfer curve.
export async function loadProbe(preset) {
  const data = new Uint8Array(await (await fetch(asset('glass-' + preset + '.rgb'))).arrayBuffer())
  if (data.length !== 294912) throw new Error('Invalid reflection probe')
  const decode = Uint16Array.from({ length: 256 }, (_, i) =>
    T.DataUtils.toHalfFloat(32 * (i / 255) ** 4),
  )
  const faces = []
  let k = 0
  for (let f = 0; f < 6; f++) {
    let rgba = new Uint16Array(128 * 128 * 4)
    for (let j = 0; j < rgba.length; j += 4) {
      rgba[j] = decode[data[k++]]
      rgba[j + 1] = decode[data[k++]]
      rgba[j + 2] = decode[data[k++]]
      rgba[j + 3] = 15360
    }
    faces.push(new T.DataTexture(rgba, 128, 128, T.RGBAFormat, T.HalfFloatType))
  }
  const tex = new T.CubeTexture(faces)
  tex.type = T.HalfFloatType
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}
export async function loadAssets() {
  const loader = new T.TextureLoader(),
    textures = {}
  let names = ['stone', 'moss', 'mosaic', 'brick', 'metal', 'slate', 'floor', 'crack']
  let land = fetch(asset('coast.json')).then((r) => r.json())
  await Promise.all(
    [...names, ...names.map((n) => n + '-n'), 'woods', 'leaves', 'branch', 'fern', 'vine'].map(
      async (name) => {
        const tex = await loader.loadAsync(asset(name + '.webp'))
        textures[name] = tex
        tex.wrapS = tex.wrapT = T.RepeatWrapping
        tex.anisotropy = name == 'woods' ? 1 : 4
      },
    ),
  )
  return Object.assign(textures, makeAtlas(await land))
}
