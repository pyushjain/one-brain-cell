import * as THREE from 'three'

// Each moving joint owns one batch, including its ink edges. UV seams share
// normals so the cloth and curls shade continuously around the back.
export function joint(parent, name, x = 0, y = 0, z = 0) {
  const node = new THREE.Group()
  node.name = name
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

// [x,y,z,half-width,half-depth] along a planar spine, from base to tip.
function loft(points, sides) {
  const position = [], uv = [], indices = []
  const stride = sides + 1
  points.forEach(([x, y, z, width, depth], row) => {
    const before = points[Math.max(0, row - 1)]
    const after = points[Math.min(row + 1, points.length - 1)]
    const angle = Math.atan2(after[0] - before[0], after[1] - before[1])
    for (let i = 0; i <= sides; i++) {
      const u = i / sides
      const s = Math.sin(u * 2 * Math.PI) * width
      position.push(x + Math.cos(angle) * s, y - Math.sin(angle) * s, z + depth * Math.cos(u * 2 * Math.PI))
      uv.push(u, row / (points.length - 1))
      if (row && i) {
        const j = row * stride + i
        indices.push(j - stride - 1, j - stride, j - 1, j - stride, j, j - 1)
      }
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const normals = geometry.attributes.normal
  const a = new THREE.Vector3(), b = new THREE.Vector3()
  for (let j = 0; j < normals.count; j += stride) {
    a.fromBufferAttribute(normals, j).add(b.fromBufferAttribute(normals, j + sides)).normalize()
    normals.setXYZ(j, a.x, a.y, a.z)
    normals.setXYZ(j + sides, a.x, a.y, a.z)
  }
  return geometry
}

export function sculptor() {
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .73 })
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true })
  const sphere = new THREE.SphereGeometry(1, 16, 10)
  function batch(parent, flat = false) {
    const position = [], normal = [], uv = [], color = [], indices = []
    function add(geometry, tint, edge = 0) {
      const {position: xyz, normal: n, uv: tex} = geometry.attributes
      function layer(offset, rgb) {
        const start = position.length / 3
        const sign = offset ? -1 : 1
        for (let i = 0; i < xyz.count; i++) {
          position.push(xyz.getX(i) + offset * n.getX(i), xyz.getY(i) + offset * n.getY(i), xyz.getZ(i) + offset * n.getZ(i))
          normal.push(n.getX(i) * sign, n.getY(i) * sign, n.getZ(i) * sign)
          uv.push(tex.getX(i), tex.getY(i))
          color.push(rgb.r, rgb.g, rgb.b)
        }
        const index = geometry.index
        const count = index ? index.count : xyz.count
        for (let i = 0; i < count; i++) {
          const j = offset ? count - 1 - i : i
          indices.push(start + (index ? index.getX(j) : j))
        }
      }
      layer(0, new THREE.Color(tint))
      if (edge) layer(edge, new THREE.Color(0x201c38))
    }
    function oval(tint, x, y, z, w, h, d, roll = 0, yaw = 0, edge = 0) {
      add(sphere.clone().scale(w, h, d).rotateZ(roll).rotateY(yaw).translate(x, y, z), tint, edge)
    }
    function sweep(tint, points, edge = 0) {
      add(loft(points, 12), tint, edge)
    }
    function profile(tint, rings, edge = 0, sides = 20) {
      add(loft(rings.map(([y, w, d, z = 0]) => [0, y, z, w, d]), sides), tint, edge)
    }
    function patch(tint, points, z, depth) {
      const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)))
      add(new THREE.ExtrudeGeometry(shape, {depth, bevelSegments: 2, bevelSize: .009, bevelThickness: .009}).translate(0,0,z), tint)
    }
    function finish() {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
      geometry.setIndex(indices)
      const mesh = new THREE.Mesh(geometry, flat ? paint : cloth)
      mesh.name = parent.name + (flat ? ' paint' : ' sculpture')
      parent.add(mesh)
      return mesh
    }
    return { oval, sweep, profile, patch, finish }
  }
  return batch
}
