import { cargoDef } from './content'
import { GRAVITY, configOf, has, reportable } from './core'
import { clamp, rotate, type Vec3 } from './math'
import { canPlace, currentItem } from './packing'
import { NO_INPUT, type DriveInput, type DriveState, type PackCommand } from './types'
import { CAR_RADIUS } from './engine'
import { PROP_RADIUS, PROP_SPINE, ROAD_HALF, groundHeight, roadX } from './world'

// A stateless autopilot: the same state always gives the same input. Good enough to drive every build with no person
// and make every system run; not a good player. It knows nothing about bugs, so a bug fools it as it would a player.

/** Seconds of flight the bot wants before it starts a flip: enough to turn all the way over and level out. */
const FLIP_FLIGHT = 1.3

export function botInput(s: DriveState): DriveInput {
  if (s.phase === 'title') return { ...NO_INPUT, start: true }
  if (s.phase === 'pack') return { ...NO_INPUT, pack: packMove(s) }
  // Read a card for a moment, then take the first choice.
  if (s.card) return { ...NO_INPUT, choice: s.tick - s.card.openedTick > 48 ? 0 : null }
  const car = s.car
  const target = targetPoint(s)
  const want = Math.atan2(target[0] - car.pos[0], target[2] - car.pos[2])
  // Where the nose points now. car.yaw is the heading the wheels set, and stands still while the car is in the air:
  // steered by it, the bot kept wanting to turn through a whole highway jump while the car spun round under the key.
  const nose = rotate(car.rot, [0, 0, 1])
  let err = want - (car.grounded ? car.yaw : Math.atan2(nose[0], nose[2]))
  while (err > Math.PI) err -= Math.PI * 2
  while (err < -Math.PI) err += Math.PI * 2
  const speed = Math.hypot(car.vel[0], car.vel[2])
  // Positive steer turns right, which lowers yaw. Pressed against something, it steers its nose off the thing.
  const stuck = speed < 3 && car.grounded ? pressedAgainst(s) : 0
  const steer = stuck !== 0 ? stuck : clamp(-err * 2.2, -1, 1)
  // On the lot's loop, brake into a corner instead of running wide past it and off the line of the next ramp.
  const corner = configOf(s).world === 'lot' && Math.abs(err) > 0.45 && speed > 17
  const throttle = corner ? -0.6 : Math.abs(err) > 1 && speed > 10 ? 0.2 : 1
  const input: DriveInput = { ...NO_INPUT, throttle, steer }
  if (!car.grounded && has(s, 'tricks')) {
    // Flip forward when the flight is long enough to turn all the way over and level out, then hold level. A highway
    // ramp's hop (0.8 to 1 s) is too short: a flip started there lands on the roof.
    const h = Math.max(0, car.pos[1] - 0.95 - groundHeight(configOf(s).world, s.ramps, car.pos[0], car.pos[2]))
    const vy = car.vel[1]
    const tLand = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAVITY * h))) / GRAVITY
    const right = rotate(car.rot, [1, 0, 0])
    const rate = car.spin[0] * right[0] + car.spin[1] * right[1] + car.spin[2] * right[2]
    const goal = car.air.time + tLand > FLIP_FLIGHT ? Math.PI * 2 : 0
    const ahead = car.air.pitch + rate * tLand * 0.6
    input.pitch = goal > 0 && ahead < goal ? 1 : clamp((goal - ahead) * 2, -1, 1)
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

/**
 * Which way to steer off a solid thing the car's nose is against (1 right, -1 left), or 0 when nothing is there. A
 * car pressed square against the side of the bus with its target straight on through it stood there for good.
 */
function pressedAgainst(s: DriveState): number {
  const car = s.car
  const fwd: Vec3 = [Math.sin(car.yaw), 0, Math.cos(car.yaw)]
  const against = (x: number, z: number, r: number): number => {
    const dx = x - car.pos[0]
    const dz = z - car.pos[2]
    if (Math.hypot(dx, dz) > r + CAR_RADIUS + 0.3 || dx * fwd[0] + dz * fwd[2] <= 0) return 0
    // The thing's middle to the left of the nose (positive cross) means steer right.
    return dx * fwd[2] - dz * fwd[0] >= 0 ? 1 : -1
  }
  for (const p of s.props) {
    if (!p.solid || p.hit) continue
    const spine = PROP_SPINE[p.kind] ?? 0
    const along = clamp((car.pos[0] - p.pos[0]) * Math.sin(p.yaw) + (car.pos[2] - p.pos[2]) * Math.cos(p.yaw), -spine, spine)
    const side = against(p.pos[0] + along * Math.sin(p.yaw), p.pos[2] + along * Math.cos(p.yaw), PROP_RADIUS[p.kind])
    if (side !== 0) return side
  }
  for (const c of s.clouds) {
    if (c.state !== 'down') continue
    const side = against(c.pos[0], c.pos[2], Math.max(c.size[0], c.size[2]))
    if (side !== 0) return side
  }
  return 0
}

function targetPoint(s: DriveState): [number, number, number] {
  const car = s.car
  const world = configOf(s).world
  if (world === 'highway') {
    // Pure pursuit of a point ahead in the lane the next block leaves free (a wreck or a fallen cloud), or the middle
    // of the road when nothing is near. The lane is picked as soon as the block before is passed, so the car is across
    // before it reaches the next ramp: it cannot steer in the air.
    const speed = Math.hypot(car.vel[0], car.vel[2])
    const z = car.pos[2] + 8 + speed * 0.3
    let next: Vec3 | null = null
    for (const p of [
      ...s.props.filter((p) => p.kind === 'wreck' && !p.hit).map((p) => p.pos),
      ...s.clouds.filter((c) => c.state !== 'sky').map((c) => c.pos),
    ]) {
      if (p[2] + 4 < car.pos[2] || p[2] > car.pos[2] + 90 || Math.abs(p[0] - roadX(p[2])) > ROAD_HALF + 1) continue
      if (!next || p[2] < next[2]) next = p
    }
    const lane = next === null ? 0 : next[0] > roadX(next[2]) ? -2.7 : 2.7
    // On the way up a ramp, aim at the road where the car will come down: in the air it flies straight on, and the road
    // bends away under it.
    const ramp = s.ramps.find((r) => car.pos[2] > r.z - 35 && car.pos[2] < r.z + 4)
    const at = ramp ? ramp.z + 42 : z
    return [roadX(at) + lane, 0, at]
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
