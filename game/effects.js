import { Group, Mesh, MeshBasicMaterial, RingGeometry, Sprite, SpriteMaterial } from 'three'
import { handshakePoint } from './handshake.js'
import { handPoint } from './simulation.js'
import { effectMaps } from './effects-art.js'

// Solo mutates its state in place. Online play may show several interpolated
// frames per update. Compare values across draws, never snapshot identities.
export function captureCues(g) {
  const b = g.body
  return {
    stage:g.stage, phase:g.phase, falls:g.falls, throws:g.throws, task:g.task,
    left:b.left, right:b.right, talk:b.talk, vy:b.vy, fall:b.fall,
    step:Math.floor(b.stride / Math.PI),
    wall:Math.abs(b.x) >= 5.39 || Math.abs(b.z) >= 3.49,
    items:g.items.map(({hand, gone, vx, vy, vz})=>({hand, gone, vx, vy, vz}))
  }
}

export function playCues(g, prev, now, emit, partner) {
  if (!prev || prev.stage !== now.stage || prev.phase !== 'playing') return
  const b = g.body
  const shake = g.stage === 2 && prev.task === 0 && now.task > 0
  const fell = now.falls > prev.falls
  if (fell) emit('fall', b)
  // Wait for the torso to tip over, or for the floor if it tipped in midair.
  const down = state => state.fall > 0 && state.fall <= .91 && state.vy === 0
  if (down(now) && !down(prev)) emit('crash', b)
  if (now.vy > 0 && prev.vy <= 0) emit('jump', b)
  else if (now.vy === 0 && prev.vy < 0 && !now.fall) emit('land', b)
  if (!b.fall && !b.y && now.step > prev.step && Math.hypot(b.vx,b.vz) > 1)
    emit('step', b, now.step % 2 ? 1 : -1)
  if (now.wall && !prev.wall && Math.hypot(b.vx,b.vz) > 2) emit('hit', b)

  let used = shake || fell
  if (shake) emit('shake', handshakePoint(b, b.left >= b.right ? 'left' : 'right', partner))
  if (now.throws > prev.throws) {
    emit('throw', b)
    used = true
  }
  let ate = false
  g.items.forEach((o, i)=>{
    const old = prev.items[i]
    if (o.gone && !old.gone) {
      ate = g.stage === 3 || (g.stage === 1 && o.kind === 'coffee')
      if (ate) emit(o.kind==='coffee' ? 'drink' : 'eat', b)
      else emit('drop', o)
      used = true
    } else if (o.hand && !old.hand) {
      emit('grab', handPoint(b, o.hand))
      used = true
    } else if (!o.hand && !old.hand && !o.gone &&
      ((old.vy < -3 && o.vy >= 0) || old.vx*o.vx < -6 || old.vz*o.vz < -6)) {
      emit('hit', o)
    }
  })
  if (!ate && now.talk > prev.talk) emit('talk', b, partner?.x > b.x ? -1 : 1)
  if (!used && (now.left > prev.left || now.right > prev.right))
    emit('reach', handPoint(b, now.left > prev.left ? 'left' : 'right'))
  if (now.phase === 'break') emit(g.results.at(-1) ? 'win' : 'fail', b)
  else if (now.task > prev.task && !shake) emit('progress', b)
}

export function createEffects(scene, sound) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const maps = effectMaps()
  const group = new Group()
  group.name = 'Action marks'
  scene.add(group)
  const pool = []
  const ringGeo = new RingGeometry(.52, .86, 24)
  ringGeo.rotateX(-Math.PI / 2)
  const rings = []
  let previous, time, kick, strength, sweatAt, trailAt

  function reset() {
    previous = undefined
    kick = sweatAt = trailAt = -Infinity
    strength = 0
    for (const p of pool) p.sprite.visible = false
    for (const r of rings) r.mesh.visible = false
  }
  reset()

  function mark(kind, origin, dx, dy, size, life, vx = 0, vy = 0, rotation = 0) {
    if (reduced.matches) return
    let p = pool.find(p=>!p.sprite.visible)
    if (!p) {
      if (pool.length === 56) return
      const sprite = new Sprite(new SpriteMaterial({depthWrite:false, depthTest:false, toneMapped:false}))
      group.add(sprite)
      p = {sprite}
      pool.push(p)
    }
    Object.assign(p, {kind, start:time, life, size, rotation, vx, vy,
      x:origin.x + dx, y:origin.y + dy, z:origin.z})
    p.sprite.visible = true
    const word = kind==='eat' || kind==='drink' || kind==='bonk' || kind==='nice'
    p.sprite.renderOrder = word ? 12 : 10
    p.sprite.material.map = maps[kind]
  }

  function shockwave(origin, maxScale, color = 0xfff6dd, life = .34) {
    if (reduced.matches) return
    let r = rings.find(r=>!r.mesh.visible)
    if (!r) {
      if (rings.length === 6) return
      const mesh = new Mesh(ringGeo, new MeshBasicMaterial({
        color, transparent:true, opacity:.7, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4
      }))
      mesh.renderOrder = 6
      group.add(mesh)
      r = {mesh}
      rings.push(r)
    }
    Object.assign(r, {start:time, life, maxScale})
    r.mesh.visible = true
    r.mesh.material.color.setHex(color)
    r.mesh.position.set(origin.x, .042, origin.z)
    r.mesh.scale.setScalar(.25)
  }

  function burst(at, y, size, count, kind = 'star') {
    for (let i = 0; i < count; i++) {
      const a = .2 + (Math.PI - .4) * i / (count - 1)
      const x = Math.cos(a), h = Math.sin(a)
      mark(kind, at, x*size, y+h*size, size*(i%2 ? .76 : 1), .48+i%3*.055,
        x*size*1.85, h*size*1.75, x*.45)
    }
  }

  function confetti(at) {
    const kinds = ['confA', 'confB', 'confC', 'star']
    for (let i = 0; i < 16; i++) {
      const a = (i / 15) * Math.PI
      const x = Math.cos(a) * (1.2 + (i % 3) * .55)
      const h = .85 + Math.sin(a) * (1.55 + (i % 2) * .65)
      mark(kinds[i % kinds.length], at, x*.35, 1.9 + h*.2, .34 + (i%3)*.06, .95 + (i%4)*.12,
        x*1.55, h*1.25, (i%2?1:-1)*(.6 + (i%3)*.4))
    }
  }

  function dust(at, size) {
    for (const side of [-1,1]) {
      mark('puff', at, side*.34, .14, size, .41, side*.58, .15)
      mark('puff', at, side*.62, .09, size*.66, .31, side*.68, .10)
    }
  }

  function impact(amount) {
    kick = time
    strength = amount
  }

  function emit(event, at, side) {
    switch (event) {
      case 'step':
        sound(side > 0 ? 108 : 126, 48, .065)
        mark('puff', {...at, z:at.z - side*.23*Math.sin(at.yaw) - at.vz*.05},
          side*.23*Math.cos(at.yaw) - at.vx*.05, .11, .28, .25, -at.vx*.05, .12)
        break
      case 'jump':
        sound(170, 620, .22)
        dust({...at, y:0}, .44)
        shockwave(at, .95, 0xfff5d6, .30)
        break
      case 'land':
        sound(142, 36, .14)
        dust(at, .56)
        shockwave(at, 1.25, 0xfff3cf, .34)
        impact(.042)
        break
      case 'fall':
        sound(275, 53, .29)
        mark('sweat', at, .72, 2.58, .44, .48, .58, .30, .52)
        break
      case 'crash':
        sound(123, 32, .19)
        dust(at, .66)
        shockwave(at, 1.55, 0xffdf7a, .40)
        burst(at, .48, .54, 6)
        mark('bonk', at, at.x > 0 ? -1.15 : 1.15, 1.55, 1.58, .66, (at.x > 0 ? -.22 : .22), .45, (at.x > 0 ? -.12 : .12))
        impact(.082)
        break
      case 'throw': sound(394, 63, .18); break
      case 'hit':
        sound(at.kind === 'weight' ? 104 : 214, 43, .13)
        burst(at, at.kind ? 0 : .94, .35, 3)
        impact(.03)
        break
      case 'talk':
        sound(187, 291, .16)
        mark('chirp', at, side*.88, 2.15, .58, .42, side*.30, .09, side<0 ? Math.PI : 0)
        break
      case 'reach':
        sound(480, 215, .072)
        mark('streak', at, 0, 0, .44, .17, 0, .18, .78)
        break
      case 'shake':
        sound(515, 835, .1)
        burst(at, -.14, .38, 5)
        mark('nice', at, 0, 1.25, 1.55, .68, 0, .42, -.08)
        break
      case 'grab': sound(338, 715, .095); burst(at, 0, .34, 4, 'gleam'); break
      case 'drop': sound(290, 91, .145); burst(at, .1, .44, 5); shockwave(at, 1.05, 0x69ff94, .34); break
      case 'eat':
      case 'drink': {
        const direction=at.x>0 ? -1 : 1
        if (event==='drink') sound(223, 612, .2)
        else sound(501, 122, .125)
        // Keep the cue on the inner side of the room, clear of the face.
        mark(event,at,1.52*direction,2.04,1.94,.76,.28*direction,.46,.14*direction)
        break
      }
      case 'progress': burst(at, 2.4, .38, 3, 'gleam'); break
      case 'win':
        burst(at, 2.17, .58, 7)
        confetti(at)
        break
      case 'fail': mark('sweat', at, .72, 2.55, .62, .76, .24, -.28, .34); break
    }
  }

  function update(g, t, camera, shakeEnabled, partner) {
    time = t
    if (previous?.stage !== g.stage) reset()
    const now = captureCues(g)
    playCues(g, previous, now, emit, partner)
    previous = now

    const b = g.body
    if (!reduced.matches && g.phase === 'playing') {
      if (!b.fall && (Math.abs(b.tilt) > .52 || g.clock < 6) && t >= sweatAt) {
        const side = b.tilt < 0 ? 1 : -1
        mark('sweat', b, side*.72, 2.46, .43, .52, side*.36, .16, side*.36)
        sweatAt = t + .90
      }
      if (t >= trailAt) {
        for (const o of g.items) {
          if (o.hand || o.gone || o.y < .45 || Math.hypot(o.vx,o.vz) < 3) continue
          const slope = .8*o.vy - .6*o.vz
          mark('streak', {...o, z:o.z-o.vz*.084}, -o.vx*.084, -o.vy*.084, .56, .15, 0, 0, Math.atan2(slope,o.vx))
        }
        trailAt = t + .065
      }
    }
    for (const p of pool) {
      const {sprite, kind} = p
      if (!sprite.visible) continue
      const u = (t-p.start) / p.life
      if (u >= 1 || reduced.matches) {
        sprite.visible = false
        continue
      }
      const move = u*(2-u)
      const isConfetti = kind.startsWith('conf')
      const fall = (kind === 'star' || kind === 'sweat' ? .78 : isConfetti ? 1.55 : 0) * u * u
      const flutter = isConfetti ? Math.sin(u * 14 + p.rotation * 5) * .22 : 0
      sprite.position.set(p.x + p.vx*move + flutter, p.y + p.vy*move - fall, p.z)
      sprite.scale.setScalar(p.size * (.76 + .38*Math.sin(u*Math.PI)))
      sprite.material.rotation = p.rotation * (kind === 'star' || isConfetti ? 1 + u * 5 : 1)
      sprite.material.opacity = Math.min(1, (1-u)*2.2) * (kind === 'puff' ? .78 : 1)
    }
    for (const r of rings) {
      if (!r.mesh.visible) continue
      const u = (t - r.start) / r.life
      if (u >= 1 || reduced.matches) {
        r.mesh.visible = false
        continue
      }
      const ease = 1 - (1 - u) ** 2
      r.mesh.scale.setScalar(.25 + ease * r.maxScale)
      r.mesh.material.opacity = (1 - u) * .68
    }
    // render.js restores the camera each frame before this short impulse.
    const age = t - kick
    if (shakeEnabled && !reduced.matches && age < .2) {
      const a = strength * (1-age/.2)**2
      camera.position.x += Math.sin(age*77)*a*.56
      camera.position.y -= Math.cos(age*58)*a
    }
  }

  function dispose() {
    group.removeFromParent()
    ringGeo.dispose()
    for (const {sprite} of pool) sprite.material.dispose()
    for (const {mesh} of rings) mesh.material.dispose()
    for (const map of Object.values(maps)) map.dispose()
  }
  return {update, reset, dispose}
}
