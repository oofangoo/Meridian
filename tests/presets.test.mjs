import test from 'node:test'
import assert from 'node:assert/strict'
import { initialShot, labels, views } from '../src/presets.js'

test('gallery URLs select the advertised camera and light', () => {
  for (const [i, name] of ['The Orrery', 'Water Garden', 'The Atlas', 'West Gallery', 'Upper Vault'].entries()) {
    for (const [light, label] of [['golden-hour', 'Golden hour'], ['moonlight', 'Moonlight'], ['rain', 'Rain']]) {
      const shot = initialShot(`?view=${i + 1}&light=${light}`)
      assert.equal(views[shot.current][0], name)
      assert.equal(labels[shot.mood], label)
    }
  }
})

test('ordinary visits and malformed links keep safe defaults for missing or invalid fields', () => {
  for (const search of ['', '?ref=github', '?view=0', '?view=6', '?view=3.5&light=fog']) {
    assert.deepEqual(initialShot(search), { current: 0, mood: 0 })
  }
  assert.deepEqual(initialShot('?view=bad&light=rain'), { current: 0, mood: 2 })
  assert.deepEqual(initialShot('?view=5&light=unknown'), { current: 4, mood: 0 })
})
