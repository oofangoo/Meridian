import * as T from 'three'
import { engine } from './engine.js'
const app = await engine(document.querySelector('canvas'), true)
app.resize(128, 72, 0)
app.cam.position.set(2, 2, 14)
window.bake = (id) => {
  app.lighting(id)
  app.draw(0)
  const data = new Uint16Array(256 * 256 * 4)
  const bytes = new Uint8Array(6 * 128 * 128 * 3)
  for (let face = 0, k = 0; face < 6; face++) {
    app.gl.readRenderTargetPixels(app.cube, 0, 0, 256, 256, data, face)
    for (let j = 0; j < 256; j += 2)
      for (let i = 0; i < 256; i += 2)
        for (let c = 0; c < 3; c++) {
          const a = (j * 256 + i) * 4 + c
          let avg = 0
          for (let p of [0, 4, 1024, 1028]) avg += T.DataUtils.fromHalfFloat(data[a + p]) * 0.25
          bytes[k++] = Math.min(255, Math.round(Math.pow(avg / 32, 0.25) * 255))
        }
  }
  let str = ''
  for (let i = 0; i < bytes.length; i += 4096)
    str += String.fromCharCode(...bytes.subarray(i, i + 4096))
  return btoa(str)
}
document.body.dataset.ready = 'true'
