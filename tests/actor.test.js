import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { buildCharacter } from '../game/character.js'
import { createGame, goalAt, scenes, step } from '../game/simulation.js'

test('chair jump finishes on the swivel without changing the snapshot or carrying a landing into lunch', () => {
  const g = createGame(2)
  const hero = buildCharacter()
  const chair = goalAt(scenes[g.stage])
  g.task = 2
  Object.assign(g.body, { x:chair.x + 1.35, z:chair.z, yaw:-2.64 })
  for (let i = 0; i < 10 && g.phase === 'playing'; i++) step(g, { jump:true }, 1/60)
  assert.equal(g.phase, 'break')
  const before = structuredClone(g)
  const facing = hero.getObjectByName('Facing')
  const pose = name => facing.worldToLocal(hero.getObjectByName(name).getWorldPosition(new Vector3()))
  hero.userData.update(g, 0)
  assert.ok(hero.position.distanceTo(g.body) < .001)
  const start = facing.rotation.y
  // Render between successive network updates, including across the ±π boundary.
  for (let i = 1; i <= 90; i++) {
    const t = i / 60
    const snapshot = { ...g, clock:3 - Math.floor(i / 3) / 20 }
    const yaw = facing.rotation.y
    hero.userData.update(snapshot, t)
    assert.ok(Math.abs(facing.rotation.y - yaw) < .21)
    if (i === 15) assert.ok(hero.position.y > g.body.y + .4)
    if (i < 60) continue
    assert.ok(Math.abs(hero.position.x - chair.x) < .001)
    assert.ok(Math.abs(hero.position.z - chair.z) < .001)
    const swivel = .55 + .32 * Math.sin(t * 7)
    assert.ok(Math.cos(facing.rotation.y - swivel) > .9999)
    assert.ok(Math.abs(pose('Pelvis').y + hero.position.y - .957) < .01)
    assert.ok(pose('Right sneaker').z > .65)
    assert.ok(pose('Right knee').z > .45)
    assert.ok(pose('right wrist').y > pose('right shoulder').y)
  }
  assert.ok(Math.abs(facing.rotation.y - start) > 2)
  assert.deepEqual(g, before)

  const lunch = createGame(3)
  hero.userData.update(lunch, 1.6)
  assert.ok(hero.position.distanceTo(lunch.body) < .001)
  assert.ok(pose('Pelvis').y > .83)
  assert.ok(pose('Right sneaker').z < .1)
})

test('a failed interview does not seat the character', () => {
  const g = createGame(2)
  const hero = buildCharacter()
  g.task = 2
  g.clock = .001
  step(g, {}, 1/60)
  step(g, {}, 1)
  hero.userData.update(g, 1)
  assert.equal(g.results.at(-1), false)
  assert.ok(hero.position.distanceTo(g.body) < .001)
})
