import { interviewer } from './simulation.js'

// Both rigs reach for the same world-space point. The player's pose is
// authoritative, so this never tugs the networked body towards the interviewer.
export function handshakePoint(b, side, partner = interviewer) {
  const dx = partner.x - b.x, dz = partner.z - b.z
  const length = Math.max(.01, Math.hypot(dx, dz))
  const reach = Math.min(.85, length * .48)
  const offset = side === 'left' ? .28 : -.28
  return {
    x: b.x + (dx * reach + dz * offset) / length,
    z: b.z + (dz * reach - dx * offset) / length,
    y: b.y + 1.16 + .1 * Math.sin((.85 - b[side]) * 24)
  }
}
