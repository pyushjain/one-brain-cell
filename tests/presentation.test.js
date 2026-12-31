import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame, step, interviewer } from '../game/simulation.js'
import { buildCharacter } from '../game/character.js'
import { buildWorld } from '../game/world.js'
import { canReach, guidance } from '../game/hud.js'
import { qualityControl } from '../game/graphics.js'
import { handshakePoint } from '../game/handshake.js'
import { Vector3 } from 'three'

test('interview poses separate at close range, reach the same grip and never write to a snapshot', () => {
  const g=createGame(2)
  const world=buildWorld(g)
  const hero=buildCharacter()
  const partner=world.getObjectByName('Interviewer')
  const palm=partner.getObjectByName('Palm')
  const update=t=>{
    world.userData.update(g,t)
    hero.userData.update(g,t,partner.position)
  }
  Object.assign(g.body,{x:1.66,z:-.68})
  step(g,{left:true},1/60)
  assert.equal(g.task,1)
  const original=structuredClone(g)
  for (let f=1;f<=30;f++) update(f/60)
  assert.ok(partner.position.x-g.body.x>1.35)
  const grip=handshakePoint(g.body,'left',partner.position)
  assert.ok(palm.getWorldPosition(new Vector3()).distanceTo(grip)<.17)
  assert.deepEqual(g,original)
  assert.deepEqual(interviewer,{x:2.5,z:-1.8})
})

test('role prompts agree with handshake, speech, chair and item drop ranges',()=>{
  const g=createGame(2)
  Object.assign(g.body,{x:interviewer.x-1.99,z:interviewer.z})
  assert.ok(canReach(g))
  assert.match(guidance(g,['legs'],false).hint,/teammate/i)
  assert.deepEqual(guidance(g,['left'],false).active,['left'])
  step(g,{left:true},1/60)
  assert.deepEqual(guidance(g,['head'],false).active,['talk'])
  step(g,{talk:true},1/60)
  Object.assign(g.body,{x:-1.85,z:-2.2})
  assert.equal(canReach(g),false)
  g.body.x=-1.95
  assert.equal(canReach(g),true)
  const morning=createGame()
  morning.task=1
  Object.assign(morning.items[0],{hand:'right',x:2.26,z:-1.7})
  Object.assign(morning.body,{x:1.49,z:-1.7})
  assert.ok(canReach(morning))
  assert.deepEqual(guidance(morning,['right'],true).active,['right'])
  assert.match(guidance(morning,['left'],true).hint,/teammate/i)
  step(morning,{right:true},1/60)
  assert.equal(morning.results.at(-1),true)
})

test('graphics quality rejects invalid preferences, scales gradually and recovers',()=>{
  const quality=qualityControl()
  assert.equal(quality.name,'high')
  assert.equal(quality.set('invalid'),false)
  const ratio=()=>quality.ratio(1440,900,1)
  assert.equal(ratio(),1)
  let t=0
  for(let i=0;i<250;i++) quality.sample(t+=34)
  assert.ok(ratio()>=.65 && ratio()<.8)
  for(let i=0;i<1150;i++) quality.sample(t+=16.67)
  assert.equal(ratio(),1)
  assert.ok(quality.set('low'))
  assert.equal(quality.options.shadow,0)
  assert.ok(ratio()<1)
  assert.ok(quality.set('ultra'))
  assert.equal(quality.options.post,true)
})

test('a bite follows the last rendered grip and cannot restart from a late snapshot',()=>{
  const g=createGame(3)
  const world=buildWorld(g)
  const slice=world.getObjectByName('pizza')
  Object.assign(g.body,{x:2,z:1.4})
  step(g,{left:true},1/60)
  world.userData.update(g,1)
  step(g,{talk:true},1/60)
  assert.ok(g.items[0].gone)
  const snapshot=structuredClone(g)
  assert.equal(world.userData.update(g,1.1).side,'left')
  const bite=world.userData.update(g,1.36)
  assert.ok(bite.point.y>1.9 && slice.visible)
  assert.equal(world.userData.update(g,1.6),undefined)
  assert.equal(slice.visible,false)
  assert.equal(buildWorld(g).getObjectByName('pizza').visible,false)
  assert.deepEqual(g,snapshot)
})
