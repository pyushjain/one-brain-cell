import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function canMerge(mesh) {
  const { geometry, material } = mesh
  // Baking transforms would change the local coordinates used by wood,
  // fabric and other custom shaders. Keep all textured surfaces separate.
  return mesh.constructor === THREE.Mesh && !mesh.children.length &&
    material.constructor === THREE.MeshStandardMaterial &&
    !material.transparent && !Object.values(material).some(v => v?.isTexture) &&
    material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile &&
    !mesh.customDepthMaterial && !mesh.customDistanceMaterial &&
    mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender &&
    !mesh.morphTargetInfluences && !geometry.isInstancedBufferGeometry &&
    geometry.drawRange.start === 0 && geometry.drawRange.count === Infinity
}

function batchGroup(root) {
  const batches = new Map()
  function collect(parent, transform) {
    for (const child of parent.children) {
      // A nested static group gets its own batch. Explicit false opts out
      // moving parts, even if the surrounding furniture is static.
      if (!child.visible || child.userData.static !== undefined || child.userData.update ||
          child.renderOrder || !child.frustumCulled) continue
      if (child.matrixAutoUpdate) child.updateMatrix()
      const local = new THREE.Matrix4().multiplyMatrices(transform, child.matrix)
      if (child.isGroup) {
        collect(child, local)
        continue
      }
      if (!canMerge(child) || local.determinant() <= 0) continue
      const { geometry, material, castShadow, receiveShadow, layers } = child
      const layout = Object.entries(geometry.attributes).map(([name, a]) =>
        [name, a.array.constructor.name, a.itemSize, a.normalized, a.gpuType])
      const key = [material.id, castShadow, receiveShadow, layers.mask, !!geometry.index, ...layout].join('/')
      if (!batches.has(key)) batches.set(key, [])
      batches.get(key).push({mesh:child, local})
    }
  }
  collect(root, new THREE.Matrix4())

  for (const batch of batches.values()) {
    if (batch.length < 2) continue
    // These are fresh, pre-upload geometries. Never mutate or dispose a
    // source buffer that another mesh (including a moving one) may share.
    const geometry = mergeGeometries(batch.map(({mesh, local}) =>
      new THREE.BufferGeometry().copy(mesh.geometry).applyMatrix4(local)))
    if (!geometry) continue
    const { mesh } = batch[0]
    const merged = new THREE.Mesh(geometry, mesh.material)
    merged.castShadow = mesh.castShadow
    merged.receiveShadow = mesh.receiveShadow
    merged.layers.mask = mesh.layers.mask
    for (const {mesh} of batch) mesh.removeFromParent()
    root.add(merged)
  }
}

// Run once on a newly built world, after assigning individual shadow flags.
export function batchScenery(world) {
  const roots = []
  world.traverse(o => {
    if (o.isGroup && o.userData.static === true) roots.push(o)
  })
  roots.forEach(batchGroup)
}
