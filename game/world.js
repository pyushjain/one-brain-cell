import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { scenes, interviewer } from './simulation.js'

// Keep all geometries, materials, and DataTextures scoped per buildWorld(g) call
// so the parent can safely dispose the entire returned group on stage transitions.
function createContext() {
  // Bright 4-step toon gradient (no harsh black shadows under Hemisphere + Directional light)
  const gradData = new Uint8Array([
    55, 55, 55, 255,
    93, 93, 93, 255,
    163, 163, 163, 255,
    255, 255, 255, 255
  ])
  const gradientMap = new THREE.DataTexture(gradData, 4, 1, THREE.RGBAFormat)
  gradientMap.minFilter = THREE.NearestFilter
  gradientMap.magFilter = THREE.NearestFilter
  gradientMap.generateMipmaps = false
  gradientMap.needsUpdate = true

  // Soft cool-indigo radial contact shadow texture (pure Uint8Array, no DOM required)
  const sz = 32
  const shadData = new Uint8Array(sz * sz * 4)
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const dx = (x + 0.5) / sz * 2 - 1
      const dy = (y + 0.5) / sz * 2 - 1
      const r = Math.hypot(dx, dy)
      const falloff = r >= 1 ? 0 : Math.pow(1 - r * r, 1.8)
      const idx = (y * sz + x) * 4
      shadData[idx] = 24
      shadData[idx + 1] = 28
      shadData[idx + 2] = 56
      shadData[idx + 3] = Math.round(falloff * 118)
    }
  }
  const shadowTex = new THREE.DataTexture(shadData, sz, sz, THREE.RGBAFormat)
  shadowTex.minFilter = THREE.LinearFilter
  shadowTex.magFilter = THREE.LinearFilter
  shadowTex.generateMipmaps = false
  shadowTex.needsUpdate = true

  const shadowGeo = new THREE.CircleGeometry(1, 20)
  shadowGeo.rotateX(-Math.PI / 2)

  const matCache = new Map()
  const keyOf = (type, color, extra) =>
    extra ? `${type}:${color}:${JSON.stringify(extra)}` : `${type}:${color}`

  function toon(color, extra) {
    const key = keyOf('t', color, extra)
    if (!matCache.has(key)) {
      matCache.set(key, new THREE.MeshToonMaterial({ color, gradientMap, ...extra }))
    }
    return matCache.get(key)
  }

  function gloss(color, extra) {
    const key = keyOf('g', color, extra)
    if (!matCache.has(key)) {
      matCache.set(
        key,
        new THREE.MeshPhongMaterial({
          color,
          specular: 0xe6eef8,
          shininess: 52,
          ...extra
        })
      )
    }
    return matCache.get(key)
  }

  function basic(color, extra) {
    const key = keyOf('b', color, extra)
    if (!matCache.has(key)) {
      matCache.set(key, new THREE.MeshBasicMaterial({ color, ...extra }))
    }
    return matCache.get(key)
  }

  function makeShadow(parent, x, z, rx = 0.55, rz = rx, opacity = 0.9) {
    const mat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
    const m = new THREE.Mesh(shadowGeo, mat)
    m.position.set(x, 0.028, z)
    m.scale.set(rx, 1, rz)
    parent.add(m)
    return m
  }

  function add(parent, geo, mat, pos, rot, scale) {
    const m = new THREE.Mesh(geo, mat)
    if (pos) m.position.set(pos[0], pos[1], pos[2])
    if (rot) m.rotation.set(rot[0], rot[1], rot[2])
    if (scale) m.scale.set(scale[0], scale[1], scale[2])
    parent.add(m)
    return m
  }

  const box = (parent, w, h, d, mat, pos, rot) =>
    add(parent, new THREE.BoxGeometry(w, h, d), mat, pos, rot)

  const rbox = (parent, w, h, d, r, mat, pos, rot, seg = 2) =>
    add(parent, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w * 0.45, h * 0.45, d * 0.45)), mat, pos, rot)

  const cyl = (parent, rt, rb, h, mat, pos, rot, seg = 14) =>
    add(parent, new THREE.CylinderGeometry(rt, rb, h, seg), mat, pos, rot)

  const sph = (parent, r, mat, pos, scale, segW = 14, segH = 10) =>
    add(parent, new THREE.SphereGeometry(r, segW, segH), mat, pos, null, scale)

  const cap = (parent, r, len, mat, pos, rot, seg = 10) =>
    add(parent, new THREE.CapsuleGeometry(r, len, 4, seg), mat, pos, rot)

  const tor = (parent, r, tube, mat, pos, rot, segR = 8, segT = 18) =>
    add(parent, new THREE.TorusGeometry(r, tube, segR, segT), mat, pos, rot)

  return { toon, gloss, basic, makeShadow, add, box, rbox, cyl, sph, cap, tor }
}

// ---------------------------------------------------------------------------
// Shared Dollhouse Architecture & Decor Helpers
// ---------------------------------------------------------------------------

function buildDollhouseShell(ctx, theme) {
  const g = new THREE.Group()

  // Main dollhouse floor slab: top strictly at y = 0.0
  // Playable area is x [-5.5..5.5], z [-3.5..3.5]; room extends cleanly to [-8.4..8.4], [-4.64..4.35]
  ctx.box(g, 16.8, 0.36, 9.0, ctx.toon(theme.floorBase), [0, -0.18, -0.15])

  // Warm dollhouse diorama outer apron / cutaway lip around front & sides (below y = 0)
  ctx.box(g, 17.04, 0.42, 0.22, ctx.toon(theme.apron), [0, -0.22, 4.42])
  ctx.box(g, 0.22, 0.42, 9.16, ctx.toon(theme.apron), [-8.44, -0.22, -0.12])
  ctx.box(g, 0.22, 0.42, 9.16, ctx.toon(theme.apron), [8.44, -0.22, -0.12])

  // Back wall: inner face strictly at z = -4.50, height = 3.5m
  ctx.box(g, 16.8, 3.5, 0.28, ctx.toon(theme.wall), [0, 1.75, -4.64])
  // Top crown cap & baseboard trim (offset cleanly in +Z from -4.50)
  ctx.rbox(g, 17.1, 0.14, 0.38, 0.04, ctx.toon(theme.trim), [0, 3.54, -4.62])
  ctx.box(g, 16.4, 0.18, 0.06, ctx.toon(theme.trim), [0, 0.09, -4.47])

  if (theme.wainscot) {
    ctx.box(g, 16.4, theme.wainscotH || 1.05, 0.04, ctx.toon(theme.wainscot), [
      0,
      (theme.wainscotH || 1.05) * 0.5,
      -4.48
    ])
    ctx.box(g, 16.4, 0.07, 0.08, ctx.toon(theme.trim), [0, theme.wainscotH || 1.05, -4.45])
  }

  // Low cutaway dollhouse side walls at x = +/-8.25:
  // Full 3.5m tall at back corner, sloping smoothly down to a low wainscot rail so
  // camera yaw +/-0.55 rad NEVER gets obstructed.
  const wallShape = new THREE.Shape()
  wallShape.moveTo(-4.64, 0)
  wallShape.lineTo(4.35, 0)
  wallShape.lineTo(4.35, 0.34)
  wallShape.lineTo(0.8, 0.68)
  wallShape.lineTo(-1.8, 1.45)
  wallShape.lineTo(-3.4, 3.5)
  wallShape.lineTo(-4.64, 3.5)
  wallShape.closePath()

  const sideGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.24,
    bevelEnabled: false
  })
  // Rotate so shape's X maps to world +Z and shape's Y maps to world +Y
  // RotateY(-PI/2): local (x, y, z) -> world (-z, y, x)
  sideGeo.rotateY(-Math.PI / 2)

  const leftWall = new THREE.Mesh(sideGeo, ctx.toon(theme.sideWall || theme.wall))
  leftWall.position.set(-8.16, 0, 0)
  g.add(leftWall)

  const rightWall = new THREE.Mesh(sideGeo, ctx.toon(theme.sideWall || theme.wall))
  rightWall.position.set(8.4, 0, 0)
  g.add(rightWall)

  // Low side baseboards
  ctx.box(g, 0.06, 0.16, 8.85, ctx.toon(theme.trim), [-8.13, 0.08, -0.1])
  ctx.box(g, 0.06, 0.16, 8.85, ctx.toon(theme.trim), [8.13, 0.08, -0.1])

  return g
}

function buildPlankFloor(ctx, parent, colors) {
  // Non-overlapping wood planks at y = 0.004 (top 0.008) clipped cleanly to [-8.08, 8.08]
  const plankD = 0.86
  const stepX = 2.72
  const gap = 0.04
  const minX = -8.08
  const maxX = 8.08
  for (let row = 0; row < 10; row++) {
    const z = -4.02 + row * 0.9
    const shift = (row % 2) * (stepX * 0.5)
    for (let col = -4; col <= 3; col++) {
      const x0 = Math.max(minX, col * stepX + shift + gap * 0.5)
      const x1 = Math.min(maxX, (col + 1) * stepX + shift - gap * 0.5)
      const w = x1 - x0
      if (w < 0.25) continue
      const c = colors[(row * 3 + col + 16) % colors.length]
      ctx.box(parent, w, 0.008, plankD, ctx.toon(c), [(x0 + x1) * 0.5, 0.004, z])
    }
  }
}

function buildCheckerFloor(ctx, parent, c1, c2, tileSize = 1.0) {
  const cols = Math.floor(16.0 / tileSize)
  const rows = Math.floor(8.6 / tileSize)
  const startX = -((cols - 1) * tileSize) * 0.5
  const startZ = -4.35 + tileSize * 0.5
  const g1 = new THREE.BoxGeometry(tileSize - 0.025, 0.008, tileSize - 0.025)
  const m1 = ctx.toon(c1)
  const m2 = ctx.toon(c2)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.add(parent, g1, (r + c) % 2 === 0 ? m1 : m2, [
        startX + c * tileSize,
        0.004,
        startZ + r * tileSize
      ])
    }
  }
}

function buildRug(ctx, parent, x, z, w, d, mainColor, borderColor, stripeColor, rounded = false) {
  const rg = new THREE.Group()
  rg.position.set(x, 0, z)
  if (rounded) {
    const outer = new THREE.CylinderGeometry(1, 1, 0.016, 28)
    ctx.add(rg, outer, ctx.toon(borderColor), [0, 0.012, 0], null, [w * 0.5, 1, d * 0.5])
    ctx.add(rg, outer, ctx.toon(mainColor), [0, 0.016, 0], null, [w * 0.44, 1, d * 0.42])
    if (stripeColor) {
      ctx.add(rg, outer, ctx.toon(stripeColor), [0, 0.019, 0], null, [w * 0.28, 1, d * 0.26])
    }
  } else {
    ctx.rbox(rg, w, 0.016, d, 0.06, ctx.toon(borderColor), [0, 0.012, 0], null, 1)
    ctx.rbox(rg, w - 0.28, 0.006, d - 0.28, 0.04, ctx.toon(mainColor), [0, 0.020, 0], null, 1)
    if (stripeColor) {
      ctx.box(rg, w - 0.56, 0.004, 0.18, ctx.toon(stripeColor), [0, 0.023, -d * 0.26])
      ctx.box(rg, w - 0.56, 0.004, 0.18, ctx.toon(stripeColor), [0, 0.023, d * 0.26])
    }
  }
  parent.add(rg)
  return rg
}

function buildWindow(ctx, parent, opts) {
  const {
    x,
    y,
    w,
    h,
    skyColor = 0x80d8ff,
    frameColor = 0xffffff,
    curtainColor = null,
    mode = 'morning', // 'morning' | 'midday' | 'sunset' | 'night' | 'city'
    blindsColor = null
  } = opts
  const wg = new THREE.Group()
  wg.position.set(x, y, -4.48)

  // Sky backdrop strictly in front of back wall (-4.50)
  ctx.box(wg, w - 0.14, h - 0.14, 0.02, ctx.basic(skyColor), [0, 0, 0.015])

  const twinkles = []
  if (mode === 'morning' || mode === 'midday') {
    // Cheerful sun + puffy clouds
    const sunX = mode === 'morning' ? -w * 0.24 : w * 0.22
    const sunY = mode === 'morning' ? h * 0.18 : h * 0.24
    ctx.cyl(wg, 0.22, 0.22, 0.02, ctx.basic(0xfff176), [sunX, sunY, 0.035], [Math.PI / 2, 0, 0], 14)
    const cloudMat = ctx.basic(0xffffff)
    for (const [cx, cy, s] of [[w * 0.18, -h * 0.08, 1], [-w * 0.12, -h * 0.18, 0.8]]) {
      ctx.sph(wg, 0.18 * s, cloudMat, [cx, cy, 0.04], [1.3, 0.8, 0.25], 10, 8)
      ctx.sph(wg, 0.14 * s, cloudMat, [cx - 0.16 * s, cy - 0.03, 0.04], [1.1, 0.75, 0.25], 8, 8)
      ctx.sph(wg, 0.15 * s, cloudMat, [cx + 0.17 * s, cy - 0.02, 0.04], [1.1, 0.75, 0.25], 8, 8)
    }
  } else if (mode === 'sunset') {
    // Warm golden-hour gradient bands & setting sun
    ctx.box(wg, w - 0.16, h * 0.45, 0.015, ctx.basic(0xffb56b), [0, -h * 0.22, 0.028])
    ctx.cyl(wg, 0.28, 0.28, 0.02, ctx.basic(0xffe066), [0, -h * 0.12, 0.04], [Math.PI / 2, 0, 0], 16)
    ctx.sph(wg, 0.18, ctx.basic(0xffd4b2), [-w * 0.25, h * 0.12, 0.042], [1.7, 0.55, 0.2], 10, 8)
    ctx.sph(wg, 0.15, ctx.basic(0xffd4b2), [w * 0.26, h * 0.08, 0.042], [1.5, 0.5, 0.2], 10, 8)
  } else if (mode === 'night') {
    // Deep starry sky + glowing crescent moon
    ctx.cyl(wg, 0.23, 0.23, 0.02, ctx.basic(0xfff1a8), [w * 0.2, h * 0.2, 0.035], [Math.PI / 2, 0, 0], 16)
    ctx.cyl(wg, 0.19, 0.19, 0.022, ctx.basic(skyColor), [w * 0.26, h * 0.24, 0.042], [Math.PI / 2, 0, 0], 16)
    const starPositions = [
      [-0.32, 0.26], [-0.14, 0.12], [-0.26, -0.08], [0.02, 0.28],
      [0.08, -0.15], [0.3, -0.08], [-0.04, 0.04]
    ]
    for (const [sx, sy] of starPositions) {
      const star = ctx.sph(wg, 0.042, ctx.basic(0xfff7c2), [sx * w, sy * h, 0.042], [1, 1, 0.3], 6, 6)
      twinkles.push(star)
    }
  } else if (mode === 'city') {
    // Pastel office skyline silhouettes + fluffy cloud
    const towers = [
      [-0.35, 0.28, 0.56, 0x99c2f2],
      [-0.14, 0.24, 0.72, 0x86b2e8],
      [0.08, 0.30, 0.48, 0xa8cef7],
      [0.30, 0.26, 0.64, 0x8db8eb]
    ]
    for (const [tx, tw, th, tc] of towers) {
      const bh = (h - 0.16) * th
      const bw = (w - 0.2) * tw
      ctx.box(wg, bw, bh, 0.02, ctx.basic(tc), [tx * (w - 0.2), -(h - 0.16) * 0.5 + bh * 0.5, 0.032])
      // Little sunny tower windows
      for (let r = 0; r < 3; r++) {
        ctx.box(wg, bw * 0.22, 0.08, 0.015, ctx.basic(0xe8f6ff), [
          tx * (w - 0.2) - bw * 0.2,
          -(h - 0.16) * 0.5 + bh * (0.28 + r * 0.24),
          0.045
        ])
        ctx.box(wg, bw * 0.22, 0.08, 0.015, ctx.basic(0xe8f6ff), [
          tx * (w - 0.2) + bw * 0.2,
          -(h - 0.16) * 0.5 + bh * (0.28 + r * 0.24),
          0.045
        ])
      }
    }
    ctx.sph(wg, 0.19, ctx.basic(0xffffff), [-w * 0.16, h * 0.28, 0.04], [1.5, 0.7, 0.25], 10, 8)
    ctx.sph(wg, 0.14, ctx.basic(0xffffff), [w * 0.24, h * 0.24, 0.04], [1.4, 0.65, 0.25], 10, 8)
  }

  // Translucent glass diagonal sheen
  const sheenMat = ctx.basic(0xffffff, { transparent: true, opacity: 0.22, depthWrite: false })
  ctx.box(wg, 0.14, h * 0.85, 0.01, sheenMat, [-w * 0.16, 0, 0.06], [0, 0, -0.35])
  ctx.box(wg, 0.06, h * 0.8, 0.01, sheenMat, [-w * 0.03, 0, 0.06], [0, 0, -0.35])

  // Outer frame + mullions
  const fm = ctx.toon(frameColor)
  const ft = 0.11
  ctx.rbox(wg, w + 0.08, ft, 0.13, 0.03, fm, [0, h * 0.5, 0.08])
  ctx.rbox(wg, w + 0.22, ft + 0.03, 0.22, 0.03, fm, [0, -h * 0.5, 0.12]) // windowsill
  ctx.rbox(wg, ft, h, 0.12, 0.03, fm, [-w * 0.5, 0, 0.08])
  ctx.rbox(wg, ft, h, 0.12, 0.03, fm, [w * 0.5, 0, 0.08])
  ctx.box(wg, 0.06, h - 0.1, 0.08, fm, [0, 0, 0.08])
  ctx.box(wg, w - 0.1, 0.06, 0.08, fm, [0, 0.05, 0.08])

  if (blindsColor) {
    // Raised venetian blind valance at top
    const bm = ctx.toon(blindsColor)
    for (let i = 0; i < 3; i++) {
      ctx.box(wg, w - 0.16, 0.06, 0.08, bm, [0, h * 0.42 - i * 0.08, 0.13], [0.25, 0, 0])
    }
  }

  if (curtainColor) {
    const cm = ctx.toon(curtainColor)
    // Curtain rod
    ctx.cyl(wg, 0.028, 0.028, w + 0.65, ctx.gloss(0xf3c669), [0, h * 0.5 + 0.13, 0.18], [0, 0, Math.PI / 2], 10)
    ctx.sph(wg, 0.055, ctx.gloss(0xf3c669), [-w * 0.5 - 0.34, h * 0.5 + 0.13, 0.18])
    ctx.sph(wg, 0.055, ctx.gloss(0xf3c669), [w * 0.5 + 0.34, h * 0.5 + 0.13, 0.18])
    // Draped left & right curtains
    for (const s of [-1, 1]) {
      ctx.rbox(wg, 0.34, h * 0.56, 0.12, 0.08, cm, [s * (w * 0.5 + 0.1), h * 0.22, 0.18], [0, 0, s * -0.06])
      ctx.rbox(wg, 0.38, h * 0.52, 0.13, 0.08, cm, [s * (w * 0.5 + 0.14), -h * 0.24, 0.18], [0, 0, s * 0.08])
      // Tieback ribbon
      ctx.rbox(wg, 0.28, 0.07, 0.16, 0.03, ctx.toon(0xfff5d6), [s * (w * 0.5 + 0.12), -0.02, 0.19])
    }
  }

  parent.add(wg)
  return { group: wg, twinkles }
}

function buildWallClock(ctx, parent, x, y, hour, minute, rimColor = 0xff6b57) {
  const cg = new THREE.Group()
  cg.position.set(x, y, -4.44)

  ctx.cyl(cg, 0.36, 0.36, 0.08, ctx.toon(rimColor), [0, 0, 0.03], [Math.PI / 2, 0, 0], 20)
  ctx.cyl(cg, 0.30, 0.30, 0.04, ctx.toon(0xfffcf2), [0, 0, 0.06], [Math.PI / 2, 0, 0], 20)

  // 4 cardinal ticks
  const tickMat = ctx.toon(0x3a3248)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    ctx.box(cg, 0.03, 0.07, 0.02, tickMat, [Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.085], [0, 0, -a])
  }

  // Hour hand
  const hAngle = -((hour % 12) + minute / 60) * (Math.PI / 6)
  const hPivot = new THREE.Group()
  hPivot.position.set(0, 0, 0.092)
  hPivot.rotation.z = hAngle
  ctx.box(hPivot, 0.036, 0.15, 0.016, tickMat, [0, 0.06, 0])
  cg.add(hPivot)

  // Minute hand
  const mAngle = -(minute / 60) * Math.PI * 2
  const mPivot = new THREE.Group()
  mPivot.position.set(0, 0, 0.098)
  mPivot.rotation.z = mAngle
  ctx.box(mPivot, 0.026, 0.22, 0.016, tickMat, [0, 0.09, 0])
  cg.add(mPivot)

  // Ticking second hand
  const sPivot = new THREE.Group()
  sPivot.position.set(0, 0, 0.105)
  ctx.box(sPivot, 0.014, 0.24, 0.012, ctx.toon(0xff3b47), [0, 0.09, 0])
  cg.add(sPivot)

  ctx.cyl(cg, 0.032, 0.032, 0.03, ctx.gloss(0xffd23f), [0, 0, 0.11], [Math.PI / 2, 0, 0], 10)
  parent.add(cg)
  return sPivot
}

function buildPottedPlant(ctx, parent, x, z, scale = 1, potColor = 0xe07a5f) {
  const pg = new THREE.Group()
  pg.position.set(x, 0, z)
  ctx.makeShadow(parent, x, z, 0.42 * scale, 0.42 * scale, 0.8)

  // Terracotta pot + rim + soil
  ctx.cyl(pg, 0.28 * scale, 0.20 * scale, 0.46 * scale, ctx.toon(potColor), [0, 0.23 * scale, 0], null, 12)
  ctx.cyl(pg, 0.31 * scale, 0.29 * scale, 0.09 * scale, ctx.toon(potColor), [0, 0.45 * scale, 0], null, 12)
  ctx.cyl(pg, 0.25 * scale, 0.25 * scale, 0.04 * scale, ctx.toon(0x5c3d2e), [0, 0.48 * scale, 0], null, 10)

  // Chunky cheerful low-poly foliage leaves
  const leafMat1 = ctx.toon(0x45c47a)
  const leafMat2 = ctx.toon(0x2ea365)
  const stemMat = ctx.toon(0x2d8a55)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    const tilt = 0.35 + (i % 2) * 0.25
    const h = (0.45 + (i % 3) * 0.16) * scale
    const leafGroup = new THREE.Group()
    leafGroup.position.set(0, 0.46 * scale, 0)
    leafGroup.rotation.set(Math.sin(a) * tilt, a, Math.cos(a) * tilt)
    ctx.cyl(leafGroup, 0.025 * scale, 0.03 * scale, h, stemMat, [0, h * 0.5, 0], null, 6)
    ctx.sph(
      leafGroup,
      0.19 * scale,
      i % 2 === 0 ? leafMat1 : leafMat2,
      [0, h, 0],
      [1.2, 0.42, 0.85],
      8,
      6
    )
    pg.add(leafGroup)
  }
  parent.add(pg)
  return pg
}

function buildFramedArt(ctx, parent, x, y, w, h, frameColor, bgColor, motif = 'sun') {
  const fg = new THREE.Group()
  fg.position.set(x, y, -4.45)
  ctx.rbox(fg, w + 0.12, h + 0.12, 0.06, 0.02, ctx.toon(frameColor), [0, 0, 0.02])
  ctx.box(fg, w, h, 0.02, ctx.toon(bgColor), [0, 0, 0.05])
  if (motif === 'sun') {
    ctx.box(fg, w * 0.96, h * 0.36, 0.015, ctx.toon(0x74d680), [0, -h * 0.3, 0.065])
    ctx.cyl(fg, Math.min(w, h) * 0.2, Math.min(w, h) * 0.2, 0.015, ctx.toon(0xffd23f), [w * 0.18, h * 0.18, 0.068], [Math.PI / 2, 0, 0], 12)
  } else if (motif === 'moon') {
    ctx.cyl(fg, Math.min(w, h) * 0.22, Math.min(w, h) * 0.22, 0.015, ctx.toon(0xffe885), [0, h * 0.06, 0.068], [Math.PI / 2, 0, 0], 12)
    ctx.sph(fg, 0.04, ctx.toon(0xffffff), [-w * 0.24, h * 0.22, 0.07], [1, 1, 0.3], 6, 6)
    ctx.sph(fg, 0.035, ctx.toon(0xffffff), [w * 0.25, -h * 0.18, 0.07], [1, 1, 0.3], 6, 6)
  } else if (motif === 'gym') {
    // Bold cartoon dumbbell + lightning bolt graphic
    ctx.box(fg, w * 0.52, 0.07, 0.018, ctx.toon(0xffe047), [0, 0.04, 0.068], [0, 0, 0.22])
    ctx.box(fg, 0.12, 0.28, 0.02, ctx.toon(0xff5252), [-w * 0.24, -0.02, 0.07], [0, 0, 0.22])
    ctx.box(fg, 0.12, 0.28, 0.02, ctx.toon(0xff5252), [w * 0.24, 0.10, 0.07], [0, 0, 0.22])
    ctx.box(fg, w * 0.65, 0.06, 0.016, ctx.toon(0xffffff), [0, -h * 0.28, 0.068])
  }
  parent.add(fg)
}

function buildBookshelf(ctx, parent, x, z, rotY, woodColor = 0xd99b66, height = 2.2) {
  const bg = new THREE.Group()
  bg.position.set(x, 0, z)
  bg.rotation.y = rotY
  ctx.makeShadow(parent, x, z, 0.85, 0.45, 0.8)

  const wm = ctx.toon(woodColor)
  const w = 1.45, d = 0.48
  ctx.rbox(bg, w, height, 0.06, 0.02, wm, [0, height * 0.5, -d * 0.46])
  ctx.rbox(bg, 0.08, height, d, 0.02, wm, [-w * 0.48, height * 0.5, 0])
  ctx.rbox(bg, 0.08, height, d, 0.02, wm, [w * 0.48, height * 0.5, 0])
  const shelves = 4
  const bookColors = [0xff6b6b, 0x4ecdc4, 0xffd166, 0x6b5ce7, 0x56cfe1, 0xff9f43, 0x70d677]
  for (let i = 0; i <= shelves; i++) {
    const sy = 0.1 + (i / shelves) * (height - 0.16)
    ctx.rbox(bg, w, 0.07, d, 0.02, wm, [0, sy, 0])
    if (i < shelves) {
      let bx = -w * 0.39
      for (let b = 0; b < 6; b++) {
        const bw = 0.11 + ((i + b) % 3) * 0.025
        const bh = 0.28 + ((i * 2 + b) % 3) * 0.06
        const lean = b === 5 ? -0.18 : 0
        ctx.rbox(bg, bw, bh, 0.28, 0.015, ctx.toon(bookColors[(i * 5 + b) % bookColors.length]), [
          bx + bw * 0.5,
          sy + 0.04 + bh * 0.5,
          0.02
        ], [0, 0, lean])
        bx += bw + 0.035
        if (bx > w * 0.34) break
      }
    }
  }
  parent.add(bg)
  return bg
}

// ---------------------------------------------------------------------------
// Room 1 & 6: Bedroom (Morning 7:00 AM / Night 10:00 PM)
// ---------------------------------------------------------------------------

function buildBedroom(ctx, root, isNight, anims) {
  const theme = isNight
    ? {
        floorBase: 0xc48b5c,
        apron: 0x6f5585,
        wall: 0xd9d2f2,
        sideWall: 0xcfc7eb,
        trim: 0xf7f2ff,
        wainscot: 0xbeb3e3,
        wainscotH: 0.95
      }
    : {
        floorBase: 0xe3ad73,
        apron: 0xd98a5b,
        wall: 0xffebd0,
        sideWall: 0xfae1be,
        trim: 0xfffaf2,
        wainscot: 0xf8d7ad,
        wainscotH: 0.95
      }

  root.add(buildDollhouseShell(ctx, theme))
  buildPlankFloor(ctx, root, isNight ? [0xc89060, 0xbd8556, 0xd19a6a] : [0xe8b478, 0xdda568, 0xedc087])

  // Cozy central oval bedroom rug
  buildRug(
    ctx,
    root,
    0.1,
    0.25,
    5.8,
    3.6,
    isNight ? 0x9b8ce8 : 0x8de0c6,
    isNight ? 0xffe49e : 0xffa69e,
    isNight ? 0xc2b7f7 : 0xfff3d4,
    true
  )

  // Back window
  const win = buildWindow(ctx, root, {
    x: -1.1,
    y: 2.1,
    w: 2.6,
    h: 1.65,
    skyColor: isNight ? 0x1e285c : 0x82d8ff,
    frameColor: 0xfffdf8,
    curtainColor: isNight ? 0x7b68d6 : 0xff8a7a,
    mode: isNight ? 'night' : 'morning'
  })

  // Tiny succulent on windowsill
  ctx.cyl(root, 0.08, 0.06, 0.12, ctx.toon(0xf4a261), [-1.6, 1.38, -4.34], null, 8)
  ctx.sph(root, 0.09, ctx.toon(0x52c47b), [-1.6, 1.48, -4.34], [1.1, 0.85, 1.1], 8, 6)

  // Back-wall dresser (x = 2.6, z = -4.08 — outside playable z = -3.5)
  const dresser = new THREE.Group()
  dresser.position.set(2.6, 0, -4.08)
  ctx.makeShadow(root, 2.6, -4.08, 1.15, 0.45, 0.75)
  const dWood = ctx.toon(isNight ? 0x9b7ab8 : 0xef9f6e)
  const dTop = ctx.toon(0xfff5e4)
  ctx.rbox(dresser, 1.85, 1.02, 0.68, 0.05, dWood, [0, 0.56, 0])
  ctx.rbox(dresser, 1.96, 0.09, 0.74, 0.03, dTop, [0, 1.09, 0])
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.24, 0.24]) {
      ctx.cyl(dresser, 0.05, 0.04, 0.12, dWood, [sx, 0.06, sz], null, 8)
    }
  }
  for (let r = 0; r < 3; r++) {
    const dy = 0.26 + r * 0.29
    ctx.rbox(dresser, 1.62, 0.22, 0.05, 0.02, ctx.toon(isNight ? 0xb59ad1 : 0xf9bb90), [0, dy, 0.34])
    ctx.sph(dresser, 0.042, ctx.gloss(0xffd23f), [-0.36, dy, 0.39])
    ctx.sph(dresser, 0.042, ctx.gloss(0xffd23f), [0.36, dy, 0.39])
  }
  // Cute bedside lamp on dresser
  ctx.cyl(dresser, 0.11, 0.14, 0.24, ctx.toon(0x65caff), [-0.52, 1.25, 0], null, 12)
  const shadeMat = isNight
    ? ctx.basic(0xfff2a8)
    : ctx.toon(0xffe896)
  ctx.cyl(dresser, 0.15, 0.24, 0.28, shadeMat, [-0.52, 1.50, 0], null, 14)
  // Cute piggy bank on dresser
  ctx.sph(dresser, 0.14, ctx.toon(0xff9eb5), [0.45, 1.25, 0.05], [1.25, 0.95, 0.95], 10, 8)
  ctx.cyl(dresser, 0.05, 0.05, 0.06, ctx.toon(0xff7d9c), [0.60, 1.25, 0.05], [0, 0, Math.PI / 2], 8)
  root.add(dresser)

  // Framed art above dresser + Wall clock
  buildFramedArt(
    ctx,
    root,
    2.6,
    2.45,
    1.15,
    0.85,
    0xfff3d4,
    isNight ? 0x2c336b : 0xa3e4ff,
    isNight ? 'moon' : 'sun'
  )
  const secHand = buildWallClock(ctx, root, 5.4, 2.55, isNight ? 10 : 7, 0, isNight ? 0x7b68d6 : 0xff6b57)

  // Cheerful pennant bunting (morning) or glowing golden fairy lights (night) across upper back wall
  const fairyBulbs = []
  const buntingColors = [0xff6b6b, 0xffd166, 0x65caff, 0x70e090, 0xb58cff]
  for (let i = 0; i < 11; i++) {
    const u = i / 10
    const px = -6.2 + u * 12.4
    const sag = Math.sin(u * Math.PI) * 0.26
    const py = 3.24 - sag
    if (isNight) {
      const bulb = ctx.sph(root, 0.065, ctx.basic(0xffe985), [px, py, -4.38], null, 8, 6)
      fairyBulbs.push(bulb)
    } else {
      ctx.cyl(root, 0.0, 0.14, 0.22, ctx.toon(buntingColors[i % buntingColors.length]), [px, py - 0.1, -4.40], [Math.PI, 0, 0], 3)
    }
  }

  // Left Wing (x = -7.9..-5.9):
  // Stage 0 has a decorative bed here (since interactive bed goal is only in Stage 5);
  // Stage 5 has a cozy reading armchair + floor lamp here so there aren't two beds!
  if (!isNight) {
    // Decorative morning bed in left wing (x = -6.95, z = -1.9)
    const decoBed = new THREE.Group()
    decoBed.position.set(-6.95, 0, -1.9)
    ctx.makeShadow(root, -6.95, -1.9, 1.05, 1.3, 0.8)
    const oak = ctx.toon(0xd68c54)
    ctx.rbox(decoBed, 1.55, 0.34, 2.25, 0.06, oak, [0, 0.28, 0])
    ctx.rbox(decoBed, 1.62, 1.25, 0.14, 0.05, oak, [0, 0.72, -1.12])
    ctx.rbox(decoBed, 1.62, 0.56, 0.12, 0.05, oak, [0, 0.38, 1.12])
    ctx.rbox(decoBed, 1.44, 0.26, 2.1, 0.09, ctx.toon(0xfff9ee), [0, 0.55, 0])
    ctx.rbox(decoBed, 1.48, 0.24, 1.45, 0.1, ctx.toon(0xff7b73), [0, 0.62, 0.32])
    ctx.rbox(decoBed, 1.48, 0.12, 0.32, 0.05, ctx.toon(0xfff1a8), [0, 0.69, -0.34])
    ctx.rbox(decoBed, 0.85, 0.22, 0.45, 0.1, ctx.toon(0x9be2ff), [0, 0.75, -0.76], [0.16, 0, 0])
    root.add(decoBed)

    // Little nightstand beside decorative bed
    ctx.rbox(root, 0.62, 0.62, 0.56, 0.05, ctx.toon(0xf4b678), [-6.95, 0.31, -3.72])
    ctx.cyl(root, 0.08, 0.14, 0.24, ctx.toon(0xffe066), [-6.95, 0.78, -3.72], null, 12)
  } else {
    // Cozy reading armchair & glowing floor lamp in Stage 5 left wing
    const chair = new THREE.Group()
    chair.position.set(-6.95, 0, -1.5)
    chair.rotation.y = 0.55
    ctx.makeShadow(root, -6.95, -1.5, 0.78, 0.75, 0.8)
    const fabric = ctx.toon(0xff9a8b)
    ctx.rbox(chair, 1.15, 0.42, 1.05, 0.14, fabric, [0, 0.35, 0])
    ctx.rbox(chair, 1.15, 0.92, 0.28, 0.12, fabric, [0, 0.86, -0.42])
    ctx.rbox(chair, 0.24, 0.42, 0.95, 0.1, fabric, [-0.52, 0.6, 0.02])
    ctx.rbox(chair, 0.24, 0.42, 0.95, 0.1, fabric, [0.52, 0.6, 0.02])
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.36, 0.36]) {
        ctx.cyl(chair, 0.05, 0.04, 0.18, ctx.toon(0x7c5338), [sx, 0.09, sz], null, 8)
      }
    }
    root.add(chair)

    // Tall warm floor lamp
    ctx.cyl(root, 0.24, 0.26, 0.06, ctx.gloss(0xf3c669), [-7.1, 0.03, -3.3], null, 12)
    ctx.cyl(root, 0.035, 0.04, 1.85, ctx.gloss(0xf3c669), [-7.1, 0.96, -3.3], null, 8)
    ctx.cyl(root, 0.22, 0.36, 0.44, ctx.basic(0xfff1a6), [-7.1, 1.92, -3.3], null, 14)
    ctx.makeShadow(root, -7.1, -3.3, 0.34, 0.34, 0.7)
  }

  // Cute slippers & potted plant in left front corner
  buildPottedPlant(ctx, root, -7.1, 1.8, 1.05, 0xe88d67)
  for (const dz of [-0.18, 0.18]) {
    ctx.rbox(root, 0.34, 0.11, 0.18, 0.05, ctx.toon(0xffb5c2), [-6.35, 0.06, 0.6 + dz], [0, 0.25, 0])
  }

  // Right Wing (x = 5.9..7.9): Pastel wardrobe, pouf, plant
  const ward = new THREE.Group()
  ward.position.set(7.05, 0, -3.15)
  ward.rotation.y = -Math.PI / 2
  ctx.makeShadow(root, 7.05, -3.15, 0.7, 1.05, 0.8)
  const wCol = ctx.toon(isNight ? 0x6f7cc4 : 0x76c7e8)
  ctx.rbox(ward, 1.75, 2.35, 0.82, 0.06, wCol, [0, 1.22, 0])
  ctx.rbox(ward, 1.86, 0.12, 0.9, 0.03, ctx.toon(0xfff7e6), [0, 2.42, 0])
  ctx.box(ward, 0.03, 2.1, 0.04, ctx.toon(0x4b6a88), [0, 1.22, 0.41])
  ctx.sph(ward, 0.05, ctx.gloss(0xffd23f), [-0.12, 1.25, 0.45])
  ctx.sph(ward, 0.05, ctx.gloss(0xffd23f), [0.12, 1.25, 0.45])
  // Storage box on top of wardrobe
  ctx.rbox(ward, 0.62, 0.36, 0.52, 0.04, ctx.toon(0xffc966), [-0.36, 2.66, 0])
  root.add(ward)

  // Cozy knitted beanbag pouf + plant on right side
  ctx.makeShadow(root, 6.95, 0.4, 0.58, 0.58, 0.75)
  ctx.sph(root, 0.52, ctx.toon(isNight ? 0xffcb69 : 0xff8fab), [6.95, 0.34, 0.4], [1.05, 0.72, 1.05], 14, 10)
  buildPottedPlant(ctx, root, 7.1, 2.25, 1.15, 0xf2a65a)

  anims.push((_g, t) => {
    secHand.rotation.z = -t * (Math.PI / 30)
    if (isNight) {
      for (let i = 0; i < win.twinkles.length; i++) {
        const s = 0.75 + 0.35 * Math.sin(t * 2.6 + i * 1.4)
        win.twinkles[i].scale.set(s, s, 0.3)
      }
      for (let i = 0; i < fairyBulbs.length; i++) {
        const s = 0.88 + 0.18 * Math.sin(t * 3.1 + i * 0.9)
        fairyBulbs[i].scale.setScalar(s)
      }
    }
  })
}

// ---------------------------------------------------------------------------
// Room 2 & 4: Kitchen (7:45 AM Breakfast / 1:00 PM Lunch)
// ---------------------------------------------------------------------------

function buildKitchen(ctx, root, isLunch, anims) {
  const theme = {
    floorBase: 0xfff4e0,
    apron: 0x4ca99a,
    wall: 0xfff0b8,
    sideWall: 0xfce7a2,
    trim: 0xffffff,
    wainscot: 0xf7fbff,
    wainscotH: 1.35
  }
  root.add(buildDollhouseShell(ctx, theme))
  buildCheckerFloor(ctx, root, 0xfff9ee, 0xaae6cf, 1.05)

  // Warm coral kitchen runner rug near back counter (flat at y = 0.016)
  buildRug(ctx, root, 0.0, -2.95, 5.2, 1.15, 0xff8a75, 0xfff5de, 0xffd166, false)

  // Kitchen window above sink
  buildWindow(ctx, root, {
    x: 0.3,
    y: 2.22,
    w: 2.5,
    h: 1.45,
    skyColor: isLunch ? 0x62c8ff : 0x8cdbff,
    frameColor: 0xffffff,
    curtainColor: 0xff6b57,
    mode: isLunch ? 'midday' : 'morning'
  })

  // Back wall cabinetry & butcher-block counters (z = -4.12, front at -3.76 — safely behind z = -3.5)
  const cabMat = ctx.toon(0x5ec9b5)
  const doorMat = ctx.toon(0x76d8c5)
  const woodTop = ctx.toon(0xe0ad72)
  const chrome = ctx.gloss(0xe4edf7)

  ctx.rbox(root, 10.6, 0.94, 0.72, 0.04, cabMat, [0, 0.47, -4.12])
  ctx.rbox(root, 10.8, 0.09, 0.78, 0.03, woodTop, [0, 0.98, -4.11])

  // Cabinet doors & silver pulls
  for (const cx of [-4.4, -1.5, 1.9, 3.3, 4.6]) {
    ctx.rbox(root, 1.05, 0.74, 0.04, 0.02, doorMat, [cx, 0.46, -3.75])
    ctx.cyl(root, 0.025, 0.025, 0.16, chrome, [cx + 0.34, 0.56, -3.71], null, 8)
  }

  // Retro Oven & Stovetop at x = -3.0
  ctx.rbox(root, 1.45, 0.94, 0.76, 0.04, ctx.toon(0xff6b57), [-3.0, 0.47, -4.10])
  ctx.rbox(root, 1.12, 0.52, 0.05, 0.03, ctx.toon(0x3a3248), [-3.0, 0.42, -3.71])
  ctx.box(root, 0.88, 0.32, 0.02, ctx.basic(0xffb55a), [-3.0, 0.44, -3.68])
  ctx.cyl(root, 0.028, 0.028, 0.95, chrome, [-3.0, 0.74, -3.67], [0, 0, Math.PI / 2], 10)
  // Stovetop burners
  for (const bx of [-3.35, -2.65]) {
    ctx.cyl(root, 0.22, 0.22, 0.03, ctx.toon(0x2f3445), [bx, 1.03, -4.08], null, 14)
  }
  // Cute red whistling kettle on right burner + animated steam
  ctx.sph(root, 0.22, ctx.gloss(0xff4757), [-2.65, 1.20, -4.08], [1.05, 0.85, 1.05], 12, 10)
  ctx.tor(root, 0.18, 0.03, ctx.toon(0x2d3242), [-2.65, 1.32, -4.08], [0, 0, 0], 6, 14)
  ctx.cyl(root, 0.04, 0.06, 0.18, ctx.gloss(0xff4757), [-2.44, 1.26, -4.08], [0, 0, -0.75], 8)
  const kettleSteam = []
  for (let i = 0; i < 3; i++) {
    const sMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      depthWrite: false
    })
    kettleSteam.push(ctx.sph(root, 0.08, sMat, [-2.36, 1.45 + i * 0.18, -4.08], null, 8, 6))
  }

  // Farmhouse Sink & curved chrome faucet under window (x = 0.3)
  ctx.rbox(root, 1.25, 0.12, 0.56, 0.04, ctx.toon(0xffffff), [0.3, 1.03, -4.11])
  ctx.box(root, 1.04, 0.05, 0.40, ctx.toon(0xb8d8e8), [0.3, 1.08, -4.11])
  ctx.cyl(root, 0.03, 0.04, 0.34, chrome, [0.3, 1.22, -4.34], null, 8)
  ctx.tor(root, 0.12, 0.028, chrome, [0.3, 1.38, -4.22], [0, Math.PI / 2, 0], 8, 12)

  // Floating upper wall shelves with colorful dishware
  for (const sx of [-3.1, 3.6]) {
    ctx.rbox(root, 2.2, 0.08, 0.36, 0.02, woodTop, [sx, 2.25, -4.30])
    ctx.rbox(root, 0.08, 0.22, 0.28, 0.02, ctx.toon(0xffffff), [sx - 0.85, 2.10, -4.34])
    ctx.rbox(root, 0.08, 0.22, 0.28, 0.02, ctx.toon(0xffffff), [sx + 0.85, 2.10, -4.34])
  }
  // Plates & jars on shelves
  for (let i = 0; i < 4; i++) {
    ctx.cyl(root, 0.18, 0.16, 0.04, ctx.toon(i % 2 === 0 ? 0xffffff : 0xffd166), [-3.6, 2.31 + i * 0.045, -4.28], null, 12)
  }
  ctx.cyl(root, 0.13, 0.13, 0.28, ctx.toon(0xff6b8b), [-2.9, 2.43, -4.28], null, 10)
  ctx.cyl(root, 0.11, 0.11, 0.24, ctx.toon(0x65caff), [-2.55, 2.41, -4.28], null, 10)
  ctx.cyl(root, 0.14, 0.14, 0.30, ctx.toon(0x74e08a), [3.1, 2.44, -4.28], null, 10)
  ctx.rbox(root, 0.34, 0.42, 0.16, 0.03, ctx.toon(0xff9f43), [3.8, 2.50, -4.28])
  ctx.rbox(root, 0.26, 0.34, 0.14, 0.03, ctx.toon(0x6b5ce7), [4.22, 2.46, -4.28])

  // Stage-specific counter props (Breakfast vs Lunch)
  if (!isLunch) {
    // Cereal box + milk carton on right back counter
    ctx.rbox(root, 0.32, 0.46, 0.16, 0.02, ctx.toon(0xffd166), [2.5, 1.26, -4.10], [0, -0.2, 0])
    ctx.rbox(root, 0.18, 0.34, 0.18, 0.02, ctx.toon(0xffffff), [2.95, 1.20, -4.08])
    ctx.rbox(root, 0.19, 0.12, 0.19, 0.02, ctx.toon(0x4ea8de), [2.95, 1.32, -4.08])
  } else {
    // Open pizza box + soda cans on right back counter
    ctx.rbox(root, 0.72, 0.08, 0.72, 0.02, ctx.toon(0xf5e6cc), [2.8, 1.07, -4.06], [0, 0.15, 0])
    ctx.rbox(root, 0.72, 0.05, 0.72, 0.02, ctx.toon(0xf5e6cc), [2.8, 1.40, -4.34], [1.15, 0.15, 0])
    ctx.cyl(root, 0.075, 0.075, 0.22, ctx.gloss(0xff4757), [3.55, 1.14, -4.05], null, 10)
    ctx.cyl(root, 0.075, 0.075, 0.22, ctx.gloss(0x38bdf8), [3.76, 1.14, -4.12], null, 10)
  }

  // Wall clock (7:45 AM or 1:00 PM)
  const secHand = buildWallClock(ctx, root, 5.65, 2.55, isLunch ? 1 : 7, isLunch ? 0 : 45, 0x3ec1a8)

  // Left Wing: Chunky retro mint refrigerator + fruit crate
  const fridge = new THREE.Group()
  fridge.position.set(-7.05, 0, -3.1)
  fridge.rotation.y = Math.PI / 2
  ctx.makeShadow(root, -7.05, -3.1, 0.72, 0.78, 0.85)
  ctx.rbox(fridge, 1.22, 2.48, 1.05, 0.16, ctx.toon(0x88e6cf), [0, 1.26, 0], null, 3)
  ctx.box(fridge, 1.16, 0.03, 0.05, ctx.toon(0x4ea898), [0, 1.62, 0.52])
  ctx.rbox(fridge, 0.07, 0.44, 0.09, 0.03, chrome, [0.42, 1.98, 0.56])
  ctx.rbox(fridge, 0.07, 0.62, 0.09, 0.03, chrome, [0.42, 1.12, 0.56])
  // Colorful fridge magnets & sticky notes
  ctx.box(fridge, 0.20, 0.20, 0.02, ctx.toon(0xffe066), [-0.26, 1.95, 0.535], [0, 0, 0.12])
  ctx.box(fridge, 0.18, 0.22, 0.02, ctx.toon(0xff9eb5), [-0.04, 1.85, 0.535], [0, 0, -0.1])
  ctx.sph(fridge, 0.045, ctx.toon(0xff4757), [-0.26, 2.02, 0.55])
  root.add(fridge)

  // Wooden fruit crate on left wing
  ctx.makeShadow(root, -6.95, 1.2, 0.58, 0.5, 0.75)
  ctx.rbox(root, 0.85, 0.52, 0.68, 0.04, woodTop, [-6.95, 0.26, 1.2], [0, 0.18, 0])
  for (const [fx, fz, fc] of [[-7.1, 1.1, 0xff9f1c], [-6.8, 1.12, 0xff4d4d], [-6.95, 1.32, 0x80ed99], [-6.75, 1.34, 0xff9f1c]]) {
    ctx.sph(root, 0.14, ctx.toon(fc), [fx, 0.56, fz], null, 10, 8)
  }

  // Right Wing: Cheerful round cafe breakfast nook table + 2 chairs + sunflower vase
  const nook = new THREE.Group()
  nook.position.set(6.95, 0, -0.8)
  ctx.makeShadow(root, 6.95, -0.8, 0.92, 0.92, 0.75)
  ctx.cyl(nook, 0.78, 0.78, 0.08, ctx.toon(0xfff7e6), [0, 0.86, 0], null, 20)
  ctx.cyl(nook, 0.08, 0.12, 0.84, ctx.toon(0xff6b57), [0, 0.42, 0], null, 12)
  ctx.cyl(nook, 0.42, 0.46, 0.06, ctx.toon(0xff6b57), [0, 0.03, 0], null, 16)
  // Vase & bright sunflowers on table
  ctx.cyl(nook, 0.09, 0.13, 0.26, ctx.toon(0x65caff), [0, 1.03, 0], null, 10)
  for (const [ox, oz] of [[-0.08, 0.05], [0.09, -0.04]]) {
    ctx.cyl(nook, 0.018, 0.018, 0.22, ctx.toon(0x3ab86b), [ox, 1.24, oz], null, 6)
    ctx.sph(nook, 0.11, ctx.toon(0xffd23f), [ox, 1.36, oz], [1, 0.7, 1], 8, 6)
    ctx.sph(nook, 0.05, ctx.toon(0x6b3e26), [ox, 1.38, oz + 0.03], null, 6, 6)
  }
  // Cafe stool chair beside table
  ctx.cyl(nook, 0.28, 0.28, 0.07, ctx.toon(0xffd166), [0.05, 0.52, -1.15], null, 14)
  ctx.cyl(nook, 0.04, 0.05, 0.5, ctx.toon(0xfff7e6), [0.05, 0.25, -1.15], null, 8)
  ctx.rbox(nook, 0.46, 0.36, 0.07, 0.03, ctx.toon(0xffd166), [0.05, 0.82, -1.40])
  root.add(nook)

  buildPottedPlant(ctx, root, 7.05, 1.9, 1.05, 0x5ec9b5)

  anims.push((_g, t) => {
    secHand.rotation.z = -t * (Math.PI / 30)
    for (let i = 0; i < kettleSteam.length; i++) {
      const p = (t * 0.75 + i / kettleSteam.length) % 1
      kettleSteam[i].position.y = 1.36 + p * 0.65
      kettleSteam[i].position.x = -2.35 + Math.sin(t * 2.5 + i * 2) * 0.06
      const s = 0.55 + p * 0.85
      kettleSteam[i].scale.setScalar(s)
      kettleSteam[i].material.opacity = (1 - p) * 0.55
    }
  })
}

// ---------------------------------------------------------------------------
// Room 3: Office (9:30 AM Interview)
// ---------------------------------------------------------------------------

function buildOffice(ctx, root, anims) {
  const theme = {
    floorBase: 0xd9b587,
    apron: 0x3b5984,
    wall: 0xe3f0ff,
    sideWall: 0xd6e6fa,
    trim: 0xffffff,
    wainscot: 0x4f71a3,
    wainscotH: 1.02
  }
  root.add(buildDollhouseShell(ctx, theme))
  buildPlankFloor(ctx, root, [0xdfb98b, 0xd1aa7b, 0xe5c397])

  // Geometric teal-and-cream office carpet rug
  buildRug(ctx, root, 0.0, 0.0, 6.4, 3.8, 0x6ac3d9, 0xfff8ea, 0x4d9fb5, false)

  // Panoramic office window with cheerful pastel city skyline
  buildWindow(ctx, root, {
    x: -2.4,
    y: 2.15,
    w: 3.4,
    h: 1.85,
    skyColor: 0x8cd9ff,
    frameColor: 0xf4f7fc,
    blindsColor: 0xffffff,
    mode: 'city'
  })

  // Startup whiteboard on right back wall with colorful bar chart & sticky notes
  const wb = new THREE.Group()
  wb.position.set(2.8, 2.12, -4.45)
  ctx.rbox(wb, 2.75, 1.52, 0.07, 0.03, ctx.gloss(0xcbd6e6), [0, 0, 0.02])
  ctx.box(wb, 2.55, 1.34, 0.02, ctx.toon(0xffffff), [0, 0, 0.055])
  // Ascending bar chart ("SYNERGY!")
  const bars = [
    [-0.85, 0.34, 0x65caff],
    [-0.55, 0.52, 0x70e090],
    [-0.25, 0.72, 0xffd166],
    [0.05, 0.96, 0xff6b57]
  ]
  for (const [bx, bh, bc] of bars) {
    ctx.box(wb, 0.2, bh, 0.015, ctx.toon(bc), [bx, -0.45 + bh * 0.5, 0.072])
  }
  // Sticky notes on right side of whiteboard
  const stickies = [
    [0.58, 0.34, 0xfff176, 0.08],
    [0.92, 0.32, 0xff9eb5, -0.07],
    [0.60, -0.04, 0x80ed99, -0.05],
    [0.94, -0.06, 0x90e0ef, 0.1]
  ]
  for (const [sx, sy, sc, sr] of stickies) {
    ctx.box(wb, 0.24, 0.24, 0.015, ctx.toon(sc), [sx, sy, 0.074], [0, 0, sr])
  }
  // Marker tray
  ctx.box(wb, 1.6, 0.05, 0.12, ctx.gloss(0xb0becf), [0, -0.74, 0.09])
  ctx.cyl(wb, 0.02, 0.02, 0.18, ctx.toon(0xff4757), [-0.3, -0.70, 0.11], [0, 0, Math.PI / 2], 6)
  ctx.cyl(wb, 0.02, 0.02, 0.18, ctx.toon(0x3872fd), [0.1, -0.70, 0.11], [0, 0, Math.PI / 2], 6)
  root.add(wb)

  // Credenza console behind interviewer (z = -4.12, outside playable z = -3.5)
  const cred = new THREE.Group()
  cred.position.set(2.8, 0, -4.12)
  ctx.makeShadow(root, 2.8, -4.12, 1.35, 0.42, 0.75)
  ctx.rbox(cred, 2.35, 0.88, 0.64, 0.04, ctx.toon(0x526d96), [0, 0.50, 0])
  ctx.rbox(cred, 2.45, 0.08, 0.70, 0.03, ctx.toon(0xe8c396), [0, 0.96, 0])
  for (const lx of [-1.02, 1.02]) {
    ctx.cyl(cred, 0.04, 0.035, 0.12, ctx.gloss(0xdce6f2), [lx, 0.06, 0.2], null, 8)
    ctx.cyl(cred, 0.04, 0.035, 0.12, ctx.gloss(0xdce6f2), [lx, 0.06, -0.2], null, 8)
  }
  // Golden trophy cup + resume folder stack
  ctx.cyl(cred, 0.12, 0.14, 0.08, ctx.toon(0x3a2d3b), [-0.65, 1.04, 0], null, 10)
  ctx.cyl(cred, 0.14, 0.07, 0.24, ctx.gloss(0xffd23f), [-0.65, 1.22, 0], null, 12)
  ctx.tor(cred, 0.08, 0.02, ctx.gloss(0xffd23f), [-0.79, 1.24, 0], [0, 0, 0], 6, 12)
  ctx.tor(cred, 0.08, 0.02, ctx.gloss(0xffd23f), [-0.51, 1.24, 0], [0, 0, 0], 6, 12)
  ctx.rbox(cred, 0.44, 0.08, 0.34, 0.02, ctx.toon(0xffd166), [0.55, 1.04, 0.04], [0, 0.12, 0])
  ctx.rbox(cred, 0.44, 0.08, 0.34, 0.02, ctx.toon(0x80d8ff), [0.58, 1.12, 0.02], [0, -0.08, 0])
  root.add(cred)

  // Wall clock (9:30 AM)
  const secHand = buildWallClock(ctx, root, 5.75, 2.55, 9, 30, 0x3872fd)

  // Left Wing: Bubbling office water cooler + filing cabinet + mustard waiting bench
  const cooler = new THREE.Group()
  cooler.position.set(-7.05, 0, -3.2)
  cooler.rotation.y = Math.PI / 2
  ctx.makeShadow(root, -7.05, -3.2, 0.45, 0.45, 0.8)
  ctx.rbox(cooler, 0.62, 1.15, 0.58, 0.06, ctx.toon(0xf5f9ff), [0, 0.58, 0])
  ctx.box(cooler, 0.34, 0.18, 0.06, ctx.toon(0xd3e0f0), [0, 0.88, 0.28])
  ctx.box(cooler, 0.07, 0.07, 0.08, ctx.toon(0xff4757), [-0.08, 0.96, 0.32])
  ctx.box(cooler, 0.07, 0.07, 0.08, ctx.toon(0x3872fd), [0.08, 0.96, 0.32])
  // Translucent blue water jug + animated rising bubbles
  const jugMat = ctx.gloss(0x66d4ff, { transparent: true, opacity: 0.68 })
  ctx.cyl(cooler, 0.24, 0.24, 0.58, jugMat, [0, 1.48, 0], null, 14)
  ctx.sph(cooler, 0.24, jugMat, [0, 1.74, 0], [1, 0.55, 1], 12, 8)
  const bubbles = []
  for (let i = 0; i < 3; i++) {
    bubbles.push(ctx.sph(cooler, 0.04, ctx.basic(0xffffff), [(i - 1) * 0.07, 1.32 + i * 0.14, 0.04], null, 6, 6))
  }
  root.add(cooler)

  // Filing cabinet with potted plant on top
  ctx.makeShadow(root, -7.05, -1.25, 0.52, 0.52, 0.8)
  ctx.rbox(root, 0.68, 1.28, 0.72, 0.05, ctx.toon(0x65caff), [-7.05, 0.64, -1.25])
  for (let i = 0; i < 3; i++) {
    const dy = 0.26 + i * 0.38
    ctx.rbox(root, 0.05, 0.30, 0.56, 0.02, ctx.toon(0x88d8ff), [-6.70, dy, -1.25])
    ctx.box(root, 0.04, 0.07, 0.18, ctx.gloss(0xffd23f), [-6.66, dy + 0.04, -1.25])
  }

  // Cheerful mustard visitor sofa on left front
  const sofa = new THREE.Group()
  sofa.position.set(-7.0, 0, 1.35)
  sofa.rotation.y = Math.PI / 2
  ctx.makeShadow(root, -7.0, 1.35, 0.65, 1.05, 0.8)
  const sofaMat = ctx.toon(0xffc947)
  ctx.rbox(sofa, 1.85, 0.40, 0.92, 0.12, sofaMat, [0, 0.36, 0])
  ctx.rbox(sofa, 1.85, 0.78, 0.26, 0.10, sofaMat, [0, 0.82, -0.35])
  ctx.rbox(sofa, 0.22, 0.44, 0.88, 0.08, sofaMat, [-0.84, 0.56, 0.02])
  ctx.rbox(sofa, 0.22, 0.44, 0.88, 0.08, sofaMat, [0.84, 0.56, 0.02])
  for (const sx of [-0.74, 0.74]) {
    ctx.cyl(sofa, 0.045, 0.035, 0.18, ctx.toon(0x4b3b36), [sx, 0.09, 0.32], null, 8)
    ctx.cyl(sofa, 0.045, 0.035, 0.18, ctx.toon(0x4b3b36), [sx, 0.09, -0.32], null, 8)
  }
  root.add(sofa)

  // Right Wing: Office bookshelf + espresso break cart + tall plant
  buildBookshelf(ctx, root, 7.05, -2.9, -Math.PI / 2, 0xd8a36e, 2.25)

  // Espresso & donut break cart
  const cart = new THREE.Group()
  cart.position.set(7.0, 0, -0.15)
  ctx.makeShadow(root, 7.0, -0.15, 0.62, 0.72, 0.75)
  ctx.rbox(cart, 0.78, 0.88, 1.05, 0.05, ctx.toon(0xffffff), [0, 0.46, 0])
  ctx.rbox(cart, 0.84, 0.07, 1.12, 0.03, ctx.toon(0xd8a36e), [0, 0.92, 0])
  // Mini espresso machine
  ctx.rbox(cart, 0.38, 0.44, 0.34, 0.05, ctx.gloss(0xff5252), [0.05, 1.17, -0.24])
  ctx.box(cart, 0.24, 0.18, 0.16, ctx.toon(0x2f3542), [-0.12, 1.08, -0.24])
  // Open pink donut box
  ctx.rbox(cart, 0.36, 0.08, 0.36, 0.02, ctx.toon(0xffb5c8), [0, 0.99, 0.26])
  ctx.tor(cart, 0.06, 0.028, ctx.toon(0xff7aa2), [-0.07, 1.05, 0.22], [Math.PI / 2, 0, 0], 6, 10)
  ctx.tor(cart, 0.06, 0.028, ctx.toon(0xffe066), [0.08, 1.05, 0.30], [Math.PI / 2, 0, 0], 6, 10)
  root.add(cart)

  buildPottedPlant(ctx, root, 7.05, 2.05, 1.2, 0x3b6998)

  anims.push((_g, t) => {
    secHand.rotation.z = -t * (Math.PI / 30)
    for (let i = 0; i < bubbles.length; i++) {
      const p = (t * 0.55 + i / bubbles.length) % 1
      bubbles[i].position.y = 1.26 + p * 0.46
    }
  })
}

// ---------------------------------------------------------------------------
// Room 5: Gym (6:00 PM Gym Bro)
// ---------------------------------------------------------------------------

function buildGym(ctx, root, anims) {
  const theme = {
    floorBase: 0x4b5b75,
    apron: 0xff5e5b,
    wall: 0xfff0d8,
    sideWall: 0xf7e4c6,
    trim: 0x354259,
    wainscot: 0x3f4e68,
    wainscotH: 0.72
  }
  root.add(buildDollhouseShell(ctx, theme))
  buildCheckerFloor(ctx, root, 0x526582, 0x485975, 1.2)

  // Sporty court boundary lines & sprint turf strip (y = 0.010, well below shadows at 0.028)
  const lineMat = ctx.toon(0xd8f84d)
  ctx.box(root, 10.6, 0.006, 0.10, lineMat, [0, 0.010, -3.35])
  ctx.box(root, 10.6, 0.006, 0.10, lineMat, [0, 0.010, 3.35])
  ctx.box(root, 0.10, 0.006, 6.7, lineMat, [-5.25, 0.010, 0])
  ctx.box(root, 0.10, 0.006, 6.7, lineMat, [5.25, 0.010, 0])
  const centerRingGeo = new THREE.RingGeometry(1.48, 1.58, 32)
  centerRingGeo.rotateX(-Math.PI / 2)
  ctx.add(root, centerRingGeo, lineMat, [0, 0.011, 0])

  // Rolled-out aqua yoga mat near back center (flat at y = 0.016)
  buildRug(ctx, root, 0, -2.55, 2.5, 0.95, 0x3dd5b0, 0x26b593, null, false)

  // Bold sporty horizontal racing stripes on back wall
  ctx.box(root, 16.3, 0.24, 0.03, ctx.toon(0xff5e5b), [0, 3.08, -4.48])
  ctx.box(root, 16.3, 0.14, 0.03, ctx.toon(0x38bdf8), [0, 2.86, -4.48])

  // High sunset clerestory gym windows flanking the central mirror
  buildWindow(ctx, root, {
    x: -5.2,
    y: 2.38,
    w: 2.5,
    h: 1.05,
    skyColor: 0xff9466,
    frameColor: 0x354259,
    mode: 'sunset'
  })
  buildWindow(ctx, root, {
    x: 5.2,
    y: 2.38,
    w: 2.5,
    h: 1.05,
    skyColor: 0xff9466,
    frameColor: 0x354259,
    mode: 'sunset'
  })

  // Giant gleaming gym wall mirror in center of back wall
  const mirror = new THREE.Group()
  mirror.position.set(0, 1.85, -4.46)
  ctx.rbox(mirror, 5.1, 1.95, 0.08, 0.03, ctx.toon(0x354259), [0, 0, 0.02])
  ctx.box(mirror, 4.86, 1.72, 0.02, ctx.gloss(0xcceeff, { shininess: 110 }), [0, 0, 0.065])
  // Bright diagonal sheen bands across mirror glass
  const mSheen = ctx.basic(0xffffff, { transparent: true, opacity: 0.36, depthWrite: false })
  for (const sx of [-1.45, -1.05, 0.85, 1.25]) {
    ctx.box(mirror, sx === -1.05 || sx === 1.25 ? 0.09 : 0.22, 1.66, 0.01, mSheen, [sx, 0, 0.082], [0, 0, -0.28])
  }
  root.add(mirror)

  // Motivational poster + gym clock (6:00 PM)
  buildFramedArt(ctx, root, -5.2, 1.22, 1.25, 0.82, 0x354259, 0x38bdf8, 'gym')
  const secHand = buildWallClock(ctx, root, 5.2, 1.28, 6, 0, 0xff5e5b)

  // Horizontal dumbbell rack right under the mirror (z = -4.08)
  const rack = new THREE.Group()
  rack.position.set(0, 0, -4.08)
  ctx.makeShadow(root, 0, -4.08, 2.2, 0.38, 0.75)
  const steel = ctx.toon(0x2f3b52)
  ctx.rbox(rack, 3.8, 0.12, 0.52, 0.03, steel, [0, 0.64, 0])
  ctx.rbox(rack, 3.8, 0.10, 0.58, 0.03, steel, [0, 0.26, 0])
  for (const lx of [-1.72, 0, 1.72]) {
    ctx.rbox(rack, 0.12, 0.72, 0.56, 0.03, steel, [lx, 0.36, 0])
  }
  const plateCols = [0xff5e5b, 0xffd166, 0x38bdf8, 0x45d483, 0xa78bfa]
  for (let i = 0; i < 5; i++) {
    const dx = -1.36 + i * 0.68
    ctx.cyl(rack, 0.03, 0.03, 0.44, ctx.gloss(0xdbe6f2), [dx, 0.78, 0], [Math.PI / 2, 0, 0], 8)
    const pm = ctx.toon(plateCols[i])
    ctx.cyl(rack, 0.13, 0.13, 0.09, pm, [dx, 0.78, -0.17], [Math.PI / 2, 0, 0], 8)
    ctx.cyl(rack, 0.13, 0.13, 0.09, pm, [dx, 0.78, 0.17], [Math.PI / 2, 0, 0], 8)
  }
  root.add(rack)

  // Left Wing: Red Squat Rack / Barbell Station + Plyo Jump Box
  const squat = new THREE.Group()
  squat.position.set(-7.0, 0, -2.2)
  squat.rotation.y = Math.PI / 2
  ctx.makeShadow(root, -7.0, -2.2, 0.9, 1.1, 0.85)
  const redFrame = ctx.toon(0xff4f58)
  for (const sx of [-0.72, 0.72]) {
    ctx.rbox(squat, 0.12, 2.35, 0.12, 0.03, redFrame, [sx, 1.18, -0.45])
    ctx.rbox(squat, 0.12, 2.35, 0.12, 0.03, redFrame, [sx, 1.18, 0.45])
    ctx.rbox(squat, 0.12, 0.10, 1.15, 0.03, steel, [sx, 0.06, 0])
  }
  ctx.rbox(squat, 1.56, 0.12, 0.12, 0.03, redFrame, [0, 2.32, -0.45])
  // Loaded barbell resting on hooks
  ctx.cyl(squat, 0.032, 0.032, 2.35, ctx.gloss(0xe4edf7), [0, 1.52, 0.45], [0, 0, Math.PI / 2], 10)
  for (const s of [-1, 1]) {
    ctx.cyl(squat, 0.32, 0.32, 0.08, ctx.toon(0x283247), [s * 0.92, 1.52, 0.45], [0, 0, Math.PI / 2], 14)
    ctx.cyl(squat, 0.25, 0.25, 0.07, ctx.toon(0x38bdf8), [s * 1.02, 1.52, 0.45], [0, 0, Math.PI / 2], 14)
  }
  root.add(squat)

  // Wooden plyo jump box + rolled yoga mats
  ctx.makeShadow(root, -6.95, 0.75, 0.56, 0.52, 0.75)
  ctx.rbox(root, 0.85, 0.72, 0.75, 0.05, ctx.toon(0xe0ad72), [-6.95, 0.36, 0.75], [0, 0.12, 0])
  ctx.rbox(root, 0.26, 0.09, 0.04, 0.02, ctx.toon(0x5c3d2e), [-6.53, 0.52, 0.75], [0, Math.PI / 2 + 0.12, 0])
  for (let i = 0; i < 3; i++) {
    ctx.cyl(root, 0.12, 0.12, 0.95, ctx.toon([0xff6b8b, 0x38bdf8, 0xd8f84d][i]), [-7.1, 0.48, 2.0 + i * 0.28], [0, 0, 0.08], 10)
  }

  // Right Wing: Chunky Cartoon Treadmill + Swaying Yellow Punching Bag
  const tread = new THREE.Group()
  tread.position.set(7.0, 0, -2.25)
  tread.rotation.y = -Math.PI / 2
  ctx.makeShadow(root, 7.0, -2.25, 0.78, 1.12, 0.85)
  ctx.rbox(tread, 1.08, 0.22, 1.85, 0.06, ctx.toon(0xff7a45), [0, 0.14, 0])
  ctx.box(tread, 0.82, 0.06, 1.56, ctx.toon(0x283040), [0, 0.24, 0.06])
  // Console uprights & bright glowing screen
  for (const sx of [-0.46, 0.46]) {
    ctx.rbox(tread, 0.10, 1.32, 0.12, 0.03, steel, [sx, 0.78, -0.72], [0.16, 0, 0])
    ctx.rbox(tread, 0.08, 0.08, 0.65, 0.03, steel, [sx, 1.12, -0.36])
  }
  ctx.rbox(tread, 1.06, 0.48, 0.16, 0.05, steel, [0, 1.46, -0.62], [-0.45, 0, 0])
  ctx.box(tread, 0.72, 0.28, 0.02, ctx.basic(0x52e5ff), [0, 1.48, -0.53], [-0.45, 0, 0])
  root.add(tread)

  // Hanging punching bag on sturdy floor stand (sways smoothly in update)
  const bagStand = new THREE.Group()
  bagStand.position.set(7.0, 0, 0.95)
  ctx.makeShadow(root, 7.0, 0.95, 0.68, 0.68, 0.8)
  ctx.rbox(bagStand, 0.95, 0.10, 0.95, 0.04, steel, [0.15, 0.05, 0])
  ctx.rbox(bagStand, 0.12, 2.35, 0.12, 0.03, steel, [0.52, 1.2, 0])
  ctx.rbox(bagStand, 0.78, 0.12, 0.12, 0.03, steel, [0.22, 2.32, 0])
  const bagPivot = new THREE.Group()
  bagPivot.position.set(-0.08, 2.26, 0)
  ctx.cyl(bagPivot, 0.025, 0.025, 0.32, ctx.gloss(0xdce6f2), [0, -0.16, 0], null, 6)
  ctx.cap(bagPivot, 0.28, 0.96, ctx.toon(0xffd23f), [0, -0.92, 0], null, 12)
  ctx.cyl(bagPivot, 0.29, 0.29, 0.16, ctx.toon(0xff5252), [0, -0.68, 0], null, 12)
  bagStand.add(bagPivot)
  root.add(bagStand)

  // Towel & water-bottle cubby at right front
  ctx.makeShadow(root, 7.05, 2.75, 0.5, 0.5, 0.75)
  ctx.rbox(root, 0.72, 0.92, 0.72, 0.05, ctx.toon(0x38bdf8), [7.05, 0.46, 2.75])
  ctx.cyl(root, 0.11, 0.11, 0.34, ctx.toon(0xffffff), [6.95, 1.03, 2.65], [Math.PI / 2, 0, 0.3], 10)
  ctx.cyl(root, 0.08, 0.08, 0.30, ctx.gloss(0xd8f84d), [7.18, 1.07, 2.86], null, 10)

  anims.push((_g, t) => {
    secHand.rotation.z = -t * (Math.PI / 30)
    bagPivot.rotation.z = Math.sin(t * 1.9) * 0.09
    bagPivot.rotation.x = Math.cos(t * 1.3) * 0.05
  })
}

// ---------------------------------------------------------------------------
// Static Goal Props (exact x, z from scenes[g.stage].goal)
// ---------------------------------------------------------------------------

function buildGoalBasket(ctx, parent, x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  ctx.makeShadow(parent, x, z, 0.64, 0.64, 0.85)

  const bodyGroup = new THREE.Group()
  g.add(bodyGroup)

  const wicker = ctx.toon(0xf2c185)
  const wickerDark = ctx.toon(0xd99e5b)
  ctx.cyl(bodyGroup, 0.52, 0.39, 0.80, wicker, [0, 0.40, 0], null, 16)
  // Dark interior cavity
  ctx.cyl(bodyGroup, 0.45, 0.45, 0.06, ctx.toon(0x7c5333), [0, 0.78, 0], null, 16)
  // Woven horizontal ribs + top rolled rim
  for (const [ry, rad] of [[0.18, 0.425], [0.42, 0.46], [0.64, 0.495]]) {
    ctx.tor(bodyGroup, rad, 0.032, wickerDark, [0, ry, 0], [Math.PI / 2, 0, 0], 6, 18)
  }
  ctx.tor(bodyGroup, 0.52, 0.055, ctx.toon(0xffe0b2), [0, 0.80, 0], [Math.PI / 2, 0, 0], 8, 18)

  // Side rope handles
  for (const s of [-1, 1]) {
    ctx.tor(bodyGroup, 0.12, 0.03, wickerDark, [s * 0.52, 0.72, 0], [0, Math.PI / 2, 0], 6, 12)
  }

  // Cheerful colorful laundry peeking out!
  ctx.sph(bodyGroup, 0.24, ctx.toon(0xff7aa2), [-0.18, 0.82, 0.12], [1.1, 0.75, 0.9], 10, 8)
  ctx.sph(bodyGroup, 0.22, ctx.toon(0x65caff), [0.16, 0.84, -0.10], [1.0, 0.8, 1.1], 10, 8)
  ctx.rbox(bodyGroup, 0.22, 0.30, 0.08, 0.04, ctx.toon(0xffe066), [-0.46, 0.70, 0.24], [0.18, -0.5, 0.35])

  // Muffled alarm tucked inside once dropped in!
  const droppedAlarm = new THREE.Group()
  droppedAlarm.position.set(0.02, 0.85, 0.04)
  ctx.cyl(droppedAlarm, 0.18, 0.18, 0.14, ctx.toon(0xff3b47), [0, 0, 0], [Math.PI / 2, 0, 0], 12)
  ctx.sph(droppedAlarm, 0.08, ctx.gloss(0xffd23f), [-0.14, 0.16, 0], null, 8, 6)
  ctx.sph(droppedAlarm, 0.08, ctx.gloss(0xffd23f), [0.14, 0.16, 0], null, 8, 6)
  droppedAlarm.visible = false
  bodyGroup.add(droppedAlarm)

  parent.add(g)
  let dropTime = null

  return {
    group: g,
    update(state, t) {
      const alarm = state.items?.find(o => o.kind === 'alarm')
      const scored = Boolean(alarm && alarm.gone)
      droppedAlarm.visible = scored
      if (scored) {
        if (dropTime === null) dropTime = t
        const dt = t - dropTime
        const damp = Math.exp(-dt * 2.4)
        bodyGroup.rotation.z = Math.sin(dt * 18) * 0.12 * damp
        bodyGroup.scale.set(1 + Math.sin(dt * 14) * 0.06 * damp, 1 - Math.sin(dt * 14) * 0.06 * damp, 1 + Math.sin(dt * 14) * 0.06 * damp)
        droppedAlarm.rotation.z = Math.sin(t * 20) * 0.08 * damp
      } else {
        dropTime = null
        bodyGroup.rotation.z = 0
        bodyGroup.scale.set(1, 1, 1)
      }
    }
  }
}

function buildGoalToaster(ctx, parent, x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  ctx.makeShadow(parent, x, z, 0.72, 0.56, 0.85)

  // Compact cheerful kitchen island cart putting the toaster right at hand height (y ~ 0.95)
  const cartMat = ctx.toon(0x5ec9b5)
  const topMat = ctx.toon(0xe5b378)
  ctx.rbox(g, 0.96, 0.62, 0.72, 0.05, cartMat, [0, 0.41, 0])
  ctx.rbox(g, 1.06, 0.09, 0.80, 0.03, topMat, [0, 0.75, 0])
  ctx.rbox(g, 0.76, 0.18, 0.04, 0.02, ctx.toon(0x88e6cf), [0, 0.54, 0.36])
  ctx.sph(g, 0.038, ctx.gloss(0xffd23f), [0, 0.54, 0.40])
  for (const sx of [-0.38, 0.38]) {
    for (const sz of [-0.26, 0.26]) {
      ctx.cyl(g, 0.05, 0.04, 0.14, topMat, [sx, 0.07, sz], null, 8)
    }
  }

  // Oversized charming retro rounded chrome & coral toaster on top of cart
  const toaster = new THREE.Group()
  toaster.position.set(0, 0.79, 0)
  g.add(toaster)

  const bodyCol = ctx.gloss(0xff6b57, { shininess: 90 })
  const chrome = ctx.gloss(0xedf4fc, { shininess: 120 })
  ctx.rbox(toaster, 0.66, 0.42, 0.44, 0.12, bodyCol, [0, 0.22, 0], null, 3)
  ctx.rbox(toaster, 0.70, 0.06, 0.48, 0.02, chrome, [0, 0.03, 0])
  // Top chrome plate + two dark bread slots
  ctx.rbox(toaster, 0.56, 0.04, 0.34, 0.02, chrome, [0, 0.43, 0])
  const slotMat = ctx.toon(0x2d2438)
  ctx.box(toaster, 0.44, 0.03, 0.08, slotMat, [0, 0.448, -0.075])
  ctx.box(toaster, 0.44, 0.03, 0.08, slotMat, [0, 0.448, 0.075])

  // Front push lever & glowing indicator LED (dedicated uncached material for dynamic color)
  const lever = ctx.rbox(toaster, 0.14, 0.06, 0.09, 0.02, ctx.toon(0x2d2438), [0.35, 0.30, 0])
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x52e592 })
  ctx.sph(toaster, 0.032, ledMat, [-0.18, 0.16, 0.225], null, 8, 6)

  // Pop-up golden toast slices (revealed when bread is dropped into toaster!)
  const toastGroup = new THREE.Group()
  toastGroup.position.set(0, 0.32, 0)
  toastGroup.visible = false
  const crustMat = ctx.toon(0xb86824)
  const toastMat = ctx.toon(0xf5c869)
  for (const tz of [-0.075, 0.075]) {
    ctx.rbox(toastGroup, 0.36, 0.30, 0.06, 0.02, crustMat, [0, 0.14, tz])
    ctx.rbox(toastGroup, 0.30, 0.24, 0.066, 0.015, toastMat, [0, 0.14, tz])
  }
  toaster.add(toastGroup)

  parent.add(g)
  let popTime = null

  return {
    group: g,
    update(state, t) {
      const bread = state.items?.find(o => o.kind === 'bread')
      const toasted = Boolean(bread && bread.gone)
      if (toasted) {
        if (popTime === null) popTime = t
        const dt = t - popTime
        toastGroup.visible = true
        const spring = 1 - Math.exp(-dt * 6) * Math.cos(dt * 18)
        toastGroup.position.y = 0.22 + spring * 0.28
        lever.position.y = 0.14 + Math.min(1, dt * 1.5) * 0.16
        ledMat.color.setHex(0xffb416)
      } else {
        popTime = null
        toastGroup.visible = false
        lever.position.y = 0.30
        ledMat.color.setHex(0x52e592)
      }
    }
  }
}

function buildGoalChair(ctx, parent, x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  ctx.makeShadow(parent, x, z, 0.68, 0.68, 0.85)

  const chrome = ctx.gloss(0xe4edf7)
  const dark = ctx.toon(0x2d364a)
  const cushion = ctx.toon(0x3872fd)
  const cushionLight = ctx.toon(0x5d96ff)

  // 5-star rolling base + casters
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const leg = new THREE.Group()
    leg.rotation.y = a
    ctx.rbox(leg, 0.08, 0.06, 0.48, 0.02, chrome, [0, 0.12, 0.22], [0.12, 0, 0])
    ctx.cyl(leg, 0.055, 0.055, 0.05, dark, [0, 0.055, 0.44], [0, 0, Math.PI / 2], 10)
    g.add(leg)
  }
  ctx.cyl(g, 0.07, 0.08, 0.46, dark, [0, 0.34, 0], null, 12)

  // Swiveling upper seat + plush backrest + armrests
  const swivel = new THREE.Group()
  swivel.rotation.y = 0.55 // angled warmly toward center/interviewer
  g.add(swivel)

  ctx.rbox(swivel, 0.88, 0.18, 0.84, 0.08, cushion, [0, 0.62, 0], null, 3)
  ctx.rbox(swivel, 0.74, 0.06, 0.70, 0.03, cushionLight, [0, 0.71, 0])
  ctx.rbox(swivel, 0.82, 0.84, 0.18, 0.08, cushion, [0, 1.12, -0.36], [-0.1, 0, 0], 3)
  ctx.rbox(swivel, 0.66, 0.64, 0.06, 0.03, cushionLight, [0, 1.12, -0.26], [-0.1, 0, 0])

  // Curved armrests
  for (const s of [-1, 1]) {
    ctx.rbox(swivel, 0.08, 0.32, 0.08, 0.03, dark, [s * 0.46, 0.78, -0.06])
    ctx.rbox(swivel, 0.12, 0.07, 0.54, 0.03, dark, [s * 0.46, 0.94, 0.02])
  }

  parent.add(g)
  return {
    group: g,
    update(state, t) {
      const won = state.phase === 'break' && state.results?.[state.results.length - 1]
      if (won) {
        swivel.rotation.y = 0.55 + Math.sin(t * 7) * 0.32
      } else {
        swivel.rotation.y = 0.55 + Math.sin(t * 1.1) * 0.03
      }
    }
  }
}

function buildGoalBed(ctx, parent, x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  ctx.makeShadow(parent, x, z, 1.15, 1.38, 0.85)

  const wood = ctx.toon(0xd68c54)
  const brass = ctx.gloss(0xffd23f)

  // Sturdy wooden bedframe (1.62m wide x 2.18m long, headboard at -Z)
  ctx.rbox(g, 1.66, 0.32, 2.20, 0.06, wood, [0, 0.30, 0])
  // Headboard & footboard
  ctx.rbox(g, 1.72, 1.36, 0.14, 0.06, wood, [0, 0.74, -1.10])
  ctx.rbox(g, 1.72, 0.62, 0.14, 0.05, wood, [0, 0.38, 1.10])
  // Corner posts + brass finials
  for (const sx of [-0.82, 0.82]) {
    ctx.cyl(g, 0.07, 0.07, 1.48, wood, [sx, 0.74, -1.10], null, 10)
    ctx.sph(g, 0.10, brass, [sx, 1.52, -1.10])
    ctx.cyl(g, 0.07, 0.07, 0.76, wood, [sx, 0.38, 1.10], null, 10)
    ctx.sph(g, 0.09, brass, [sx, 0.80, 1.10])
  }

  // Bouncy mattress + cozy quilted duvet
  const bounceGroup = new THREE.Group()
  g.add(bounceGroup)

  ctx.rbox(bounceGroup, 1.54, 0.28, 2.06, 0.10, ctx.toon(0xfff9ee), [0, 0.56, 0], null, 3)
  ctx.rbox(bounceGroup, 1.58, 0.26, 1.42, 0.12, ctx.toon(0x6d5ce8), [0, 0.64, 0.32], null, 3)
  // Cozy folded sheet cuff + decorative moon-yellow stripe on duvet
  ctx.rbox(bounceGroup, 1.60, 0.14, 0.30, 0.06, ctx.toon(0xfff2c6), [0, 0.72, -0.34])
  ctx.rbox(bounceGroup, 1.59, 0.04, 0.16, 0.02, ctx.toon(0xffe066), [0, 0.765, 0.42])

  // Tucked pillow shown when Stage 5 is won!
  const tuckedPillow = ctx.rbox(bounceGroup, 0.88, 0.24, 0.48, 0.11, ctx.toon(0xa8dcff), [0, 0.78, -0.74], [0.16, 0, 0], 3)
  tuckedPillow.visible = false

  parent.add(g)
  return {
    group: g,
    update(state, t) {
      const won = state.phase === 'break' && state.results?.[state.results.length - 1]
      tuckedPillow.visible = Boolean(won)
      if (won) {
        const s = 1 + Math.sin(t * 4.5) * 0.04
        bounceGroup.scale.set(1, s, 1)
      } else {
        bounceGroup.scale.set(1, 1, 1)
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Stage 2 Cute Interviewer NPC (exact interviewer.x, interviewer.z)
// ---------------------------------------------------------------------------

function buildInterviewer(ctx, parent, x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  ctx.makeShadow(parent, x, z, 0.68, 0.62, 0.88)

  const bodyRoot = new THREE.Group()
  bodyRoot.rotation.y = -0.58
  g.add(bodyRoot)

  const skin = ctx.toon(0xffcf9e)
  const blush = ctx.toon(0xff968a)
  const blazer = ctx.toon(0x366799)
  const trousers = ctx.toon(0x2d3a59)
  const shirt = ctx.toon(0xffffff)
  const tie = ctx.toon(0xff5252)
  const hair = ctx.toon(0x472d38)
  const shoe = ctx.toon(0x252232)

  // Cute shoes & legs
  for (const s of [-1, 1]) {
    ctx.rbox(bodyRoot, 0.22, 0.14, 0.36, 0.06, shoe, [s * 0.18, 0.07, 0.06])
    ctx.cap(bodyRoot, 0.12, 0.44, trousers, [s * 0.18, 0.42, 0])
  }

  // Torso (smart blazer, crisp collar, coral tie, gold name badge)
  const torso = new THREE.Group()
  torso.position.set(0, 0.72, 0)
  bodyRoot.add(torso)

  ctx.rbox(torso, 0.72, 0.74, 0.44, 0.16, blazer, [0, 0.38, 0], null, 3)
  ctx.box(torso, 0.24, 0.50, 0.04, shirt, [0, 0.44, 0.21])
  ctx.rbox(torso, 0.11, 0.40, 0.05, 0.02, tie, [0, 0.40, 0.235])
  ctx.rbox(torso, 0.14, 0.09, 0.04, 0.02, ctx.gloss(0xffd23f), [-0.20, 0.52, 0.225]) // name badge

  // Left arm holding wooden clipboard
  const leftArm = new THREE.Group()
  leftArm.position.set(0.42, 0.62, 0)
  leftArm.rotation.set(-0.55, 0, -0.22)
  ctx.cap(leftArm, 0.10, 0.36, blazer, [0, -0.22, 0])
  ctx.sph(leftArm, 0.11, skin, [0, -0.46, 0.04])
  // Clipboard with resume paper
  ctx.rbox(leftArm, 0.36, 0.46, 0.04, 0.02, ctx.toon(0xc68249), [0, -0.46, 0.14], [0.45, 0, 0])
  ctx.box(leftArm, 0.28, 0.36, 0.02, shirt, [0, -0.45, 0.17], [0.45, 0, 0])
  ctx.box(leftArm, 0.16, 0.06, 0.04, ctx.gloss(0xdce6f2), [0, -0.26, 0.24], [0.45, 0, 0])
  torso.add(leftArm)

  // Right arm extended warmly for handshake!
  const rightArm = new THREE.Group()
  rightArm.position.set(-0.42, 0.62, 0)
  ctx.cap(rightArm, 0.10, 0.38, blazer, [0, -0.22, 0])
  ctx.sph(rightArm, 0.115, skin, [0, -0.48, 0.03])
  torso.add(rightArm)

  // Expressive round cartoon head (~top around y = 2.28m to match 2.45m hero!)
  const head = new THREE.Group()
  head.position.set(0, 0.86, 0)
  torso.add(head)

  ctx.cyl(head, 0.11, 0.12, 0.18, skin, [0, 0.02, 0], null, 10)
  ctx.sph(head, 0.38, skin, [0, 0.38, 0], [1.02, 1.0, 0.96], 16, 12)
  // Cute ears
  ctx.sph(head, 0.09, skin, [-0.37, 0.36, 0], null, 8, 6)
  ctx.sph(head, 0.09, skin, [0.37, 0.36, 0], null, 8, 6)
  // Neat cheerful hair cap + stylish front quiff
  ctx.sph(head, 0.40, hair, [0, 0.48, -0.05], [1.02, 0.88, 1.0], 14, 10)
  ctx.sph(head, 0.19, hair, [-0.14, 0.72, 0.16], [1.35, 0.68, 0.85], 10, 8)
  ctx.sph(head, 0.16, hair, [0.16, 0.70, 0.14], [1.1, 0.65, 0.8], 10, 8)

  // Big friendly eyes + tortoiseshell round glasses!
  const white = ctx.basic(0xffffff)
  const pupil = ctx.basic(0x1b192b)
  const glassFrame = ctx.toon(0x523428)
  for (const s of [-1, 1]) {
    ctx.sph(head, 0.095, white, [s * 0.14, 0.41, 0.32], [1, 1.12, 0.45], 10, 8)
    ctx.sph(head, 0.048, pupil, [s * 0.135, 0.40, 0.36], [1, 1.15, 0.4], 8, 6)
    ctx.sph(head, 0.018, white, [s * 0.12, 0.43, 0.38], null, 6, 6)
    ctx.tor(head, 0.125, 0.022, glassFrame, [s * 0.145, 0.41, 0.35], [0, 0, 0], 6, 16)
    // Eyebrow
    ctx.rbox(head, 0.14, 0.036, 0.03, 0.015, hair, [s * 0.15, 0.56, 0.34], [0, 0, s * -0.1])
    // Rosy cheek
    ctx.sph(head, 0.065, blush, [s * 0.24, 0.29, 0.31], [1.2, 0.7, 0.35], 8, 6)
  }
  ctx.box(head, 0.07, 0.024, 0.024, glassFrame, [0, 0.42, 0.36]) // glasses bridge
  ctx.sph(head, 0.052, ctx.toon(0xf5a676), [0, 0.34, 0.38], [1, 0.85, 0.8], 8, 6) // nose

  // Animated cheerful smile
  const mouth = ctx.rbox(head, 0.16, 0.06, 0.04, 0.02, ctx.toon(0x471d32), [0, 0.22, 0.35])

  parent.add(g)
  let shakeTime = null

  return {
    group: g,
    update(state, t) {
      // Gently turn toward the player (clamped so interviewer stays nicely visible to camera)
      const b = state.body
      const baseYaw = -0.58
      if (b) {
        const targetYaw = Math.atan2(b.x - x, b.z - z)
        const clamped = Math.max(-1.35, Math.min(0.45, targetYaw))
        bodyRoot.rotation.y += (clamped - bodyRoot.rotation.y) * 0.12
      } else {
        bodyRoot.rotation.y = baseYaw
      }

      // Idle breathing
      torso.position.y = 0.72 + Math.sin(t * 3.0) * 0.025

      const task = state.task || 0
      if (task === 0) {
        // Offering friendly handshake!
        shakeTime = null
        rightArm.rotation.set(-1.12 + Math.sin(t * 4.2) * 0.12, 0, 0.25)
        head.rotation.x = Math.sin(t * 2.1) * 0.05
      } else if (task === 1) {
        // Just shook hands -> enthusiastic pump then attentive listening!
        if (shakeTime === null) shakeTime = t
        const dt = t - shakeTime
        if (dt < 1.1) {
          rightArm.rotation.set(-1.15 + Math.sin(dt * 18) * 0.32, 0, 0.2)
          head.rotation.x = Math.sin(dt * 10) * 0.12
        } else {
          rightArm.rotation.set(-0.35, 0, 0.18)
          head.rotation.x = Math.sin(t * 3.2) * 0.08
        }
      } else {
        // Hired / impressed — happy wave & big nod!
        rightArm.rotation.set(-2.35, 0, 0.35 + Math.sin(t * 8.5) * 0.25)
        head.rotation.x = Math.sin(t * 5.0) * 0.12
      }

      // Mouth animates when player talks or after greeting
      const talking = (b && b.talk > 0) || task >= 2
      mouth.scale.set(talking ? 1.15 : 1, talking ? 1.2 + Math.abs(Math.sin(t * 14)) * 1.1 : 0.75, 1)
    }
  }
}

// ---------------------------------------------------------------------------
// 10 Distinct Recognizable Dynamic Item Props (g.items)
// ---------------------------------------------------------------------------

function buildItemProp(ctx, kind) {
  const group = new THREE.Group()
  let restHalfH = 0.32
  let shadowR = 0.42
  let animate = null

  if (kind === 'alarm') {
    restHalfH = 0.32
    shadowR = 0.40
    const body = new THREE.Group()
    group.add(body)

    const red = ctx.gloss(0xff3b47, { shininess: 90 })
    const brass = ctx.gloss(0xffd23f, { shininess: 110 })
    const chrome = ctx.gloss(0xeef4fb, { shininess: 110 })
    const dark = ctx.toon(0x282138)

    // Rounded drum body + bezel + cream face
    ctx.cyl(body, 0.27, 0.27, 0.20, red, [0, 0.02, 0], [Math.PI / 2, 0, 0], 18)
    ctx.tor(body, 0.26, 0.032, chrome, [0, 0.02, 0.10], [0, 0, 0], 8, 18)
    ctx.cyl(body, 0.23, 0.23, 0.03, ctx.toon(0xfffaf0), [0, 0.02, 0.095], [Math.PI / 2, 0, 0], 18)
    // Hands
    ctx.box(body, 0.034, 0.13, 0.02, dark, [0, 0.07, 0.118], [0, 0, -0.45])
    ctx.box(body, 0.026, 0.17, 0.02, dark, [0.05, 0.05, 0.122], [0, 0, 0.85])
    ctx.sph(body, 0.032, brass, [0, 0.02, 0.126])
    // Stubby brass feet
    ctx.cyl(body, 0.05, 0.06, 0.12, brass, [-0.15, -0.24, 0], [0, 0, 0.35], 8)
    ctx.cyl(body, 0.05, 0.06, 0.12, brass, [0.15, -0.24, 0], [0, 0, -0.35], 8)
    // Twin brass bells on top
    for (const s of [-1, 1]) {
      ctx.cyl(body, 0.022, 0.022, 0.14, chrome, [s * 0.17, 0.26, 0], [0, 0, -s * 0.55], 6)
      ctx.sph(body, 0.13, brass, [s * 0.23, 0.31, 0], [1, 0.65, 1], 12, 8)
    }
    // Rapid-oscillating clapper hammer + cartoon ring arcs
    const hammer = new THREE.Group()
    hammer.position.set(0, 0.26, 0)
    ctx.cyl(hammer, 0.018, 0.018, 0.16, chrome, [0, 0.07, 0], null, 6)
    ctx.sph(hammer, 0.045, brass, [0, 0.15, 0], null, 8, 6)
    body.add(hammer)

    const ringArcs = new THREE.Group()
    ringArcs.position.set(0, 0.24, 0)
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xffe14d,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    })
    ctx.add(ringArcs, new THREE.TorusGeometry(0.32, 0.024, 6, 12, Math.PI * 0.65), arcMat, [0, 0, 0], [0, 0, Math.PI * 0.175])
    ctx.add(ringArcs, new THREE.TorusGeometry(0.44, 0.020, 6, 12, Math.PI * 0.65), arcMat, [0, 0.02, 0], [0, 0, Math.PI * 0.175])
    group.add(ringArcs)

    animate = (o, state, t) => {
      const ringing = state.stage === 0 && !o.gone
      ringArcs.visible = ringing
      if (ringing) {
        const hop = o.hand ? 0 : Math.abs(Math.sin(t * 14)) * 0.13
        body.position.y = hop
        body.rotation.z = Math.sin(t * 38) * 0.18
        hammer.rotation.z = Math.sin(t * 48) * 0.52
        const pulse = (t * 2.6) % 1
        ringArcs.scale.setScalar(0.82 + pulse * 0.45)
        arcMat.opacity = (1 - pulse) * 0.85
      } else {
        body.position.y = 0
        body.rotation.z = 0
        hammer.rotation.z = 0
      }
    }
  } else if (kind === 'pillow') {
    restHalfH = 0.21
    shadowR = 0.52
    const main = ctx.toon(0xa6dcff)
    const stripe = ctx.toon(0xffffff)
    const piping = ctx.toon(0xff8fab)
    ctx.sph(group, 0.44, main, [0, 0, 0], [1.28, 0.46, 0.92], 14, 10)
    ctx.rbox(group, 0.84, 0.24, 0.56, 0.11, main, [0, 0, 0], null, 3)
    ctx.rbox(group, 0.24, 0.26, 0.58, 0.08, stripe, [0, 0, 0], null, 2)
    // Cute puffy corner tassels
    for (const sx of [-0.45, 0.45]) {
      for (const sz of [-0.30, 0.30]) {
        ctx.sph(group, 0.095, piping, [sx, 0, sz], [1.1, 0.7, 1.1], 8, 6)
      }
    }
  } else if (kind === 'book') {
    restHalfH = 0.14
    shadowR = 0.44
    const cover = ctx.toon(0x6b4be8)
    const pages = ctx.toon(0xfff5d9)
    const gold = ctx.gloss(0xffd23f)
    ctx.rbox(group, 0.56, 0.05, 0.72, 0.015, cover, [0, -0.09, 0])
    ctx.rbox(group, 0.56, 0.05, 0.72, 0.015, cover, [0, 0.09, 0])
    ctx.rbox(group, 0.50, 0.15, 0.66, 0.01, pages, [0.02, 0, 0])
    ctx.cyl(group, 0.115, 0.115, 0.72, cover, [-0.26, 0, 0], [Math.PI / 2, 0, 0], 10)
    // Gold spine bands + cover title plate + bookmark ribbon
    ctx.box(group, 0.32, 0.02, 0.20, gold, [0.03, 0.12, -0.08])
    ctx.box(group, 0.24, 0.02, 0.06, ctx.toon(0xffffff), [0.03, 0.12, 0.14])
    ctx.rbox(group, 0.08, 0.02, 0.22, 0.01, ctx.toon(0xff5252), [0.08, 0.01, 0.40], [0.22, 0.15, 0])
  } else if (kind === 'bread') {
    restHalfH = 0.28
    shadowR = 0.40
    // Iconic cartoon bread-slice silhouette via ExtrudeGeometry!
    const breadShape = new THREE.Shape()
    breadShape.moveTo(-0.22, -0.26)
    breadShape.lineTo(0.22, -0.26)
    breadShape.lineTo(0.23, 0.06)
    breadShape.quadraticCurveTo(0.32, 0.18, 0.20, 0.27)
    breadShape.quadraticCurveTo(0.0, 0.33, -0.20, 0.27)
    breadShape.quadraticCurveTo(-0.32, 0.18, -0.23, 0.06)
    breadShape.closePath()

    const crustGeo = new THREE.ExtrudeGeometry(breadShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2
    })
    crustGeo.center()

    const crumbGeo = new THREE.ExtrudeGeometry(breadShape, {
      depth: 0.165,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.01,
      bevelSegments: 1
    })
    crumbGeo.center()
    crumbGeo.scale(0.84, 0.84, 1)

    const slice = new THREE.Group()
    slice.rotation.x = -0.32 // tilted gently toward camera so silhouette pops!
    ctx.add(slice, crustGeo, ctx.toon(0xc97b2c))
    ctx.add(slice, crumbGeo, ctx.toon(0xfff1c9))
    group.add(slice)
  } else if (kind === 'coffee') {
    restHalfH = 0.26
    shadowR = 0.38
    const mug = ctx.gloss(0xff6b57, { shininess: 85 })
    const cream = ctx.toon(0xfff7e6)
    ctx.cyl(group, 0.22, 0.19, 0.48, mug, [0, 0, 0], null, 16)
    ctx.cyl(group, 0.225, 0.212, 0.15, cream, [0, 0.0, 0], null, 16)
    ctx.tor(group, 0.13, 0.036, mug, [0.22, 0.02, 0], [0, 0, 0], 8, 14)
    // Rich espresso top + creamy latte swirl
    ctx.cyl(group, 0.19, 0.19, 0.03, ctx.toon(0x4a2514), [0, 0.23, 0], null, 14)
    ctx.tor(group, 0.08, 0.022, cream, [0, 0.248, 0], [Math.PI / 2, 0, 0], 6, 12)

    // Animated rising steam puffs (each with its own uncached material for independent fade)
    const puffs = []
    for (let i = 0; i < 2; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      })
      puffs.push(ctx.sph(group, 0.075, pMat, [0, 0.36 + i * 0.16, 0], null, 8, 6))
    }
    animate = (_o, _state, t) => {
      for (let i = 0; i < puffs.length; i++) {
        const p = (t * 0.9 + i * 0.5) % 1
        puffs[i].position.y = 0.32 + p * 0.42
        puffs[i].position.x = Math.sin(t * 3 + i * 3) * 0.05
        puffs[i].scale.setScalar(0.6 + p * 0.7)
        puffs[i].material.opacity = (1 - p) * 0.6
      }
    }
  } else if (kind === 'banana') {
    restHalfH = 0.20
    shadowR = 0.44
    // Smooth curved crescent banana via CatmullRomCurve3 + TubeGeometry
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.18, 0),
      new THREE.Vector3(-0.16, -0.06, 0.05),
      new THREE.Vector3(0.14, -0.08, 0.05),
      new THREE.Vector3(0.36, 0.14, 0)
    ])
    const bodyGeo = new THREE.TubeGeometry(curve, 16, 0.105, 8, false)
    ctx.add(group, bodyGeo, ctx.toon(0xffe135))
    // Tapered yellow ends + dark brown stem & tip
    const yellow = ctx.toon(0xffe135)
    const stem = ctx.toon(0x5c3a21)
    ctx.sph(group, 0.095, yellow, [-0.34, 0.18, 0], [1.1, 0.8, 0.8], 8, 6)
    ctx.sph(group, 0.095, yellow, [0.36, 0.14, 0], [1.1, 0.8, 0.8], 8, 6)
    ctx.cyl(group, 0.032, 0.048, 0.14, stem, [-0.40, 0.26, 0], [0, 0, 0.55], 6)
    ctx.sph(group, 0.045, stem, [0.42, 0.19, 0], null, 6, 6)
  } else if (kind === 'laptop') {
    restHalfH = 0.18
    shadowR = 0.48
    const silver = ctx.gloss(0xd3deed, { shininess: 95 })
    const dark = ctx.toon(0x2e374d)
    // Base + keyboard block + trackpad
    ctx.rbox(group, 0.68, 0.05, 0.50, 0.02, silver, [0, -0.14, 0.05])
    ctx.box(group, 0.56, 0.02, 0.26, dark, [0, -0.11, -0.02])
    ctx.box(group, 0.18, 0.015, 0.12, ctx.toon(0xaebed4), [0, -0.11, 0.18])
    // Hinged open display lid
    const lid = new THREE.Group()
    lid.position.set(0, -0.12, -0.19)
    lid.rotation.x = -0.30
    ctx.rbox(lid, 0.68, 0.46, 0.04, 0.02, silver, [0, 0.23, 0])
    ctx.box(lid, 0.60, 0.38, 0.02, ctx.basic(0x5ed4ff), [0, 0.23, 0.022])
    // Mini colorful UI blocks on screen
    ctx.box(lid, 0.22, 0.18, 0.01, ctx.basic(0xffffff), [-0.14, 0.25, 0.036])
    ctx.box(lid, 0.22, 0.09, 0.01, ctx.basic(0xffe066), [0.14, 0.30, 0.036])
    ctx.box(lid, 0.22, 0.12, 0.01, ctx.basic(0x70e090), [0.14, 0.16, 0.036])
    group.add(lid)
  } else if (kind === 'pizza') {
    restHalfH = 0.14
    shadowR = 0.48
    // Triangular beveled cheese pizza slice!
    const tri = new THREE.Shape()
    tri.moveTo(0, 0.38)
    tri.lineTo(-0.34, -0.30)
    tri.lineTo(0.34, -0.30)
    tri.closePath()
    const cheeseGeo = new THREE.ExtrudeGeometry(tri, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    })
    cheeseGeo.rotateX(Math.PI / 2)
    cheeseGeo.center()

    const slice = new THREE.Group()
    slice.rotation.x = 0.16 // slightly angled up toward camera
    ctx.add(slice, cheeseGeo, ctx.toon(0xffcb3d))
    // Sauce edge peek + puffed golden crust roll at back
    ctx.rbox(slice, 0.72, 0.09, 0.10, 0.03, ctx.toon(0xe63946), [0, 0.01, -0.26])
    ctx.cap(slice, 0.085, 0.58, ctx.toon(0xd98a3b), [0, 0.03, -0.32], [0, 0, Math.PI / 2], 10)
    // Bright pepperoni slices + green basil leaves
    const pep = ctx.toon(0xd92534)
    for (const [px, pz] of [[-0.14, -0.14], [0.14, -0.12], [0, 0.04], [-0.08, 0.16], [0.09, 0.18]]) {
      ctx.cyl(slice, 0.078, 0.078, 0.024, pep, [px, 0.06, pz], null, 10)
    }
    const basil = ctx.toon(0x34c759)
    ctx.sph(slice, 0.05, basil, [0.02, 0.065, -0.14], [1.3, 0.35, 0.8], 6, 6)
    ctx.sph(slice, 0.045, basil, [-0.12, 0.065, 0.04], [1.2, 0.35, 0.8], 6, 6)
    group.add(slice)
  } else if (kind === 'weight') {
    restHalfH = 0.25
    shadowR = 0.50
    const chrome = ctx.gloss(0xe2ebf5, { shininess: 110 })
    const iron = ctx.toon(0x2c364c)
    const accent = ctx.toon(0x38bdf8)
    // Central chrome handle
    ctx.cyl(group, 0.052, 0.052, 0.78, chrome, [0, 0, 0], [0, 0, Math.PI / 2], 12)
    // Hexagonal heavy end plates (6-sided cylinders!)
    for (const s of [-1, 1]) {
      ctx.cyl(group, 0.24, 0.24, 0.15, iron, [s * 0.27, 0, 0], [0, 0, Math.PI / 2], 6)
      ctx.cyl(group, 0.19, 0.19, 0.07, accent, [s * 0.35, 0, 0], [0, 0, Math.PI / 2], 6)
      ctx.cyl(group, 0.08, 0.08, 0.05, chrome, [s * 0.40, 0, 0], [0, 0, Math.PI / 2], 10)
    }
  } else if (kind === 'ball') {
    restHalfH = 0.34
    shadowR = 0.44
    // Bright energetic exercise gym ball with sporty stripes
    ctx.sph(group, 0.34, ctx.gloss(0xff6b4a, { shininess: 85 }), [0, 0, 0], null, 16, 12)
    ctx.tor(group, 0.335, 0.035, ctx.toon(0xffe066), [0, 0, 0], [0, 0, 0], 8, 22)
    ctx.tor(group, 0.335, 0.035, ctx.toon(0x38d9a9), [0, 0, 0], [Math.PI / 2, 0, 0], 8, 22)
    ctx.sph(group, 0.055, ctx.toon(0xffffff), [0, 0.33, 0], [1, 0.4, 1], 8, 6)
  } else {
    // Cheerful fallback prop
    ctx.rbox(group, 0.46, 0.46, 0.46, 0.08, ctx.toon(0xff9f43), [0, 0, 0])
  }

  return { group, restHalfH, shadowR, animate }
}

// ---------------------------------------------------------------------------
// Public Entry Point: buildWorld(g)
// ---------------------------------------------------------------------------

export function buildWorld(g) {
  const ctx = createContext()
  const world = new THREE.Group()
  const stageIdx = Math.max(0, Math.min(scenes.length - 1, g?.stage ?? 0))
  const scene = scenes[stageIdx]
  const anims = []

  // 1. Build room environment & perimeter dollhouse decor
  if (scene.room === 'bedroom') {
    buildBedroom(ctx, world, stageIdx === 5, anims)
  } else if (scene.room === 'kitchen') {
    buildKitchen(ctx, world, stageIdx === 3, anims)
  } else if (scene.room === 'office') {
    buildOffice(ctx, world, anims)
  } else if (scene.room === 'gym') {
    buildGym(ctx, world, anims)
  } else {
    buildBedroom(ctx, world, false, anims)
  }

  // 2. Build static goal prop at exact scenes[g.stage].goal coordinates
  let goalCtrl = null
  if (scene.goal) {
    const [goalKind, gx, gz] = scene.goal
    if (goalKind === 'basket') goalCtrl = buildGoalBasket(ctx, world, gx, gz)
    else if (goalKind === 'toaster') goalCtrl = buildGoalToaster(ctx, world, gx, gz)
    else if (goalKind === 'chair') goalCtrl = buildGoalChair(ctx, world, gx, gz)
    else if (goalKind === 'bed') goalCtrl = buildGoalBed(ctx, world, gx, gz)
  }

  // 3. Build cute Interviewer NPC in Stage 2 at exact interviewer coordinates
  let npcCtrl = null
  if (stageIdx === 2) {
    npcCtrl = buildInterviewer(ctx, world, interviewer.x, interviewer.z)
  }

  // 4. Build dynamic item meshes + soft ground contact shadows
  const itemSpecs = g?.items?.length
    ? g.items
    : scene.objects.map(([kind, x, z]) => ({ kind, x, z, y: 0.34, spin: 0, hand: null, gone: false }))

  const itemEntries = itemSpecs.map((spec, idx) => {
    const built = buildItemProp(ctx, spec.kind)
    built.group.position.set(spec.x, spec.y ?? 0.34, spec.z)
    // Gentle playful resting yaw variety so identical items (weights/balls) don't look cloned
    const baseYaw = ((idx * 1.15) % 1.4) - 0.55
    built.group.rotation.y = baseYaw
    world.add(built.group)

    const shadow = ctx.makeShadow(world, spec.x, spec.z, built.shadowR, built.shadowR, 0.85)
    return { ...built, shadow, baseYaw, kind: spec.kind }
  })

  // 5. Per-frame update hook called by parent renderer loop
  world.userData.update = (state, tRaw = 0) => {
    const t = Number.isFinite(tRaw) ? tRaw : 0
    const s = state || g
    const items = s?.items || []
    const body = s?.body

    for (let i = 0; i < itemEntries.length; i++) {
      const entry = itemEntries[i]
      const o = items[i]
      if (!o) {
        entry.group.visible = false
        entry.shadow.visible = false
        continue
      }
      const visible = !o.gone
      entry.group.visible = visible
      entry.shadow.visible = visible
      if (!visible) continue

      // Smooth vertical resting blend: sits flush on floor at rest (o.y ~ 0.32),
      // centers cleanly on o.y when held in hand or flying mid-air.
      const restBlend = o.hand ? 0 : Math.max(0, Math.min(1, 1 - (o.y - 0.32) / 0.25))
      const visualY = o.y - (0.32 - entry.restHalfH) * restBlend
      entry.group.position.set(o.x, visualY, o.z)

      // Rotation: follow hand facing when held, tumble playfully when thrown/spinning
      if (o.hand && body) {
        entry.group.rotation.set(0, body.yaw, 0)
      } else if (Math.abs(o.spin) > 0.02) {
        entry.group.rotation.set(o.spin * 0.75, entry.baseYaw + o.spin * 0.4, o.spin * 0.5)
      } else {
        entry.group.rotation.x *= 0.85
        entry.group.rotation.z *= 0.85
        entry.group.rotation.y = entry.baseYaw
      }

      // Ground contact shadow tracks x, z and shrinks/softens smoothly as item rises
      entry.shadow.position.set(o.x, 0.028, o.z)
      const lift = Math.max(0, o.y - 0.32)
      const scaleFactor = Math.max(0.45, 1 - lift * 0.18)
      entry.shadow.scale.set(entry.shadowR * scaleFactor, 1, entry.shadowR * scaleFactor)
      entry.shadow.material.opacity = Math.max(0.22, 0.85 - lift * 0.22)

      if (entry.animate) entry.animate(o, s, t)
    }

    if (goalCtrl) goalCtrl.update(s, t)
    if (npcCtrl) npcCtrl.update(s, t)
    for (let i = 0; i < anims.length; i++) anims[i](s, t)
  }

  // Run initial sync so frame 0 is already cleanly placed
  if (g) world.userData.update(g, 0)

  return world
}
