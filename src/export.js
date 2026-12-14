import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { loadAssets } from './atlas.js'
import { clockwork } from './orrery.js'
const textures = await loadAssets()
const scene = new T.Scene(),
  parent = new T.Group()
scene.name = 'Meridian'
parent.name = 'Orrery'
parent.position.y = 0.65
scene.add(parent)
const m = {}
function material(name, hex, metal, rough, tex = null, tile = 0, light = 0) {
  const params = {
    name,
    color: hex,
    metalness: metal,
    roughness: rough,
    side: T.DoubleSide,
    emissive: light,
  }
  if (tex) {
    const map = tex.clone()
    map.colorSpace = T.SRGBColorSpace
    map.needsUpdate = true
    params.map = map
  }
  m[name] = { tile, mat: new T.MeshStandardMaterial(params) }
}
function transfer(canvas, dark, lit, line) {
  const ctx = canvas.getContext('2d'),
    img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = img.data
  for (let i = 0; i < data.length; i += 4) {
    let u = data[i] / 255,
      v = data[i + 1] / 255
    for (let k = 0; k < 3; k++)
      data[i + k] = ((1 - u) * dark[k] + u * lit[k]) * (1 - v) + v * line[k]
  }
  ctx.putImageData(img, 0, 0)
}
transfer(textures.globe.image, [14, 56, 68], [232, 168, 83], [255, 221, 157])
transfer(textures.band.image, [49, 26, 14], [247, 199, 134], [255, 220, 157])
material('brick', 0xc9b69c, 0.035, 0.75, textures.brick, 0.29)
material('floor', 0xffe9d6, 0.044, 0.48, textures.floor, 0.29)
material('stone', 0xe7dece, 0.026, 0.62, textures.stone, 0.54)
material('slate', 0xc7bcad, 0.11, 0.42, textures.slate, 0.48)
material('gold', 0xf7bb67, 0.78, 0.254)
material('brass', 0xb9773b, 0.73, 0.322)
material('iron', 0x35403f, 0.65, 0.46)
material('black', 0x202022, 0.77, 0.33)
material('gem', 0x21798b, 0.55, 0.19)
material('light', 0xffedd2, 0, 0.36, null, 0, 0xff971a)
material('dial', 0xffffff, 0.42, 0.41, textures.band)
material('earth', 0xffffff, 0.46, 0.335, textures.globe)
const rig = clockwork(parent, m)
rig.mobile.name = 'Celestial sphere'
rig.update(0)
let tracks = []
for (const [i, [node, axis, rate, phase]] of rig.drives.entries()) {
  node.name = ['Ecliptic', 'Earth', 'Polar circle', 'Mercury', 'Venus', 'Mars'][i]
  node.parent.name = node.name + ' axis'
  const times = [],
    values = []
  const turns = Math.round((rate * 144) / (2 * Math.PI))
  for (let j = 0; j <= 288; j++) {
    times.push(j / 2)
    new T.Quaternion()
      .setFromAxisAngle(new T.Vector3(0, 1, 0), phase + (2 * Math.PI * turns * j) / 288)
      .toArray(values, j * 4)
  }
  tracks.push(new T.QuaternionKeyframeTrack(node.uuid + '.quaternion', times, values))
}
const clip = new T.AnimationClip('Sidereal cycle', 144, tracks)
parent.traverse((mesh) => {
  if (!mesh.isMesh) return
  const spec = m[mesh.name]
  if (spec.tile && mesh.material.map) {
    const uv = mesh.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * spec.tile, uv.getY(i) * spec.tile)
  }
  if (!mesh.material.vertexColors) mesh.geometry.deleteAttribute('color')
})
const exporter = new GLTFExporter()
const data = await exporter.parseAsync(scene, { binary: true, trs: true, animations: [clip] })
const link = document.createElement('a')
link.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
link.download = 'Meridian.glb'
link.textContent = 'Save the animated orrery'
document.body.append(link)
