import * as THREE from 'three'

// Lightweight atmospheric light shafts, practical lamp halos, and gently
// drifting dust motes. Scoped per room so disposeTree frees every buffer.
function beamTexture() {
  const w = 32, h = 64
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const v = (y + .5) / h
    const vertical = Math.sin(v * Math.PI) ** 1.15 * (1 - .45 * v)
    for (let x = 0; x < w; x++) {
      const u = (x + .5) / w * 2 - 1
      const edge = Math.max(0, 1 - u * u) ** 1.8
      const stripe = .78 + .22 * Math.cos(u * Math.PI * 2.5)
      const a = Math.round(255 * edge * vertical * stripe)
      const i = (y * w + x) * 4
      data[i] = data[i + 1] = data[i + 2] = 255
      data[i + 3] = a
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat)
  tex.minFilter = tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

function glowTexture() {
  const sz = 32
  const data = new Uint8Array(sz * sz * 4)
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const dx = (x + .5) / sz * 2 - 1
      const dy = (y + .5) / sz * 2 - 1
      const r = Math.hypot(dx, dy)
      const a = r >= 1 ? 0 : Math.round(255 * Math.pow(1 - r, 2.2))
      const i = (y * sz + x) * 4
      data[i] = data[i + 1] = data[i + 2] = 255
      data[i + 3] = a
    }
  }
  const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat)
  tex.minFilter = tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

const roomMood = [
  // 0: Morning bedroom
  {
    beams: [{ x:-.1, y:1.75, z:-2.15, w:3.1, h:5.3, rz:-.38, rx:.42, color:0xffe2a6, op:.15 }],
    halos: [],
    motes: { color:0xfff1c4, count:24, area:[-4.5, 3.8, -3.5, 2.4], op:.52, size:.11 }
  },
  // 1: Breakfast kitchen
  {
    beams: [{ x:1.15, y:1.85, z:-2.3, w:3.0, h:5.0, rz:-.32, rx:.40, color:0xfff0be, op:.13 }],
    halos: [
      { x:-1.65, y:2.38, z:-3.96, s:1.25, color:0xffe092, op:.22 },
      { x:2.13, y:2.38, z:-3.96, s:1.25, color:0xffe092, op:.22 }
    ],
    motes: { color:0xfff7d6, count:22, area:[-4.6, 4.6, -3.6, 2.2], op:.45, size:.10 }
  },
  // 2: Office interview
  {
    beams: [{ x:-2.25, y:1.8, z:-1.9, w:4.5, h:5.9, rz:-.46, rx:.40, color:0xffe9b0, op:.16 }],
    halos: [
      { x:1.35, y:1.58, z:-4.18, s:1.15, color:0xffd888, op:.28 }
    ],
    motes: { color:0xfff5cb, count:28, area:[-5.4, 2.2, -3.6, 2.4], op:.55, size:.11 }
  },
  // 3: Lunch pizzeria
  {
    beams: [{ x:.85, y:1.95, z:-2.4, w:3.2, h:4.8, rz:-.18, rx:.36, color:0xffdda0, op:.13 }],
    halos: [
      { x:-1.65, y:2.38, z:-3.96, s:1.55, color:0xffc57a, op:.30 },
      { x:2.13, y:2.38, z:-3.96, s:1.55, color:0xffc57a, op:.30 }
    ],
    motes: { color:0xffe8b8, count:22, area:[-4.8, 4.8, -3.6, 2.2], op:.44, size:.10 }
  },
  // 4: Sunset gym
  {
    beams: [
      { x:-3.5, y:1.9, z:-2.0, w:3.1, h:5.8, rz:-.48, rx:.42, color:0xff9658, op:.19 },
      { x:6.0, y:1.9, z:-2.0, w:2.8, h:5.5, rz:-.44, rx:.42, color:0xff9658, op:.15 }
    ],
    halos: [
      { x:0, y:1.85, z:-4.15, s:3.6, color:0x5ce2ff, op:.13 }
    ],
    motes: { color:0xffc987, count:30, area:[-5.4, 5.4, -3.4, 2.6], op:.56, size:.115 }
  },
  // 5: Bedtime bedroom
  {
    beams: [{ x:-.1, y:1.75, z:-2.15, w:3.1, h:5.3, rz:-.38, rx:.42, color:0x9cc0ff, op:.14 }],
    halos: [
      { x:2.09, y:1.48, z:-3.92, s:1.85, color:0xffbd66, op:.46 },
      { x:-7.1, y:1.92, z:-3.24, s:2.45, color:0xffbd66, op:.52 }
    ],
    motes: { color:0xffeaa8, count:26, area:[-5.8, 5.2, -3.6, 2.6], op:.62, size:.12 }
  }
]

export function buildAtmosphere(stageIdx) {
  const mood = roomMood[stageIdx] || roomMood[0]
  const group = new THREE.Group()
  group.name = 'Atmosphere'
  group.userData.static = false

  const beamTex = beamTexture()
  const glowTex = glowTexture()
  const beamGeo = new THREE.PlaneGeometry(1, 1)

  const beamMeshes = mood.beams.map(b => {
    const mat = new THREE.MeshBasicMaterial({
      color: b.color,
      map: beamTex,
      transparent: true,
      opacity: b.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
    const m = new THREE.Mesh(beamGeo, mat)
    m.position.set(b.x, b.y, b.z)
    m.scale.set(b.w, b.h, 1)
    m.rotation.set(b.rx, 0, b.rz)
    m.renderOrder = 3
    group.add(m)
    return { mesh: m, baseOp: b.op }
  })

  const haloSprites = mood.halos.map(h => {
    const mat = new THREE.SpriteMaterial({
      color: h.color,
      map: glowTex,
      transparent: true,
      opacity: h.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    const sp = new THREE.Sprite(mat)
    sp.position.set(h.x, h.y, h.z)
    sp.scale.setScalar(h.s)
    sp.renderOrder = 4
    group.add(sp)
    return { sprite: sp, baseOp: h.op, baseScale: h.s }
  })

  // Gently drifting dust motes / bedtime sparkles in 1 single Points draw call.
  const { count, area, color, op, size } = mood.motes
  const [x0, x1, z0, z1] = area
  const base = new Float32Array(count * 3)
  const pos = new Float32Array(count * 3)
  const phase = new Float32Array(count)
  let seed = 7919 + stageIdx * 997
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  for (let i = 0; i < count; i++) {
    const bx = x0 + rand() * (x1 - x0)
    const by = .35 + rand() * 2.55
    const bz = z0 + rand() * (z1 - z0)
    base[i * 3] = pos[i * 3] = bx
    base[i * 3 + 1] = pos[i * 3 + 1] = by
    base[i * 3 + 2] = pos[i * 3 + 2] = bz
    phase[i] = rand() * Math.PI * 2
  }
  const moteGeo = new THREE.BufferGeometry()
  const moteAttr = new THREE.BufferAttribute(pos, 3)
  moteAttr.setUsage(THREE.DynamicDrawUsage)
  moteGeo.setAttribute('position', moteAttr)
  const moteMat = new THREE.PointsMaterial({
    color,
    map: glowTex,
    size,
    transparent: true,
    opacity: op,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  })
  const motes = new THREE.Points(moteGeo, moteMat)
  motes.renderOrder = 4
  group.add(motes)

  const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }

  return {
    group,
    update(t) {
      if (reduced.matches) return
      for (let i = 0; i < beamMeshes.length; i++) {
        const b = beamMeshes[i]
        b.mesh.material.opacity = b.baseOp * (.92 + .08 * Math.sin(t * .7 + i * 1.9))
      }
      for (let i = 0; i < haloSprites.length; i++) {
        const h = haloSprites[i]
        const pulse = 1 + .05 * Math.sin(t * 2.2 + i * 1.7)
        h.sprite.scale.setScalar(h.baseScale * pulse)
        h.sprite.material.opacity = h.baseOp * (.92 + .08 * Math.sin(t * 2.5 + i))
      }
      for (let i = 0; i < count; i++) {
        const p = phase[i]
        pos[i * 3] = base[i * 3] + Math.sin(t * .42 + p) * .22
        pos[i * 3 + 1] = .32 + ((base[i * 3 + 1] + t * .11 + p * .15) % 2.65)
        pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * .36 + p * 1.3) * .18
      }
      moteAttr.needsUpdate = true
    }
  }
}

// Crisp comic dashed floor ring under the current active objective or goal.
export function createTargetRing(scene) {
  const size = 128
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + .5) / size * 2 - 1
      const dy = (y + .5) / size * 2 - 1
      const r = Math.hypot(dx, dy)
      const angle = Math.atan2(dy, dx)
      const dash = Math.cos(angle * 10)
      const outerInk = r > .70 && r < .97 && dash > -.18
      const innerFill = r > .76 && r < .91 && dash > -.02
      const i = (y * size + x) * 4
      if (innerFill) {
        data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 230
      } else if (outerInk) {
        data[i] = 25; data[i + 1] = 26; data[i + 2] = 52; data[i + 3] = 215
      }
    }
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.generateMipmaps = false
  map.needsUpdate = true

  const mat = new THREE.MeshBasicMaterial({
    color: 0xffdd39,
    map,
    transparent: true,
    opacity: .92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3
  })
  const geo = new THREE.PlaneGeometry(1.75, 1.75)
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'Objective ring'
  mesh.position.y = .034
  mesh.visible = false
  mesh.renderOrder = 2
  scene.add(mesh)

  const yellow = new THREE.Color(0xffdd39)
  const mint = new THREE.Color(0x5ef295)

  return {
    update(destination, near, t, reduced, isGoal) {
      if (!destination) {
        mesh.visible = false
        return
      }
      mesh.visible = true
      mesh.position.set(destination.x, .034, destination.z)
      const base = isGoal ? 1.18 : .74
      const pulse = reduced ? 1 : 1 + .075 * Math.sin(t * (near ? 7.5 : 4.2))
      mesh.scale.setScalar(base * pulse)
      mesh.rotation.y = reduced ? 0 : t * (near ? 1.05 : .48)
      mat.color.copy(near ? mint : yellow)
      mat.opacity = near ? .96 : .82
    },
    dispose() {
      mesh.removeFromParent()
      geo.dispose()
      mat.dispose()
      map.dispose()
    }
  }
}
