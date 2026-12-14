import { cargoDef } from './content'
import { GRAVITY, configOf, has } from './core'
import { clamp, rotate } from './math'
import { canPlace, currentItem } from './packing'
import { reportable } from './playtest'
import { NO_INPUT, type DriveInput, type DriveState, type PackCommand } from './types'
import { groundHeight, roadX } from './world'

// A stateless autopilot: the same state always gives the same input. Good enough to drive every build with no person
// and make every system run; not a good player. It knows nothing about bugs, so a bug fools it as it would a player.

export function botInput(s: DriveState): DriveInput {
  if (s.phase === 'title') return { ...NO_INPUT, start: true }
  if (s.phase === 'pack') return { ...NO_INPUT, pack: packMove(s) }
  // Read a card for a moment, then take the first choice.
  if (s.card) return { ...NO_INPUT, choice: s.tick - s.card.openedTick > 48 ? 0 : null }
  const car = s.car
  const target = targetPoint(s)
  const want = Math.atan2(target[0] - car.pos[0], target[2] - car.pos[2])
  let err = want - car.yaw
  while (err > Math.PI) err -= Math.PI * 2
  while (err < -Math.PI) err += Math.PI * 2
  // Positive steer turns right, which lowers yaw.
  const steer = clamp(-err * 2.2, -1, 1)
  const speed = Math.hypot(car.vel[0], car.vel[2])
  const throttle = Math.abs(err) > 1 && speed > 10 ? 0.2 : 1
  const input: DriveInput = { ...NO_INPUT, throttle, steer }
  if (!car.grounded && has(s, 'tricks')) {
    // Flip forward while there is time for a whole turn before landing, then hold level.
    const h = Math.max(0, car.pos[1] - 0.95 - groundHeight(configOf(s).world, s.ramps, car.pos[0], car.pos[2]))
    const vy = car.vel[1]
    const tLand = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAVITY * h))) / GRAVITY
    const right = rotate(car.rot, [1, 0, 0])
    const rate = car.spin[0] * right[0] + car.spin[1] * right[1] + car.spin[2] * right[2]
    const goal = car.air.time + tLand > 1.0 ? Math.PI * 2 : 0
    const ahead = car.air.pitch + rate * tLand * 0.6
    input.pitch = goal > 0 && ahead < goal ? 1 : clamp((goal - ahead) * 2, -1, 1)
    input.roll = 0
  }
  return input
}

/** A player who notices things: report a bug once it has been on screen for a second. */
export function botWantsReport(s: DriveState): boolean {
  return reportable(s).some((b) => {
    const g = s.seen[b]!
    return s.t - g.first >= 1 || s.t > g.until
  })
}

function targetPoint(s: DriveState): [number, number, number] {
  const car = s.car
  const world = configOf(s).world
  if (world === 'highway') {
    const z = car.pos[2] + 18
    let x = roadX(z)
    // Swerve round the next wreck or fallen cloud in our lane.
    const blocks = [
      ...s.props.filter((p) => p.kind === 'wreck' && !p.hit).map((p) => p.pos),
      ...s.clouds.filter((c) => c.state !== 'sky').map((c) => c.pos),
    ]
    for (const p of blocks) {
      const ahead = p[2] - car.pos[2]
      if (ahead < 2 || ahead > 40) continue
      if (Math.abs(p[0] - x) < 3.4) {
        x = p[0] + (p[0] > roadX(p[2]) ? -4.4 : 4.4)
        break
      }
    }
    return [x, 0, z]
  }
  const r = s.route
  // The open plate runs forward in z: aim for the first waypoint still ahead.
  if (world === 'baseplate') return r.find((p) => p[2] > car.pos[2] + 3) ?? r[r.length - 1]!
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < r.length; i++) {
    const d = Math.hypot(r[i]![0] - car.pos[0], r[i]![2] - car.pos[2])
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return r[(best + 1) % r.length]!
}

function packMove(s: DriveState): PackCommand {
  const p = s.packing!
  const item = currentItem(p)
  if (!item) return 'done'
  // The first spot it fits, either way round.
  for (const rotated of [p.cursor.rotated, !p.cursor.rotated]) {
    const w = rotated === p.cursor.rotated ? item.w : item.h
    const h = rotated === p.cursor.rotated ? item.h : item.w
    for (let y = 0; y < p.rows; y++) {
      for (let x = 0; x < p.cols; x++) {
        if (!canPlace(p, x, y, w, h)) continue
        if (rotated !== p.cursor.rotated) return 'rotate'
        if (p.cursor.x < x) return 'right'
        if (p.cursor.x > x) return 'left'
        if (p.cursor.y < y) return 'down'
        if (p.cursor.y > y) return 'up'
        return 'place'
      }
    }
  }
  const anyFits = p.queue.some((id) => {
    const d = cargoDef(id)!
    for (let y = 0; y < p.rows; y++)
      for (let x = 0; x < p.cols; x++) if (canPlace(p, x, y, d.w, d.h) || canPlace(p, x, y, d.h, d.w)) return true
    return false
  })
  return anyFits ? 'next' : 'done'
}
