import * as T from 'three'
import { V, group } from './geometry.js'
import { loadAssets, loadProbe } from './atlas.js'
import { surfaces } from './surface.js'
import { hall } from './hall.js'
import { clockwork } from './orrery.js'
import { horizon, waterPlane, dust } from './elements.js'
import { createPost } from './post.js'
import { garden } from './garden.js'
function shadow(size) {
  const rt = new T.WebGLRenderTarget(size, size, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const depth = new T.DepthTexture(size, size, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  rt.depthTexture = depth
  return rt
}
export async function engine(canvas, bake = false) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  const ctx = gl.getContext(),
    info = ctx.getExtension('WEBGL_debug_renderer_info')
  const software =
    !!info && /SwiftShader|llvmpipe|Software/i.test(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL))
  if (!gl.extensions.has('EXT_color_buffer_float'))
    throw new Error('Floating-point render targets unavailable')
  gl.info.autoReset = false
  const [assets, cached] = await Promise.all([
    loadAssets(),
    bake ? null : Promise.all([0, 1, 2].map(loadProbe)).catch(() => null),
  ])

  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(49, 1, 0.06, 120),
    reflected = cam.clone()
  const staticDepth = shadow(3072),
    movingDepth = shadow(1024)
  const refl = new T.WebGLRenderTarget(32, 32, { type: T.HalfFloatType })
  const cube = new T.WebGLCubeRenderTarget(256, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const probe = new T.CubeCamera(0.1, 96, cube)
  probe.position.set(0, 4.98, 0)
  const sunCam = new T.OrthographicCamera(-24, 24, 24, -24, 0.2, 80),
    dynCam = new T.OrthographicCamera(-4.66, 4.66, 4.66, -4.66, 0.2, 80)
  const val = (value) => ({ value })
  const u = {
    time: val(0),
    night: val(0),
    rain: val(0),
    sun: val(V()),
    sunColor: val(V()),
    hemi: val(V()),
    air: val(V()),
    mirror: val(0),
    baked: val(cached ? 1 : 0),
    capture: val(0),
    probe: val(null),
    pixelSize: val(1),
    lightVP: val(new T.Matrix4()),
    dynamicVP: val(new T.Matrix4()),
    shadowMap0: val(staticDepth.depthTexture),
    shadowMap1: val(movingDepth.depthTexture),
    noiseMap: val(assets.noise),
    reflection: val(refl.texture),
  }
  const materials = surfaces(assets, u)
  const model = group(scene),
    lights = hall(model, materials),
    clock = clockwork(model, materials)
  const plants = garden(model, materials)
  const sky = horizon(scene, u, assets),
    water = waterPlane(scene, u, assets),
    effects = group(scene),
    fx = dust(effects, u, lights)
  const post = createPost(gl, u)
  let previous = -1,
    needsCapture = true
  const sunPass = (target, camera, model) => {
    model.traverse((o) => {
      if (o.isMesh) o.material = o.material.userData.depth
    })
    gl.setRenderTarget(target)
    gl.render(model, camera)
    model.traverse((o) => {
      if (o.isMesh) o.material = o.material.userData.surface
    })
  }
  function lighting(id) {
    if (id === previous) return
    previous = id
    const night = id === 1,
      rain = id === 2
    u.night.value = night ? 1 : 0
    u.rain.value = rain ? 1 : 0
    let settings = night
      ? [
          [0.38, 0.73, -0.78],
          [0.74, 1.454, 3.23],
          [0.047, 0.099, 0.191],
          [0.012, 0.032, 0.083],
        ]
      : rain
        ? [
            [-0.69, 0.712, -0.34],
            [1.19, 1.58, 1.88],
            [0.247, 0.361, 0.439],
            [0.105, 0.164, 0.196],
          ]
        : [
            [-0.91, 0.614, -0.647],
            [8.68, 5.166, 2.089],
            [0.203, 0.31, 0.448],
            [0.068, 0.102, 0.128],
          ]
    u.sun.value.set(...settings[0]).normalize()
    u.sunColor.value.set(...settings[1])
    u.hemi.value.set(...settings[2])
    u.air.value.set(...settings[3])
    for (let [camera, y, mat] of [
      [sunCam, 6, u.lightVP],
      [dynCam, 4.98, u.dynamicVP],
    ]) {
      let center = V(0, y, 0)
      camera.position.copy(u.sun.value).multiplyScalar(40).add(center)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      mat.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    }
    needsCapture = true
  }
  let activity = 0
  function draw(t, driveTime = t) {
    gl.info.reset()
    u.time.value = t
    clock.update(driveTime)
    effects.visible = water.visible = false
    if (needsCapture) {
      needsCapture = false
      clock.mobile.visible = false
      sunPass(staticDepth, sunCam, model)
      if (cached) u.probe.value = cached[previous]
      else {
        clock.mobile.visible = true
        sunPass(movingDepth, dynCam, clock.mobile)
        clock.mobile.visible = false
        u.capture.value = 1
        u.probe.value = null
        probe.update(gl, scene)
        u.probe.value = cube.texture
        u.capture.value = 0
      }
      clock.mobile.visible = true
    }
    sunPass(movingDepth, dynCam, clock.mobile)
    cam.updateMatrixWorld()
    reflected.position.copy(cam.position)
    reflected.position.y *= -1
    reflected.quaternion.copy(cam.quaternion)
    reflected.quaternion.x *= -1
    reflected.quaternion.z *= -1
    reflected.projectionMatrix.copy(cam.projectionMatrix)
    u.mirror.value = 1
    gl.setRenderTarget(refl)
    gl.render(scene, reflected)
    u.mirror.value = 0
    water.visible = effects.visible = true
    fx.drops.visible = !!u.rain.value
    gl.setRenderTarget(post.original)
    gl.render(scene, cam)
    post.render(cam)
  }
  function resize(w, h, quality = 1) {
    w = Math.round(w)
    h = Math.round(h)
    gl.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    u.pixelSize.value = h / 800
    post.resize(w, h, quality)
    let scale = [0.43, 0.655, 0.85][quality]
    refl.setSize(Math.round(w * scale), Math.round(h * scale))
  }
  const cast = new T.Raycaster(),
    plane = new T.Plane(V(0, 1, 0), 0)
  function touch(x, y, t) {
    let pos = V()
    cast.setFromCamera(new T.Vector2(x, y), cam)
    if (
      cast.ray.intersectPlane(plane, pos) &&
      Math.abs(pos.x) < 5.55 &&
      Math.abs(pos.z) < 12.2 &&
      pos.length() > 4.04
    ) {
      water.material.uniforms.tracks.value[activity++ % 8].set(pos.x, pos.z, t)
      return true
    }
    return false
  }
  lighting(0)
  return { cube, gl, cam, resize, lighting, draw, touch, software, post }
}
