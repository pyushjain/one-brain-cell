import * as THREE from 'three'
import { createGame, distance, goalAt, handPoint, scenes, target } from './simulation.js'

import { handshakePoint } from './handshake.js'
import { joint, sculptor } from './actor-mesh.js'
import { buildArm, buildLeg, dress } from './actor-costume.js'
import { buildFace } from './actor-face.js'
import { createActorMotion } from './actor-motion.js'

const down = new THREE.Vector3(0, -1, 0)
const clamp = THREE.MathUtils.clamp
const { lerp, smoothstep } = THREE.MathUtils
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const node = new THREE.Mesh(geometry, material)
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

function groundShadow(parent) {
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = (i % size + .5) * 2 / size - 1
    const z = (Math.floor(i / size) + .5) * 2 / size - 1
    pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - x * x - z * z) ** 2.2)], i * 4)
  }
  const map = new THREE.DataTexture(pixels, size, size)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  const shadow = mesh(parent, new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
    color: 0x261d3a, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1
  }))
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

function tieBlade(parent, material, inkMaterial) {
  const width = [.053, .069, .088, .104, 0]
  function ribbon(extra, zOffset, mat) {
    const positions = new THREE.BufferAttribute(new Float32Array(width.length * 6), 3)
    positions.setUsage(THREE.DynamicDrawUsage)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', positions)
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(
      width.flatMap((_, i) => [0, i / (width.length - 1), 1, i / (width.length - 1)]), 2))
    geometry.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7, 6, 8, 7])
    const blade = mesh(parent, geometry, mat)
    blade.frustumCulled = false
    return { positions, geometry, extra, zOffset }
  }
  const front = ribbon(0, 0, material)
  const outline = ribbon(.016, -.007, inkMaterial)
  return (t, walk, air, sway) => {
    const flutter = Math.sin(t * 8.7) * (.02 + .035 * walk + .022 * air)
    for (const part of [front, outline]) {
      width.forEach((w, i) => {
        const u = i / (width.length - 1)
        const hw = w ? w + part.extra : part.extra * .45
        const x = (flutter * 2 + sway * .41 - .032) * u * u
        const y = .68 - u * (.435 + (part.extra ? .018 : 0) - .08 * air)
        const z = .352 + part.zOffset + u * (.058 + .22 * walk + .17 * air) + Math.sin(u * Math.PI) * .034
        part.positions.setXYZ(i * 2, x - hw, y + flutter * u, z)
        part.positions.setXYZ(i * 2 + 1, x + hw, y - flutter * u, z + flutter * u)
      })
      part.positions.needsUpdate = true
      part.geometry.computeVertexNormals()
    }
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
  const facing = joint(root, 'Facing')
  const hips = joint(facing, 'Pelvis')
  const shadow = groundShadow(root)
  const batch = sculptor()
  dress(hips, batch)
  const flutterTie = tieBlade(
    hips,
    new THREE.MeshStandardMaterial({color: 0x7a56f8, roughness: .62, side: THREE.DoubleSide}),
    new THREE.MeshBasicMaterial({color: 0x201c38, side: THREE.DoubleSide})
  )
  const face = buildFace(hips, batch)
  const arms = [buildArm(hips, batch, 'left', 1), buildArm(hips, batch, 'right', -1)]
  const legs = [-1, 1].map(sign => buildLeg(hips, facing, batch, sign))
  const animate = createActorMotion(face, arms)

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
  let stage, breakStart

  root.userData.update = (g, t, partner, bite) => {
    const b = g.body
    if (stage !== g.stage) {
      stage = g.stage
      wasInAir = wasFalling = false
      landed = -Infinity
      lastTilt = 0
      breakStart = undefined
    }
    // Use render time between network snapshots. Resync on late joins or pause.
    const ended = g.phase === 'break'
    const elapsed = Math.max(0, 3 - g.clock)
    if (!ended) breakStart = undefined
    else if (breakStart === undefined || Math.abs(t - breakStart - elapsed) > .12 && g.clock <= 3) {
      breakStart = t - elapsed
    }
    const age = ended ? t - breakStart : 0
    const won = ended && g.results.at(-1)
    const sitting = won && g.stage === 2 && g.task === scenes[2].tasks.length
    const flight = sitting ? clamp(age / .56, 0, 1) : 0
    const seat = smoothstep(flight, 0, 1)
    const tuck = smoothstep(flight, .17, .91)
    const impact = smoothstep(flight, .89, 1) * (1 - smoothstep(age, .56, .76))
    const slump = ended && !won ? smoothstep(age, .05, .58) : 0
    const cheer = won ? smoothstep(age - (sitting ? .65 : 0), 0, .31) : 0
    const falling = b.fall > 0
    if (falling && !wasFalling) fallSide = Math.sign(lastTilt || b.lean || b.vx) || 1
    const crash = falling ? smoothstep(1.15 - b.fall, 0, .26) * smoothstep(b.fall, 0, .43) : 0
    const inAir = b.y > .02
    if (!inAir && wasInAir) landed = t
    const land = 1 - smoothstep(t - landed, 0, .19) + impact
    const walk = clamp(Math.hypot(b.vx, b.vz) / 4.6, 0, 1) * (1 - crash) * (1 - smoothstep(age, 0, .25))
    const gait = walk * (1 - smoothstep(b.y, .03, .22))
    const air = smoothstep(b.y, 0, .33) * (1 - crash) * (1 - tuck)
    const sway = Math.sin(b.stride) * gait
    const swing = Math.cos(b.stride - .15) * gait
    const tilt = (b.tilt * .70 + b.lean * .055 + sway * .05) * (1 - seat)
    let yaw = b.yaw
    if (partner && g.task > 0) {
      const shake = Math.max(b.left, b.right)
      const direction = Math.atan2(partner.x-b.x,partner.z-b.z) - yaw
      const facingPartner = shake > .43 || arms.some(arm=>arm.shake)
      if (facingPartner) yaw += Math.atan2(Math.sin(direction), Math.cos(direction))*smoothstep(shake,0,.27)
    }
    root.position.set(b.x, b.y, b.z)
    if (sitting) {
      // Continue the jump after the simulation stops. Turn along a stable
      // shortest arc to the chair base, then follow the upholstered swivel.
      const chair = goalAt(scenes[g.stage])
      const turn = .55 - yaw
      yaw += seat * (Math.atan2(Math.sin(turn), Math.cos(turn)) + .32 * Math.sin(t * 7))
      root.position.x = lerp(b.x, chair.x, seat)
      root.position.z = lerp(b.z, chair.z, seat)
      const arc = .25 + .56 * Math.max(0, b.vy)
      root.position.y = lerp(b.y, .105, flight) + arc * flight * (1 - flight)
    }
    const sinYaw = Math.sin(yaw)
    const cosYaw = Math.cos(yaw)
    facing.rotation.y = yaw
    hips.position.set(b.lean * .075 * (1 - seat) + crash * fallSide * .29,
      .852 + Math.sin(t * 3.1) * (.014 - .011 * seat) + (Math.cos(b.stride * 2) * .024 - .037) * gait
        - .41 * crash - .084 * land + .043 * impact - .052 * slump,
      -.061 * crash + .174 * seat)
    hips.rotation.set(.115 * gait - .105 * air + .073 * crash + .18 * impact - .056 * seat + .16 * slump,
      .07 * sway, -lerp(tilt, fallSide * 1.47, crash))
    // Subtle squash-and-stretch on takeoff, landing, and idle breathing (1.0 when seated).
    const breathe = Math.sin(t * 3.1) * .014 * (1 - seat)
    const squash = (land * .075 - air * .055) * (1 - seat)
    hips.scale.set(1 + squash + breathe, 1 - squash * 1.15 - breathe * .8, 1 + squash * .6)
    hips.updateMatrix()
    inversePose.copy(hips.matrix).invert()

    shadow.position.set(hips.position.x * cosYaw * .85, .036 - root.position.y, -hips.position.x * sinYaw * .85)
    shadow.rotation.z = b.yaw
    shadow.scale.set(1.16 + air * .19 + crash * .65, .74 + air * .14, 1)
    shadow.material.opacity = (.38 - air * .12) * (1 - seat)

    for (const { sign, thigh, calf, shoe, anchor, pole } of legs) {
      const cycle = b.stride + (sign === 1 ? Math.PI : 0)
      const lift = Math.max(0, -Math.sin(cycle))
      foot.set(sign * (.251 + air * .054), .168 + lift * .208 * gait + air * (sign === 1 ? .18 : .105),
        .035 + Math.cos(cycle) * .305 * gait + air * sign * .155)
      if (sitting) {
        const kick = sign * Math.sin(t * 5) * .047 + impact * .086
        foot.lerp(gesture.set(sign * .26, .482 + kick * .43, .734 + kick), tuck)
      }
      if (crash > 0) {
        tumble.set(sign * .253, -.60, .18 + sign * .144).applyMatrix4(hips.matrix)
        foot.lerp(tumble, crash)
        foot.y = Math.max(foot.y, .168 - b.y + .049 * crash)
      }
      foot.applyMatrix4(inversePose)
      const ankle = solve(thigh, calf, anchor, foot, pole, .381, .365)
      shoe.position.copy(ankle).applyMatrix4(hips.matrix)
      shoe.rotation.set(lift * gait * .22 - air * .31 - tuck * (.26 + sign * .1 * Math.sin(t * 5)),
        sign * .16, -fallSide * crash * .96)
    }

    const currentTarget = target(g)
    const toPose = (point, y, out) => {
      const dx = point.x - root.position.x
      const dz = point.z - root.position.z
      return out.set(dx * cosYaw - dz * sinYaw, y - root.position.y, dx * sinYaw + dz * cosYaw).applyMatrix4(inversePose)
    }
    let heavy = 0
    for (const arm of arms) {
      const { side, sign, upper, lower, anchor, pole } = arm
      const held = g.items.find(o => o.hand === side && !o.gone)
      if (held?.kind === 'weight') heavy++
      const timer = b[side]
      const pressed = timer >= .30 && timer > arm.timer
      arm.toss = !held && timer > 0 && (pressed ? arm.held : arm.toss)
      arm.shake = g.stage === 2 && timer > 0 && (timer > .43 || arm.shake && !pressed)
      // Lively idle hand sway so the character feels ready to spring into chaos.
      const idleWave = Math.sin(t * 3.1 + sign * 1.1)
      grip.set(sign * (.695 + .022 * idleWave + air * .52 + crash * .36),
        -.215 + .028 * Math.cos(t * 3.1) + air * (1.02 - sign * .17) + crash * .69 + .09 * gait,
        .12 + sign * swing * .37 + air * (.22 + sign * .12) + idleWave * .035)
      if (held) {
        toPose(held, held.y, grip)
        // When facing away from camera, open the carrying arm slightly outward
        // so grabbed items remain readable past the torso silhouette.
        const away = smoothstep(-cosYaw, .15, .85)
        grip.x += sign * .14 * away
        grip.y += .08 * away
      } else if (timer > 0) {
        const reach = smoothstep(timer, 0, .23) * (1 - crash)
        if (arm.toss) {
          gesture.set(sign * (.63 + .34 * reach), .19 + .99 * reach, .82 - .58 * reach)
        } else if (arm.shake) {
          const point = handshakePoint(b, side, partner)
          toPose(point, point.y, gesture)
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
      const rest = held ? 0 : tuck
      pole.set(sign * (.68 - .53 * rest), -.17, -.54)
      if (rest) grip.lerp(gesture.set(sign * .544, .215, .437), rest)
      if (!held && sign < 0 && cheer) {
        const pump = .14 * Math.sin(age * 10) * (1 - smoothstep(age, 1.35, 2))
        grip.lerp(gesture.set(-1.01, 1.19 + pump, .35), cheer)
      }
      if (!held && bite?.side===side) {
        toPose(bite.point,bite.point.y-.11,gesture)
        gesture.x+=sign*.177
        grip.lerp(gesture,bite.remaining)
      }
      solve(upper, lower, anchor, grip, pole, .432, .528)
      arm.held = Boolean(held)
      arm.timer = timer
    }

    const focus = currentTarget ?? g.items.find(o => o.hand && !o.gone)
    const close = focus && distance(b, focus) < 3.2
    if (close) toPose(focus, focus.y ?? .84, gesture)
    const look = close ? clamp(Math.atan2(gesture.x, Math.max(.48, gesture.z)), -.53, .53) : Math.sin(t * 1.27) * .12
    animate(g, t, { look, close, air, tilt, crash, fallSide, sway, land, gait, seat, cheer, slump, bite, heavy })
    flutterTie(t, walk, air, tilt)

    wasFalling = falling
    wasInAir = inAir
    lastTilt = b.tilt
  }

  root.userData.update(createGame(), 0)
  return root
}
