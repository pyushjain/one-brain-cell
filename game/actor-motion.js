import { MathUtils } from 'three'

const { clamp, smoothstep, lerp } = MathUtils

// All inputs are read-only snapshots from the same simulated frame as the IK.
// Returning a closure keeps each actor's animated geometry independent.
export function createActorMotion({ head, eyes, mouth, fringe }, arms) {
  return (g, t, { look, close, air, tilt, crash, fallSide, sway, land, gait, seat, cheer, slump }) => {
    const b = g.body
    const bounce = Math.sin(t * 3.1)
    const speaking = smoothstep(b.talk, 0, .11)
    const syllable = speaking * Math.sin(b.talk * 22) ** 2
    const win = g.phase === 'break' && g.results.at(-1) === true
    const pleased = win ? 1 - air * (1 - cheer) : smoothstep(g.flash, 0, .75) * Number(g.notice === '+100')
    const hurry = g.phase === 'playing' ? 1 - smoothstep(g.clock, 4, 10) : 0
    const alarm = clamp(.9 * air + .98 * crash + Math.abs(tilt) + .54 * hurry + Math.abs(b.wobble) * .059, 0, 1) * (1 - seat)
    const squint = clamp(.74 * land + .23 * gait + .32 * pleased, 0, 1)
    const flinch = Math.sin(t * 37) * alarm
    head.position.y = 1.336 + .019 * bounce - .054 * land + .035 * air
    head.rotation.set(-.476 - air * .092 + (close ? .061 : 0) + .07 * land - .08 * gait + .04 * bounce
      - .069 * cheer + .12 * slump, look * .31 - sway * .15 - .25 * seat,
      -tilt * .49 + Math.sin(t * 2.1) * .044 + crash * fallSide * .25 + flinch * .025 + .09 * cheer)
    head.scale.set(1 + .047 * land, 1 - .067 * land, 1)
    fringe.rotation.z = -.027 * bounce + .075 * sway - .04 * b.wobble + .08 * land
    fringe.rotation.x = -.1 * air + .05 * sway + .074 * land

    const blinkTime = (t + 1.2) % 4.27
    const blink = blinkTime < .18 ? Math.sin(Math.PI * blinkTime / .18) ** 2 : 0
    const glance = Math.sin(t * 2.4) * .014
    for (const { sign, lids, pupil, brow, h } of eyes) {
      lids.scale.y = (1 + .048 * alarm - squint * .42) * (1 - .956 * blink)
      const x = -sign * .047 + look * .098 + glance + .013 * flinch - .024 * seat
      const y = .012 - sign * (.01 + .023 * alarm) - (close ? .049 : 0) + air * .023
      // Project pupils onto the ellipsoid, then align to the local tangent.
      pupil.position.set(x,y,.024 + .112 * Math.sqrt(1 - (x / .203) ** 2 - (y / h) ** 2))
      pupil.rotation.set(-y * 2.7, x * 2.9, 0)
      pupil.scale.setScalar(1 - .23 * alarm)
      brow.rotation.z = sign * (-.21 - .35 * alarm + .55 * squint) + .12 * Math.sin(t * 2.4 + sign)
      brow.position.set(sign * .051, h + .042 + .031 * alarm + .018 * speaking - .062 * squint, .105)
    }
    mouth(.171 - .064 * syllable + .046 * alarm + .027 * pleased,
      .041 + .053 * syllable + .045 * alarm + .025 * pleased - .013 * squint,
      lerp(-.029 - .029 * alarm + .018 * syllable, .069, pleased), -.012 - .044 * tilt,
      .47 + .81 * squint - .37 * syllable)
    for (const { sign, hand, fingers, held, timer } of arms) {
      const reach = smoothstep(timer, 0, .24)
      hand.rotation.set(.083 + .1 * bounce + .125 * sway, sign * (.32 - .56 * reach),
        sign * (.152 + .19 * air + .26 * crash - .27 * reach))
      const curl = sign < 0 ? cheer : 0
      fingers.rotation.x = held ? -1.42 : lerp(-.54 + .55 * (reach + air) + .086 * bounce, -1.48, curl)
    }
  }
}
