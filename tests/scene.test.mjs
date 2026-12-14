import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'
import {Group, MeshBasicMaterial} from 'three'
import {clockwork} from '../src/orrery.js'

test('the orrery has six independent, time-addressable drives', () => {
  const group = new Group()
  const fallback = {mat: new MeshBasicMaterial(), tile: false}
  const rig = clockwork(group, new Proxy({}, {get: () => fallback}))
  assert.equal(rig.drives.length, 6)
  const positions = (sec) => {
    rig.update(sec)
    return rig.drives.map(([node]) => node.quaternion.toArray())
  }
  const start = positions(0)
  const later = positions(1)
  for (let i=0; i<start.length; i++) assert.notDeepEqual(start[i],later[i])
  assert.deepEqual(positions(0),start)
  group.traverse((node) => {
    if (!node.isMesh) return
    const {position,normal,uv} = node.geometry.attributes
    assert.equal(normal.count,position.count)
    assert.equal(uv.count,position.count)
    for (const a of [position,normal,uv]) assert.ok(a.array.every(Number.isFinite))
    assert.ok(node.geometry.index.array.every(i=>i<position.count))
  })
})

test('all page assets resolve from a project subpath', () => {
  const page = readFileSync('docs/index.html','utf8')
  const css = readFileSync('docs/style.css','utf8')
  const refs = [...page.matchAll(/(?:src|href|srcset)="([^"]+)"/g),...css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)]
  for(const [,url] of refs) {
    if(/^(data:|https:|#)/.test(url))continue
    assert.ok(!url.startsWith('/'),url)
    assert.ok(statSync('docs/'+url).size>0,url)
  }
  const coast = JSON.parse(readFileSync('docs/assets/coast.json'))
  assert.ok(coast.length>0)
  for(let i=0;i<3;i++) {
    const radiance=readFileSync('docs/assets/glass-'+i+'.rgb')
    assert.equal(radiance.length,6*128*128*3)
    assert.ok(new Set(radiance).size>32)
  }
})
