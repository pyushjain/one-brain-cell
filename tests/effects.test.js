import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, interviewer, controls, rolesFor } from '../game/simulation.js'
import { captureCues, playCues } from '../game/effects.js'

function watch(g) {
  let previous = captureCues(g)
  return (input = {}, ticks = 1) => {
    for (let i = 0; i < ticks; i++) step(g, input, 1/60)
    const events = []
    const now = captureCues(g)
    playCues(g, previous, now, name=>events.push(name))
    previous = now
    return events
  }
}

test('simultaneous player actions survive interpolation without repeating on duplicate frames', () => {
  const game = createGame(2)
  Object.assign(game.body, { x:interviewer.x, z:interviewer.z+1 })
  const draw = watch(game)
  const input = Object.assign({}, ...[0,1,2,3].map(i=>controls(rolesFor(i,4), { left:true, talk:true })))
  const first = draw(input)
  assert.ok(first.includes('shake'))
  assert.ok(first.includes('talk'))
  assert.deepEqual(draw(input,0), [])
  assert.deepEqual(draw(input,3), [])
})

test('jump, landing and the next attempt are distinct even when frames skip', () => {
  const game = createGame()
  const draw = watch(game)
  const events = draw({jump:true}, 3)
  for (let i = 0; i < 20; i++) events.push(...draw({}, 3))
  assert.deepEqual(events, ['jump', 'land'])
  const replay = createGame()
  step(replay, {jump:true}, 1/60)
  playCues(replay, undefined, captureCues(replay), ()=>assert.fail('initial frame played a stale cue'))
  playCues(replay, captureCues(createGame(2)), captureCues(replay), ()=>assert.fail('stage change played a stale cue'))
})

test('grab, throw, bounce, and a successful drop each have distinct feedback', () => {
  const game = createGame()
  const alarm = game.items[0]
  Object.assign(game.body, { x:alarm.x, z:alarm.z+1 })
  const draw = watch(game)
  assert.deepEqual(draw({left:true}), ['grab', 'progress'])
  draw({},30)
  assert.deepEqual(draw({left:true}), ['throw'])
  const events = []
  for (let i=0; i<80; i++) events.push(...draw())
  assert.ok(events.includes('hit'))
  Object.assign(game.body, { x:alarm.x, z:alarm.z })
  draw({left:true})
  draw()
  Object.assign(game.body, { x:3.5, z:-1.7 })
  assert.deepEqual(draw({left:true}), ['drop', 'win'])
  assert.deepEqual(draw(), [])
})

test('a timed out stage plays failure once and emits no movement during the break', () => {
  const game = createGame()
  const draw = watch(game)
  game.clock = .001
  assert.deepEqual(draw(), ['fail'])
  assert.deepEqual(draw({jump:true, left:true}, 4), [])
})

test('food and coffee each cue once even when the grab and bite share a snapshot', () => {
  const game=createGame(3)
  const draw=watch(game)
  for (const item of game.items.slice(0,3)) {
    Object.assign(game.body,{x:item.x,z:item.z})
    const cues=draw({left:true,talk:true})
    assert.deepEqual(cues,item.kind==='coffee' ? ['drink','win'] : ['eat','progress'])
    assert.deepEqual(draw({},0),[])
    draw()
  }
})

test('a tumble in midair produces a single impact on contact with the floor', () => {
  const game = createGame()
  const draw = watch(game)
  draw({jump:true}, 10)
  game.body.tilt = .9
  const events = draw()
  assert.deepEqual(events, ['fall'])
  for (let i=0; i<65; i++) {
    const next = draw()
    if (next.includes('crash')) assert.equal(game.body.y, 0)
    events.push(...next)
  }
  assert.deepEqual(events, ['fall', 'crash'])
})
