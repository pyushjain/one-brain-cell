import * as THREE from 'three'
import { createGame, distance, handPoint, interviewer, target } from './simulation.js'

const down = new THREE.Vector3(0, -1, 0)
const clamp = THREE.MathUtils.clamp
const { lerp, smoothstep } = THREE.MathUtils
const tau = Math.PI * 2
const sides = ['left', 'right']

function group(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const node = new THREE.Mesh(geometry, material)
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

// Rings run from bottom to top. Each has its own width, depth and fore-aft center.
function roundedProfile(rings, segments = 16) {
  const positions = []
  const triangles = []
  rings.forEach(([y, rx, rz, z = 0], row) => {
    for (let i = 0; i < segments; i++) {
      const a = tau * i / segments
      positions.push(Math.sin(a) * rx, y, z + Math.cos(a) * rz)
      if (row === rings.length - 1) continue
      const j = row * segments + i
      const next = row * segments + (i + 1) % segments
      triangles.push(j, next, j + segments, next, next + segments, j + segments)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

function patch(parent, points, material, z, depth) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y))
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSegments: 1, bevelSize: .012, bevelThickness: .012
  })
  return mesh(parent, geometry, material, 0, 0, z)
}

function lock(parent, material, points) {
  const positions = []
  const indices = []
  const segments = 10
  points.forEach(([x, y, z, width, depth], row) => {
    const before = points[Math.max(0, row - 1)]
    const after = points[Math.min(row + 1, points.length - 1)]
    const length = Math.hypot(after[0] - before[0], after[1] - before[1])
    const nx = (before[1] - after[1]) / length
    const ny = (after[0] - before[0]) / length
    for (let i = 0; i < segments; i++) {
      const angle = tau * i / segments
      positions.push(x + nx * width * Math.sin(angle), y + ny * width * Math.sin(angle),
        z + depth * Math.cos(angle))
      if (row === points.length - 1) continue
      const j = row * segments + i
      const next = row * segments + (i + 1) % segments
      indices.push(j, j + segments, next, next, j + segments, next + segments)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  mesh(parent, geometry, material)
}

function groundShadow(parent) {
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = (i % size + .5) * 2 / size - 1
    const z = (Math.floor(i / size) + .5) * 2 / size - 1
    pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - x * x - z * z) ** 2.3)], i * 4)
  }
  const map = new THREE.DataTexture(pixels, size, size)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  const shadow = mesh(parent, new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
    color: 0x342339, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1
  }))
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

function tieBlade(parent, material) {
  const width = [.053, .067, .085, .101, 0]
  const positions = new THREE.BufferAttribute(new Float32Array(width.length * 6), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7, 6, 8, 7])
  const blade = mesh(parent, geometry, material)
  blade.frustumCulled = false
  return (t, walk, air, sway) => {
    const flutter = Math.sin(t * 8.7) * (.018 + .032 * walk + .02 * air)
    width.forEach((w, i) => {
      const u = i / (width.length - 1)
      const x = (flutter + sway * .25) * u * u
      const y = .68 - u * (.43 - .08 * air)
      const z = .327 + u * (.04 + .16 * walk + .11 * air) + Math.sin(u * Math.PI) * .032
      positions.setXYZ(i * 2, x - w, y + flutter * u, z)
      positions.setXYZ(i * 2 + 1, x + w, y - flutter * u, z + flutter * u)
    })
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }
}

function jointSolver() {
  const direction = new THREE.Vector3()
  const bend = new THREE.Vector3()
  const joint = new THREE.Vector3()
  const tip = new THREE.Vector3()
  return (upper, lower, origin, goal, pole, upperLength, lowerLength) => {
    direction.subVectors(goal, origin)
    const reach = direction.length()
    if (reach < .001) direction.copy(down)
    else direction.divideScalar(reach)
    const length = clamp(reach, Math.abs(upperLength - lowerLength) + .001, upperLength + lowerLength - .001)
    bend.copy(pole).addScaledVector(direction, -pole.dot(direction))
    if (bend.lengthSq() < .0001) {
      bend.set(0, 0, 1).addScaledVector(direction, -direction.z)
    }
    bend.normalize()
    const along = (upperLength ** 2 - lowerLength ** 2 + length ** 2) / (2 * length)
    const height = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))
    joint.copy(origin).addScaledVector(direction, along).addScaledVector(bend, height)
    tip.copy(origin).addScaledVector(direction, length)
    upper.position.copy(origin)
    upper.quaternion.setFromUnitVectors(down, joint.sub(origin).normalize())
    lower.position.copy(origin).addScaledVector(joint, upperLength)
    lower.quaternion.setFromUnitVectors(down, direction.subVectors(tip, lower.position).normalize())
    return tip
  }
}

export function buildCharacter() {
  const root = new THREE.Group()
  root.name = 'One Brain Cell character'
  const facing = group(root)
  const hips = group(facing)
  const shadow = groundShadow(root)

  const palette = Object.fromEntries(Object.entries({
    shirt: 0xffcb38, hem: 0xe9a021, collar: 0xfff1be, buckle: 0xffcd54, belt: 0x653e3c,
    tie: 0x7551d9, knot: 0xa588f9, red: 0xf34853, redCuff: 0xff7471,
    blue: 0x3382ec, blueCuff: 0x65c5ff, green: 0x47bf7b, greenDark: 0x289e6f,
    canvas: 0xfff9ee, sole: 0xa5aec8, trim: 0xe0e7f4, lace: 0x7184a6,
    skin: 0xffbd89, ear: 0xed886b, nose: 0xffaa79, blush: 0xf6967e,
    hair: 0x37232e, hairLight: 0x57343a, hairGlint: 0x73463e,
    socket: 0x76454a, eye: 0xfffdf3, ink: 0x221d30, mouth: 0x481f36, tongue: 0xf27d96
  }).map(([name, color]) => [name, new THREE.MeshStandardMaterial({ color, roughness: .83 })]))
  const p = palette
  const sphere = new THREE.SphereGeometry(1, 16, 12)
  const oval = (parent, material, x, y, z, sx, sy, sz) => {
    const node = mesh(parent, sphere, material, x, y, z)
    node.scale.set(sx, sy, sz)
    return node
  }
  const profile = (parent, material, rings) => mesh(parent, roundedProfile(rings), material)

  profile(hips, p.green, [[-.16, 0, 0], [-.12, .37, .24], [-.01, .425, .283], [.14, .399, .28], [.17, 0, 0]])
  profile(hips, p.shirt, [
    [.083, 0, 0], [.095, .376, .268, .018], [.16, .405, .289, .018], [.39, .418, .291, .012],
    [.58, .475, .283], [.71, .448, .265], [.79, .329, .228], [.825, .18, .173], [.828, 0, 0]
  ])
  profile(hips, p.belt, [[.102, .393, .289, .017], [.137, .411, .300, .017], [.173, .406, .295, .017]])
  mesh(hips, new THREE.BoxGeometry(.144, .068, .034), p.buckle, 0, .14, .32)
  mesh(hips, new THREE.BoxGeometry(.067, .022, .039), p.belt, 0, .14, .332)
  oval(hips, p.skin, 0, .813, 0, .168, .178, .147)
  oval(hips, p.hem, .257, .472, .24, .111, .076, .03).rotation.y = .37
  mesh(hips, new THREE.BoxGeometry(.138, .018, .017), p.collar, .263, .506, .265).rotation.y = .37
  patch(hips, [[-.287, .761], [-.139, .803], [-.016, .715], [-.112, .607]], p.collar, .253, .025)
  patch(hips, [[.287, .761], [.139, .803], [.016, .715], [.112, .607]], p.collar, .253, .025)
  const flutterTie = tieBlade(hips, p.tie)
  patch(hips, [[-.084, .732], [-.039, .775], [.04, .775], [.084, .73], [.049, .662], [-.053, .666]],
    p.knot, .304, .036)

  const head = group(hips, 0, 1.174, .021)
  mesh(head, roundedProfile([
    [-.378, 0, 0, .01], [-.35, .225, .20, .027], [-.287, .349, .284, .029], [-.20, .426, .334, .017],
    [-.06, .464, .362], [.115, .458, .363], [.246, .40, .338], [.34, .283, .255],
    [.389, .118, .113], [.398, 0, 0]
  ], 24), p.skin)
  for (const sign of [-1, 1]) {
    oval(head, p.skin, sign * .456, -.065, .005, .115, .133, .09).rotation.z = -sign * .19
    oval(head, p.ear, sign * .509, -.067, .069, .051, .071, .029).rotation.z = -sign * .20
    oval(head, p.blush, sign * .30, -.155, .286, .095, .041, .022).rotation.y = sign * .46
    oval(head, p.hair, sign * .409, .166, -.033, .104, .20, .244).rotation.z = sign * .14
  }

  oval(head, p.hair, -.019, .254, -.052, .489, .268, .413).rotation.z = -.09
  lock(head, p.hair, [[.335, .31, .202, .095, .106], [.226, .412, .291, .138, .112],
    [-.036, .412, .325, .137, .137], [-.291, .327, .335, .119, .116],
    [-.480, .318, .287, .073, .077], [-.605, .422, .224, 0, 0]])
  lock(head, p.hair, [[-.217, .349, .08, .142, .146], [-.297, .451, .118, .12, .133],
    [-.462, .481, .132, .083, .083], [-.557, .562, .134, 0, 0]])
  lock(head, p.hairLight, [[.241, .435, .262, .041, .04], [.074, .485, .309, .068, .065],
    [-.13, .461, .389, .054, .043], [-.333, .413, .405, .048, .032], [-.48, .402, .348, 0, 0]])
  lock(head, p.hairGlint, [[.133, .50, .339, .018, .016], [-.044, .511, .374, .022, .017],
    [-.216, .469, .425, .018, .015], [-.333, .450, .416, 0, 0]])
  lock(head, p.hairLight, [[.243, .389, .238, .068, .081], [.375, .344, .253, .079, .068],
    [.459, .214, .207, .055, .065], [.425, .106, .20, 0, 0]])

  const eyes = [-1, 1].map(sign => {
    const eye = group(head, sign * .174, .012 + sign * .014, .326)
    eye.rotation.y = sign * .12
    eye.rotation.z = -sign * .075
    const lids = group(eye)
    const height = sign === 1 ? .178 : .164
    oval(lids, p.socket, 0, 0, .006, .178, height + .01, .095)
    oval(lids, p.eye, 0, 0, .025, .161, height, .091)
    const pupil = group(lids, -sign * .025, -.012, .112)
    oval(pupil, p.ink, 0, 0, 0, .057, .082, .024)
    oval(pupil, p.eye, -.015, .027, .022, .018, .020, .007)
    oval(pupil, p.eye, .021, -.025, .021, .007, .008, .004)
    const brow = oval(eye, p.hair, -.005, height + .061, .025, .107, .029, .046)
    return { lids, pupil, brow, sign }
  })
  oval(head, p.nose, -.011, -.124, .376, .088, .063, .081).rotation.z = -.14
  oval(head, p.ear, -.037, -.159, .426, .026, .012, .010)
  const mouth = group(head, .012, -.242, .332)
  mouth.rotation.x = .16
  oval(mouth, p.ear, 0, 0, -.013, .154, .081, .048)
  oval(mouth, p.mouth, 0, 0, 0, .14, .072, .049)
  oval(mouth, p.tongue, -.016, -.035, .037, .073, .024, .013)
  oval(mouth, p.eye, -.005, .032, .038, .096, .018, .012)

  const arms = sides.map((side, i) => {
    const sign = i === 0 ? 1 : -1
    const cloth = i === 0 ? p.red : p.blue
    const cuff = i === 0 ? p.redCuff : p.blueCuff
    const upper = group(hips)
    const lower = group(hips)
    profile(upper, cloth, [[-.466, 0, 0], [-.428, .14, .141], [-.216, .157, .159],
      [-.053, .178, .166], [.043, .143, .125], [.107, 0, 0]])
    profile(lower, cloth, [[-.452, 0, 0], [-.444, .132, .121], [-.336, .137, .128],
      [-.119, .145, .138], [.026, .139, .139], [.078, 0, 0]])
    profile(lower, cuff, [[-.449, .117, .109], [-.43, .137, .127], [-.366, .139, .129], [-.35, .131, .12]])
    oval(lower, p.skin, 0, -.528, .003, .138, .153, .109)
    oval(lower, p.skin, -sign * .113, -.488, .028, .063, .092, .071).rotation.z = -sign * .39
    oval(lower, p.nose, -sign * .065, -.553, .092, .038, .037, .012).rotation.z = sign * .5
    return { side, sign, upper, lower, anchor: new THREE.Vector3(sign * .453, .66, .002),
      pole: new THREE.Vector3(sign * .68, -.17, -.54), held: false, timer: 0, toss: false, shake: false }
  })

  const legs = [-1, 1].map(sign => {
    const thigh = group(hips)
    const calf = group(hips)
    const shoe = group(facing)
    profile(thigh, p.green, [[-.416, 0, 0], [-.377, .169, .168], [-.199, .193, .182],
      [-.025, .207, .186], [.05, .161, .163], [.088, 0, 0]])
    profile(calf, p.green, [[-.375, 0, 0], [-.345, .142, .133], [-.226, .149, .143],
      [-.043, .167, .163], [.037, .152, .149], [.065, 0, 0]])
    profile(calf, p.greenDark, [[-.347, .144, .134], [-.332, .153, .143], [-.283, .153, .147], [-.27, .146, .144]])
    profile(shoe, p.sole, [[-.168, 0, 0, .081], [-.165, .157, .253, .079],
      [-.138, .187, .276, .08], [-.104, .189, .277, .083], [-.083, .17, .256, .084], [-.08, 0, 0, .084]])
    profile(shoe, p.canvas, [[-.108, 0, 0, .081], [-.102, .185, .273, .08], [-.047, .181, .263, .076],
      [.018, .163, .226, .053], [.09, .141, .168, .012], [.146, .103, .114, -.012], [.158, 0, 0, -.012]])
    oval(shoe, p.trim, 0, -.014, .258, .149, .044, .077)
    for (let i = 0; i < 3; i++) {
      oval(shoe, p.lace, 0, .109 - i * .019, .094 + i * .046, .098 + i * .007, .013, .013)
        .rotation.y = sign * (i % 2 ? .12 : -.12)
    }
    return { sign, thigh, calf, shoe, anchor: new THREE.Vector3(sign * .207, -.015, 0),
      pole: new THREE.Vector3(sign * .12, 0, 1) }
  })

  const solve = jointSolver()
  const inversePose = new THREE.Matrix4()
  const grip = new THREE.Vector3()
  const gesture = new THREE.Vector3()
  const foot = new THREE.Vector3()
  const tumble = new THREE.Vector3()
  let lastTilt = 0
  let fallSide = 1
  let wasFalling = false
  let wasInAir = false
  let landed = -Infinity

  root.userData.update = (g, t) => {
    const b = g.body
    const falling = b.fall > 0
    if (falling && !wasFalling) fallSide = Math.sign(lastTilt || b.lean || b.vx) || 1
    const crash = falling ? smoothstep(1.15 - b.fall, 0, .26) * smoothstep(b.fall, 0, .43) : 0
    const inAir = b.y > .02
    if (!inAir && wasInAir) landed = t
    const land = 1 - smoothstep(t - landed, 0, .19)
    const walk = clamp(Math.hypot(b.vx, b.vz) / 4.6, 0, 1) * (1 - crash)
    const gait = walk * (1 - smoothstep(b.y, .03, .22))
    const air = smoothstep(b.y, 0, .33) * (1 - crash)
    const sway = Math.sin(b.stride) * gait
    const tilt = b.tilt * .70 + b.lean * .055 + sway * .05
    const sinYaw = Math.sin(b.yaw)
    const cosYaw = Math.cos(b.yaw)
    root.position.set(b.x, b.y, b.z)
    facing.rotation.y = b.yaw
    hips.position.set(b.lean * .075 + crash * fallSide * .29,
      .852 + Math.sin(t * 3.1) * .014 + (Math.cos(b.stride * 2) * .024 - .037) * gait - .52 * crash - .084 * land,
      -.061 * crash)
    hips.rotation.set(.115 * gait - .105 * air + .073 * crash, .07 * sway, -lerp(tilt, fallSide * 1.47, crash))
    hips.updateMatrix()
    inversePose.copy(hips.matrix).invert()

    shadow.position.set(hips.position.x * cosYaw * .85, .036 - b.y, -hips.position.x * sinYaw * .85)
    shadow.rotation.z = b.yaw
    shadow.scale.set(1.10 + air * .19 + crash * .63, .68 + air * .135, 1)
    shadow.material.opacity = .30 - air * .115

    for (const { sign, thigh, calf, shoe, anchor, pole } of legs) {
      const cycle = b.stride + (sign === 1 ? Math.PI : 0)
      const lift = Math.max(0, -Math.sin(cycle))
      foot.set(sign * (.251 + air * .054), .168 + lift * .208 * gait + air * (sign === 1 ? .18 : .105),
        .035 + Math.cos(cycle) * .305 * gait + air * sign * .155)
      if (crash > 0) {
        tumble.set(sign * .253, -.60, .18 + sign * .144).applyMatrix4(hips.matrix)
        foot.lerp(tumble, crash)
        foot.y = Math.max(foot.y, .168 - b.y + .049 * crash)
      }
      foot.applyMatrix4(inversePose)
      const ankle = solve(thigh, calf, anchor, foot, pole, .381, .365)
      shoe.position.copy(ankle).applyMatrix4(hips.matrix)
      shoe.rotation.set(lift * gait * .22 - air * .31, sign * .16, -fallSide * crash * .96)
    }

    const currentTarget = target(g)
    const toPose = (point, y, out) => {
      const dx = point.x - b.x
      const dz = point.z - b.z
      return out.set(dx * cosYaw - dz * sinYaw, y - b.y, dx * sinYaw + dz * cosYaw).applyMatrix4(inversePose)
    }
    for (const arm of arms) {
      const { side, sign, upper, lower, anchor, pole } = arm
      const held = g.items.find(o => o.hand === side && !o.gone)
      const timer = b[side]
      const pressed = timer >= .30 && timer > arm.timer
      arm.toss = !held && timer > 0 && (pressed ? arm.held : arm.toss)
      arm.shake = g.stage === 2 && timer > 0 && (timer > .43 || arm.shake && !pressed)
      grip.set(sign * (.623 + air * .225 + crash * .175), -.24 + air * .53 + crash * .57,
        .09 - sign * sway * .253 + air * .11 + Math.sin(t * 3.1 + sign) * .024)
      if (held) {
        toPose(held, held.y, grip)
      } else if (timer > 0) {
        const reach = smoothstep(timer, 0, .23) * (1 - crash)
        if (arm.toss) {
          gesture.set(sign * (.63 + .34 * reach), .19 + .99 * reach, .82 - .58 * reach)
        } else if (arm.shake) {
          toPose(interviewer, b.y + 1.12 + .085 * Math.sin((.85 - timer) * 24), gesture)
          gesture.x = lerp(gesture.x, sign * .58, .73)
        } else {
          let nearby = currentTarget?.kind && distance(b, currentTarget) < 1.9 ? currentTarget : null
          if (!nearby) {
            let range = 2.16
            for (const item of g.items) {
              if (item.gone || item.hand) continue
              const gap = distance(b, item)
              if (gap >= range) continue
              nearby = item
              range = gap
            }
          }
          if (nearby) toPose(nearby, nearby.y, gesture)
          else {
            const aim = handPoint(b, side)
            toPose(aim, aim.y - .08, gesture)
          }
        }
        grip.lerp(gesture, reach)
      }
      solve(upper, lower, anchor, grip, pole, .432, .528)
      arm.held = Boolean(held)
      arm.timer = timer
    }

    const focus = currentTarget ?? g.items.find(o => o.hand && !o.gone)
    const close = focus && distance(b, focus) < 3.2
    if (close) toPose(focus, focus.y ?? .84, gesture)
    const look = close ? clamp(Math.atan2(gesture.x, Math.max(.48, gesture.z)), -.53, .53) : Math.sin(t * 1.27) * .105
    head.rotation.set(-.105 - air * .085 + (close ? .077 : 0) + .16 * crash,
      look * .31 - sway * .15, -tilt * .50 + Math.sin(t * 2.1) * .038 + crash * fallSide * .23)
    const blinkTime = (t + 1.2) % 3.86
    const blink = blinkTime < .18 ? Math.sin(Math.PI * blinkTime / .18) ** 2 : 0
    const alarm = Math.min(1, air * .56 + crash * .9 + Math.abs(tilt) * .52)
    for (const { sign, lids, pupil, brow } of eyes) {
      lids.scale.y = (1 + .072 * alarm) * (1 - .948 * blink)
      pupil.position.x = -sign * .027 + look * .101
      pupil.position.y = -.014 - (close ? .026 : 0) + air * .017
      pupil.position.z = .112 - Math.abs(pupil.position.x) * .15
      brow.rotation.z = sign * (-.28 + .55 * alarm) + .085 * Math.sin(t * 2.4 + sign)
      brow.position.y = (sign === 1 ? .239 : .225) + alarm * .055 + b.talk * .025
    }
    const syllable = b.talk > 0 ? Math.sin(b.talk * 24) ** 2 * smoothstep(b.talk, 0, .11) : 0
    mouth.scale.set(.87 + .19 * syllable - .23 * alarm, .62 + .77 * syllable + .67 * alarm, 1)
    mouth.rotation.z = -.075 + .13 * syllable - .14 * tilt
    flutterTie(t, walk, air, tilt)

    wasFalling = falling
    wasInAir = inAir
    lastTilt = b.tilt
  }

  root.userData.update(createGame(), 0)
  return root
}
