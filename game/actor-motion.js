import { MathUtils } from 'three'

const { clamp, smoothstep, lerp } = MathUtils

// All inputs are read-only snapshots from the same simulated frame as the IK.
// Returning a closure keeps each actor's animated geometry independent.
export function createActorMotion({ head, eyes, mouth, fringe }, arms) {
  return (g, t, { look, close, air, tilt, crash, fallSide, sway, land, gait, seat, cheer, slump, bite, heavy }) => {
    const b = g.body
    const bounce = Math.sin(t * 3.1)
    const speaking = smoothstep(b.talk, 0, .11)
    const syllable = speaking * Math.sin(b.talk * 22) ** 2
    const win = g.phase === 'break' && g.results.at(-1) === true
    const eating = bite ? clamp(bite.remaining * 1.4, 0, 1) : 0
    const chew = eating * Math.sin(t * 26) ** 2
    const strain = clamp(heavy * .55, 0, 1) * (1 - seat)
    const pleased = win ? 1 - air * (1 - cheer) : Math.max(eating * .85, smoothstep(g.flash, 0, .75) * Number(g.notice === '+100'))
    const hurry = g.phase === 'playing' ? 1 - smoothstep(g.clock, 4, 10) : 0
    const alarm = clamp(.92 * air + .98 * crash + Math.abs(tilt) * 1.05 + .54 * hurry + Math.abs(b.wobble) * .062, 0, 1) * (1 - seat)
    const squint = clamp(.74 * land + .20 * gait + .38 * pleased + .55 * eating + .42 * strain, 0, 1)
    const flinch = Math.sin(t * 37) * alarm
    head.position.y = 1.336 + .021 * bounce - .058 * land + .038 * air - .022 * strain
    head.rotation.set(-.458 - air * .098 + (close ? .064 : 0) + .075 * land - .082 * gait + .042 * bounce
      - .082 * cheer + .14 * slump - .05 * chew, look * .34 - sway * .15 - .25 * seat,
      -tilt * .50 + Math.sin(t * 2.1) * .048 + crash * fallSide * .26 + flinch * .028 + .10 * cheer)
    head.scale.set(1 + .055 * land - .025 * air + .03 * chew, 1 - .072 * land + .032 * air - .02 * chew, 1)
    fringe.rotation.z = -.032 * bounce + .088 * sway - .044 * b.wobble + .086 * land
    fringe.rotation.x = -.11 * air + .055 * sway + .08 * land

    const blinkTime = (t + 1.2) % 4.13
    const blink = blinkTime < .17 ? Math.sin(Math.PI * blinkTime / .17) ** 2 : 0
    const glance = Math.sin(t * 2.2) * .018
    for (const { sign, lids, pupil, brow, h } of eyes) {
      lids.scale.y = (1 + .055 * alarm - squint * .44) * (1 - .956 * blink)
      const x = -sign * .044 + look * .102 + glance + .014 * flinch - .024 * seat
      const y = .012 - sign * (.009 + .024 * alarm) - (close ? .048 : 0) + air * .026
      // Project pupils onto the ellipsoid, then align to the local tangent.
      pupil.position.set(x,y,.018 + .110 * Math.sqrt(Math.max(.01, 1 - (x / .206) ** 2 - (y / h) ** 2)))
      pupil.rotation.set(-y * 2.7, x * 2.9, 0)
      pupil.scale.setScalar(1 - .24 * alarm + .05 * pleased)
      brow.rotation.z = sign * (-.18 - .36 * alarm + .52 * squint - .28 * strain) + .12 * Math.sin(t * 2.4 + sign)
      brow.position.set(sign * .050, h + .040 + .034 * alarm + .020 * speaking - .062 * squint - .025 * strain, .102)
    }
    const mouthOpen = .034 + .056 * syllable + .048 * chew + .050 * alarm + .028 * pleased - .015 * squint
    const mouthSmile = lerp(-.016 - .038 * alarm + .020 * syllable - .024 * strain, .078, pleased)
    mouth(.166 - .060 * syllable + .046 * alarm + .034 * pleased + .022 * strain,
      mouthOpen, mouthSmile, -.010 - .048 * tilt,
      .50 + .78 * squint + .45 * strain - .38 * syllable)
    for (const { sign, hand, fingers, held, timer } of arms) {
      const reach = smoothstep(timer, 0, .24)
      hand.rotation.set(.088 + .11 * bounce + .13 * sway, sign * (.32 - .56 * reach),
        sign * (.16 + .20 * air + .27 * crash - .27 * reach))
      const curl = sign < 0 ? cheer : 0
      fingers.rotation.x = held ? -1.42 : lerp(-.52 + .55 * (reach + air) + .09 * bounce, -1.48, curl)
    }
  }
}
