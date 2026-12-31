import assert from 'node:assert/strict'
import test from 'node:test'
import { controls, createGame, distance, goalAt, interviewer, ROLES, rolesFor, scenes, step, target } from '../game/simulation.js'

const frame = 1 / 60

function play(game, input = {}, frames = 1) {
  for (let i = 0; i < frames; i++) step(game, controls(ROLES, input), frame)
}

function walkTo(game, point) {
  assert.ok(point, 'The active objective has a destination')
  const destination = { x: point.x, z: point.z }
  for (let i = 0; i < 240 && distance(game.body, destination) > 0.18; i++) {
    const { x, z } = game.body
    play(game, { x: destination.x - x, z: destination.z - z })
  }
  assert.ok(distance(game.body, destination) <= 0.18, `Could not walk to ${JSON.stringify(destination)}`)
  play(game, {}, 18)
}

function press(game, button) {
  play(game, { [button]: true })
  play(game)
}

function grab(game, kind, hand = 'left') {
  walkTo(game, target(game))
  press(game, hand)
  assert.ok(game.items.some(item => item.kind === kind && item.hand === hand), `Expected ${hand} hand to hold ${kind}`)
}

function jump(game) {
  press(game, 'jump')
  play(game, {}, 18)
}

function finishBreak(game) {
  for (let i = 0; i < 190 && game.phase === 'break'; i++) play(game)
  assert.notEqual(game.phase, 'break')
}

test('completes all six stages with walking, grabbing, talking and jumping', () => {
  const game = createGame()
  const stages = [
    () => {
      grab(game, 'alarm')
      walkTo(game, target(game))
      press(game, 'left')
    },
    () => {
      grab(game, 'bread')
      walkTo(game, target(game))
      press(game, 'left')
      assert.equal(game.task, 2)
      grab(game, 'coffee')
      press(game, 'talk')
    },
    () => {
      walkTo(game, interviewer)
      press(game, 'right')
      assert.equal(game.task, 1)
      press(game, 'talk')
      assert.equal(game.task, 2)
      walkTo(game, goalAt(scenes[game.stage]))
      jump(game)
    },
    () => {
      for (const [task, food] of ['pizza', 'banana', 'coffee'].entries()) {
        grab(game, food)
        press(game, 'talk')
        assert.equal(game.task, task + 1)
      }
    },
    () => {
      grab(game, 'weight')
      assert.equal(game.task, 1)
      grab(game, 'weight', 'right')
      assert.equal(game.task, 2)
      jump(game)
    },
    () => {
      grab(game, 'pillow')
      walkTo(game, goalAt(scenes[game.stage]))
      jump(game)
    },
  ]

  assert.equal(scenes.length, 6)
  for (const [index, complete] of stages.entries()) {
    assert.equal(game.stage, index)
    assert.equal(game.phase, 'playing')
    const previousScore = game.score
    complete()
    assert.equal(game.phase, 'break', scenes[index].title)
    assert.equal(game.task, scenes[index].tasks.length)
    assert.equal(game.results.length, index + 1)
    assert.equal(game.results[index], true)
    assert.ok(game.score > previousScore)
    finishBreak(game)
  }
  assert.equal(game.phase, 'done')
  assert.deepEqual(game.results, [true, true, true, true, true, true])
  assert.equal(game.employability, 100)
  assert.equal(game.throws, 0)
})

test('timing out advances the day through every stage and then stops the simulation', () => {
  const game = createGame()
  for (const [index, scene] of scenes.entries()) {
    assert.equal(game.stage, index)
    assert.equal(game.task, 0)
    assert.equal(game.clock, scene.limit)
    play(game, {}, scene.limit * 60 - 1)
    assert.equal(game.phase, 'playing')
    play(game, {}, 2)
    assert.equal(game.phase, 'break')
    assert.equal(game.notice, scene.fail)
    assert.deepEqual(game.results, Array(index + 1).fill(false))
    finishBreak(game)
  }

  assert.equal(game.phase, 'done')
  assert.equal(game.score, 0)
  const finalState = structuredClone(game)
  play(game, { x: 1, jump: true, right: true }, 60)
  assert.deepEqual(game, finalState)
})

test('each supported player count assigns every role once and filters inputs by role', () => {
  for (let count = 1; count <= 4; count++) {
    const roles = Array.from({ length: count }, (_, index) => rolesFor(index, count))
    assert.deepEqual(roles.flat().sort(), [...ROLES].sort())
  }

  const input = { x: 3, z: -3, jump: true, lean: 0.25, talk: true, left: true, right: true }
  assert.deepEqual(controls(['legs'], input), { x: 1, z: -1, jump: true })
  assert.deepEqual(controls(['head'], input), { lean: 0.25, talk: true })
  assert.deepEqual(controls(['left'], input), { left: true })
  assert.deepEqual(controls(['right'], input), { right: true })
  assert.deepEqual(controls(ROLES, {
    x: '1', z: Infinity, lean: NaN, jump: 'true', talk: 1, left: [], right: {},
  }), { x: 0, z: 0, lean: 0, jump: false, talk: false, left: false, right: false })
})

test('holding grab keeps the item and pressing again away from the goal throws it', () => {
  const game = createGame()
  walkTo(game, target(game))
  play(game, { left: true }, 60)
  assert.equal(game.task, 1)
  assert.equal(game.throws, 0)
  assert.equal(game.items.find(item => item.kind === 'alarm').hand, 'left')

  play(game)
  press(game, 'left')
  assert.equal(game.items.find(item => item.kind === 'alarm').hand, null)
  assert.equal(game.throws, 1)
  assert.equal(game.task, 0)
})

test('a hard reversal while leaning tips the character, then balance recovers unaided', () => {
  const g = createGame()
  play(g, {}, 90)
  assert.equal(g.falls, 0)
  play(g, { x: -1, lean: 1 }, 30)
  play(g, { x: 1, lean: 1 }, 32)
  assert.equal(g.falls, 1)
  assert.ok(g.body.fall > 0)
  play(g, {}, 150)
  assert.equal(g.body.fall, 0)
  assert.ok(Math.abs(g.body.tilt) < .02)
})

test('stealing the laptop costs the job, even after a good handshake, and lunch still follows', () => {
  const g = createGame(2)
  walkTo(g, g.items.find(item => item.kind === 'laptop'))
  press(g, 'left')
  press(g, 'left')
  play(g, {}, 120)
  walkTo(g, g.items.find(item => item.kind === 'laptop'))
  press(g, 'left')
  assert.equal(g.employability, 30)
  walkTo(g, interviewer)
  press(g, 'right')
  press(g, 'talk')
  walkTo(g, goalAt(scenes[g.stage]))
  jump(g)
  assert.equal(g.phase, 'break')
  assert.equal(g.results[2], false)
  finishBreak(g)
  assert.equal(g.stage, 3)
})
