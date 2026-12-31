import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { batchScenery } from '../game/batch.js'
import { surface } from '../game/graphics.js'
import { createGame } from '../game/simulation.js'
import { buildWorld } from '../game/world.js'

// Count one color pass and one directional shadow pass before frustum culling.
function budget(root) {
  let calls = 0, triangles = 0
  root.traverseVisible(mesh => {
    if (!mesh.isMesh) return
    const passes = mesh.castShadow ? 2 : 1
    const { index, attributes } = mesh.geometry
    calls += passes
    triangles += passes * (index || attributes.position).count / 3
  })
  return { calls, triangles }
}

test('office reduces static draw calls by at least two thirds without dropping triangles', () => {
  const world = buildWorld(createGame(2))
  const room = world.getObjectByName('Brain Cell Inc.')
  room.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.transparent) return
    mesh.geometry.computeBoundingSphere()
    const { radius } = mesh.geometry.boundingSphere
    mesh.receiveShadow = true
    mesh.castShadow = radius > .065 && radius < 2.7 && !mesh.material.isMeshBasicMaterial
  })
  const before = budget(room)
  batchScenery(world)
  const after = budget(room)
  assert.ok(after.calls <= before.calls / 3, `${before.calls} → ${after.calls} calls`)
  assert.equal(after.triangles, before.triangles)
})

test('batches preserve nested transforms, shared buffers and per-mesh shadow settings', () => {
  const world = new THREE.Group()
  const room = new THREE.Group()
  room.userData.static = true
  room.position.set(12, 3, 5)
  world.add(room)
  const furniture = new THREE.Group()
  furniture.rotation.y = Math.PI / 2
  furniture.scale.set(2, 1, 3)
  furniture.position.y = 2
  room.add(furniture)
  const material = new THREE.MeshStandardMaterial()
  const geometry = new THREE.BoxGeometry()
  const original = geometry.attributes.position.array.slice()
  const dynamic = new THREE.Mesh(geometry, material)
  world.add(dynamic)
  for (const [x, cast, receive] of [[1,true,true], [3,true,true], [4,true,false], [5,false,true]]) {
    const part = new THREE.Mesh(geometry, material)
    part.position.x = x
    part.castShadow = cast
    part.receiveShadow = receive
    furniture.add(part)
  }
  const bounds = new THREE.Box3().setFromObject(room)
  batchScenery(world)
  const merged = room.children.find(o => o.isMesh)
  assert.equal(merged.material, material)
  assert.ok(merged.castShadow && merged.receiveShadow)
  assert.equal(furniture.children.length, 2)
  assert.equal(dynamic.parent, world)
  assert.deepEqual(geometry.attributes.position.array, original)
  const result = new THREE.Box3().setFromObject(room)
  assert.ok(result.min.distanceTo(bounds.min) < 1e-5)
  assert.ok(result.max.distanceTo(bounds.max) < 1e-5)
})

test('moving, hidden, textured, transparent and custom-shaded scenery stays intact', () => {
  const room = new THREE.Group()
  room.userData.static = true
  const moving = new THREE.Group()
  moving.userData.static = false
  const hidden = new THREE.Group()
  hidden.visible = false
  room.add(moving, hidden)
  const box = new THREE.BoxGeometry()
  const paint = surface('paint', 0xffffff)
  const texture = new THREE.Texture()
  const materials = [surface('wood', 0xffffff), surface('glass', 0xffffff),
    surface('paint', 0xffffff, {map:texture}), surface('paint', 0xffffff, {normalMap:texture})]
  for (let i = 0; i < 2; i++) {
    for (const material of materials) room.add(new THREE.Mesh(box, material))
    moving.add(new THREE.Mesh(box, paint))
    hidden.add(new THREE.Mesh(box, paint))
  }
  const children = room.children.slice()
  batchScenery(room)
  assert.deepEqual(room.children, children)
  assert.equal(moving.children.length, 2)
  assert.equal(hidden.children.length, 2)
})
