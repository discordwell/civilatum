import { cargoDef } from './content'
import { on } from './core'
import { add, hash2, qAxisAngle, qIdentity, qMul, qYaw, rotate, scale, type Quat, type Vec3 } from './math'
import type { BugId, Cloud, DriveState, Gate, Look, Passenger, Prop, Ramp } from './types'
import { roadYaw } from './world'

// The boxes of the things that stand in the world, as the scene draws them and as the engine reckons with them: the
// camera stays in front of the solid ones, and a bug whose proof is one of them counts while the picture shows it. One
// function each, so the picture and the engine can never be looking at two different clouds.

/** What a box shows: a bug, or the car (whose look and motion show many). */
export type MarkTag = BugId | 'car'

/**
 * One box: centre, half size, rotation, colour, glow. `solid` boxes hide what is behind them from the camera; `tag` is
 * the bug a box gives away, if any.
 */
export type Emit = (c: Vec3, h: Vec3, q: Quat, col: Vec3, glow: number, solid: boolean, tag?: MarkTag | null) => void

export const ID = qIdentity()
const WHITE: Vec3 = [0.93, 0.93, 0.9]
const DARK: Vec3 = [0.1, 0.1, 0.11]
export const SKIN: Vec3 = [0.93, 0.74, 0.58]

/** A box placed in another box's frame. */
function part(emit: Emit, origin: Vec3, rot: Quat, local: Vec3, h: Vec3, col: Vec3, glow = 0, localRot?: Quat, solid = false, tag: MarkTag | null = null): void {
  emit(add(origin, rotate(rot, local)), h, localRot ? qMul(rot, localRot) : rot, col, glow, solid, tag)
}

/** A gate's height: the lot's arches, and the highway's gantries, tall enough that the chase camera passes under the beam. */
export const gateHeight = (lot: boolean): number => (lot ? 7 : 7.5)

/**
 * A gate's two posts, solid (verify-builds2-w3e-r2: Flip Lot's chase camera sat behind a post, which filled the middle
 * of the picture, because the camera did not know the posts were there).
 */
export function gatePosts(g: Gate, height: number, col: Vec3, emit: Emit): void {
  const q = qYaw(g.yaw)
  for (const side of [-1, 1]) part(emit, [g.x, g.y, g.z], q, [side * (g.width / 2), height / 2, 0], [0.3, height / 2, 0.3], col, 0, undefined, true)
}

export function rampShapes(r: Ramp, look: Look, emit: Emit): void {
  const th = Math.atan2(r.height, r.length)
  const slope = Math.hypot(r.length, r.height)
  const q = qMul(qYaw(r.yaw), qAxisAngle([1, 0, 0], -th))
  const n = rotate(q, [0, 1, 0])
  const top: Vec3 = [r.x, r.y + r.height / 2, r.z]
  const thick = 0.35
  const qy = qYaw(r.yaw)
  if (look.biome === 'ash') {
    // A slab of road that broke and tilted up.
    emit(add(top, scale(n, -thick / 2)), [r.width / 2, thick / 2, slope / 2], q, [0.24, 0.24, 0.26], 0, true)
    emit(add(top, rotate(q, [0, 0.01, 0])), [0.12, 0.02, slope / 2 - 0.5], q, [0.9, 0.75, 0.25], 0.15, false)
    emit(add([r.x, r.y + r.height / 2, r.z], rotate(qy, [0, 0, r.length / 2 - 0.4])), [r.width / 2, r.height / 2, 0.4], qy, [0.45, 0.42, 0.4], 0, true)
    return
  }
  if (look.biome === 'prairie') {
    // Planks laid over a log pile.
    for (let i = -3; i <= 3; i++) {
      const at = add(top, add(scale(n, -thick / 2), rotate(q, [i * (r.width / 7), 0, 0])))
      emit(at, [r.width / 14 - 0.05, thick / 2, slope / 2], q, [0.62 - (i & 1) * 0.06, 0.44, 0.26], 0, true)
    }
    emit(add([r.x, r.y + r.height / 2, r.z], rotate(qy, [0, 0, r.length / 2 - 0.5])), [r.width / 2, r.height / 2, 0.5], qy, [0.42, 0.28, 0.16], 0, true)
    return
  }
  emit(add(top, scale(n, -thick / 2)), [r.width / 2, thick / 2, slope / 2], q, [0.95, 0.58, 0.18], 0, true)
  for (const side of [-1, 1]) {
    emit(add(top, rotate(q, [side * (r.width / 2 - 0.4), 0.02, 0])), [0.18, 0.02, slope / 2], q, [0.15, 0.15, 0.15], 0, false)
  }
  emit(add([r.x, r.height / 2, r.z], rotate(qy, [0, 0, r.length / 2 - 0.4])), [r.width / 2, r.height / 2, 0.4], qy, [0.55, 0.35, 0.15], 0, true)
}

/** A prop's boxes. `t` (seconds) only moves its decoration, a wreck's flames. */
export function propShapes(p: Prop, look: Look, t: number, emit: Emit): void {
  const [x, y, z] = p.pos
  const q = qYaw(p.yaw)
  const ash = look.biome === 'ash'
  switch (p.kind) {
    case 'cone':
      emit([x, y + 0.05, z], [0.4, 0.05, 0.4], q, [0.15, 0.15, 0.15], 0, false)
      emit([x, y + 0.45, z], [0.22, 0.4, 0.22], q, [1, 0.45, 0.1], 0, false)
      emit([x, y + 0.55, z], [0.23, 0.07, 0.23], q, WHITE, 0, false)
      break
    case 'flag':
      emit([x, y + 2, z], [0.08, 2, 0.08], q, [0.9, 0.9, 0.9], 0, false)
      emit([x, y + 3.4, z + 0.8], [0.04, 0.5, 0.8], q, [0.2, 0.85, 0.3], 0.4, false)
      emit([x, y + 0.03, z], [3, 0.03, 3], q, [0.2, 0.85, 0.3], 0.3, false)
      break
    case 'tree':
      if (ash) {
        emit([x, y + 2, z], [0.22, 2, 0.22], q, [0.22, 0.2, 0.19], 0, false)
        part(emit, [x, y + 3, z], q, [0.6, 0, 0], [0.6, 0.08, 0.08], [0.22, 0.2, 0.19], 0, qAxisAngle([0, 0, 1], 0.6))
        part(emit, [x, y + 2.4, z], q, [-0.5, 0, 0], [0.5, 0.07, 0.07], [0.22, 0.2, 0.19], 0, qAxisAngle([0, 0, 1], -0.5))
      } else {
        const j = hash2(Math.round(x), Math.round(z), 4) * 0.08
        emit([x, y + 1.2, z], [0.28, 1.2, 0.28], q, [0.45, 0.3, 0.18], 0, false)
        emit([x, y + 3, z], [1.4, 1.1, 1.4], q, [0.2 + j, 0.55 + j, 0.22], 0, true)
        emit([x, y + 4.3, z], [0.9, 0.6, 0.9], q, [0.25 + j, 0.62 + j, 0.25], 0, true)
      }
      break
    case 'rock':
      emit([x, y + 0.5, z], [1.3, 0.9, 1.1], qMul(q, qAxisAngle([1, 0, 0], 0.2)), ash ? [0.4, 0.38, 0.36] : [0.62, 0.52, 0.42], 0, true)
      break
    case 'pole':
      emit([x, y + 4, z], [0.14, 4, 0.14], q, [0.3, 0.24, 0.18], 0, false)
      emit([x, y + 7.4, z], [1.3, 0.08, 0.1], q, [0.3, 0.24, 0.18], 0, false)
      break
    case 'post':
      emit([x, y + 0.6, z], [0.09, 0.6, 0.09], q, [0.45, 0.32, 0.2], 0, false)
      emit([x, y + 0.9, z - 6], [0.05, 0.05, 6], qYaw(roadYaw(z - 6)), [0.5, 0.36, 0.22], 0, false)
      break
    case 'mesa': {
      // Layered red rock, wider at the base.
      const h = 14 + hash2(Math.round(x), Math.round(z), 8) * 14
      emit([x, y + h * 0.3, z], [9, h * 0.3, 8], q, [0.72, 0.36, 0.22], 0, true)
      emit([x, y + h * 0.72, z], [7.2, h * 0.14, 6.5], q, [0.8, 0.45, 0.28], 0, true)
      emit([x, y + h * 0.93, z], [6, h * 0.07, 5.4], q, [0.76, 0.4, 0.25], 0, false)
      break
    }
    case 'wreck': {
      const onSide = hash2(Math.round(z), 1) > 0.7
      const wq = onSide ? qMul(q, qAxisAngle([0, 0, 1], Math.PI / 2)) : q
      const lift = onSide ? 1 : 0.75
      const rust: Vec3 = hash2(Math.round(z), 4) > 0.5 ? [0.45, 0.22, 0.12] : [0.3, 0.32, 0.35]
      part(emit, [x, y + lift, z], wq, [0, 0, 0], [1, 0.42, 2.1], rust, 0, undefined, true)
      part(emit, [x, y + lift, z], wq, [0, 0.6, -0.3], [0.85, 0.3, 1], [0.12, 0.12, 0.13])
      if (hash2(Math.round(z), 6) > 0.6) {
        for (let f = 0; f < 3; f++) {
          const fl = 0.4 + 0.3 * Math.sin(t * 9 + f * 2 + z)
          part(emit, [x, y + lift, z], wq, [0.3 * (f - 1), 1 + fl * 0.6, 0.2], [0.18, fl, 0.18], [1, 0.45, 0.1], 1.2)
        }
      }
      break
    }
    case 'bus':
      emit([x, y + 1.7, z], [1.3, 1.5, 5.5], q, [0.98, 0.75, 0.12], 0, true)
      part(emit, [x, y + 2.2, z], q, [0, 0, 0], [1.32, 0.35, 5], [0.15, 0.2, 0.28])
      part(emit, [x, y + 0.2, z], q, [0, 0, 0], [1.33, 0.12, 5.52], DARK)
      break
    case 'sign':
    case 'cloud':
      emit([x, y + 1.5, z], [0.06, 1.5, 0.06], q, [0.6, 0.6, 0.6], 0, false)
      break
  }
}

/** A blocky cloud: a slab with puffs on top. One that falls glows, so on the road it still reads as a cloud. */
export function cloudShapes(c: Cloud, emit: Emit): void {
  const { pos: at, size } = c
  const glow = c.state === 'sky' ? 0.25 : 0.75
  emit(at, size, ID, [0.97, 0.97, 0.99], glow, c.state === 'down')
  emit(add(at, [size[0] * 0.3, size[1] * 0.8, 0]), [size[0] * 0.55, size[1] * 0.6, size[2] * 0.7], ID, [1, 1, 1], glow + 0.05, false)
  emit(add(at, [-size[0] * 0.45, size[1] * 0.55, size[2] * 0.1]), [size[0] * 0.4, size[1] * 0.5, size[2] * 0.6], ID, [1, 1, 1], glow + 0.05, false)
}

/** A person standing, facing `q`, waving one arm (`t` in seconds moves it). Grandma's hair is grey. */
export function personShapes(at: Vec3, q: Quat, color: Vec3, grey: boolean, t: number, emit: Emit): void {
  part(emit, at, q, [0.1, 0.3, 0], [0.08, 0.3, 0.08], [0.2, 0.2, 0.3])
  part(emit, at, q, [-0.1, 0.3, 0], [0.08, 0.3, 0.08], [0.2, 0.2, 0.3])
  part(emit, at, q, [0, 0.85, 0], [0.22, 0.25, 0.13], color)
  part(emit, at, q, [0, 1.25, 0], [0.15, 0.15, 0.15], SKIN)
  part(emit, at, q, [0, 1.41, 0], [0.16, 0.04, 0.16], grey ? [0.85, 0.85, 0.85] : [0.2, 0.13, 0.08])
  const wave = Math.sin(t * 8) * 0.5
  part(emit, at, q, [0.3, 1.1, 0], [0.06, 0.25, 0.06], color, 0, qAxisAngle([0, 0, 1], 2.4 + wave))
}

// ---------------------------------------------------------------------------------------------------------------
// The car, its family and its cargo

/** Paints car parts in the car's frame, scaled (hugeCar) and blown apart (landingExplodes) as the bugs say. */
interface Painter {
  (local: Vec3, h: Vec3, col: Vec3, glow?: number, localRot?: Quat): void
  /** The parts `draw` paints show `tag`. */
  as(tag: MarkTag, draw: () => void): void
}

function carPainter(s: DriveState, emit: Emit): Painter {
  const c = s.car
  const k = on(s, 'hugeCar') ? 8 : 1
  const burst = c.burst
  // Out and back: the parts fly apart for half the burst and come back together for the other half. They tumble a
  // little, not a lot: a body panel spun end on fills the chase camera's picture and reads as nothing.
  const spread = burst > 0 ? Math.sin(Math.PI * burst) * 2.6 : 0
  let n = 0
  let tag: MarkTag | null = null
  const paint = (local: Vec3, h: Vec3, col: Vec3, glow = 0, localRot?: Quat): void => {
    n++
    let l = scale(local, k)
    let r = localRot
    if (spread > 0) {
      const j = hash2(n, 3, 17)
      l = add(scale(l, 1 + spread), [0, spread * (0.6 + j), 0])
      r = qMul(localRot ?? ID, qAxisAngle([j, 1 - j, 0.5], spread * 0.9 * (j - 0.5)))
    }
    part(emit, c.pos, c.rot, l, scale(h, k), col, glow, r, false, tag)
  }
  return Object.assign(paint, {
    as(t: MarkTag, draw: () => void): void {
      const was = tag
      tag = t
      draw()
      tag = was
    },
  })
}

/**
 * The car, its family and its cargo, as boxes. Each part that gives a bug away carries its tag (familyCubes, tapeBall,
 * ...), so the scene marks it and the engine counts it from the same box. `t` (seconds) only moves decoration: the dog's
 * ears, the passengers' bob, the horn's lamp.
 */
export function carShapes(s: DriveState, look: Look, t: number, emit: Emit): void {
  const c = s.car
  const body = look.carColor
  const p = carPainter(s, emit)
  const wheel = (x: number, z: number): void => {
    if (!c.wheelsOn) return
    p([x, -0.5, z], [0.22, 0.42, 0.42], DARK)
    if (look.detail >= 1) p([x * 1.02, -0.5, z], [0.23, 0.18, 0.18], [0.6, 0.6, 0.62])
  }
  const tail = (x: number, z: number, glow: number) => p([x, 0.05, z], [0.2, 0.07, 0.03], [1, 0.1, 0.1], glow)
  const head = (x: number, z: number) => p([x, 0.05, z], [0.22, 0.08, 0.03], [1, 0.95, 0.7], 1)
  switch (look.car) {
    case 'none':
      return
    case 'box':
      p([0, 0, 0], [1, 0.45, 2], body)
      for (const [x, z] of [[1.05, 1.35], [-1.05, 1.35], [1.05, -1.35], [-1.05, -1.35]] as const) wheel(x, z)
      break
    case 'covered': {
      // A plank bed, a white cover on its hoops, and two oxen in front.
      p([0, 0, -0.3], [0.95, 0.35, 1.7], body)
      p([0, 0.95, -0.3], [0.92, 0.65, 1.75], WHITE)
      p([0, 1.68, -0.3], [0.62, 0.14, 1.75], WHITE)
      for (const z of [1.46, -2.06]) p([0, 0.9, z], [0.6, 0.5, 0.02], DARK)
      p([0, -0.1, 2.4], [0.06, 0.06, 1.2], body)
      for (const x of [1.15, -1.15]) {
        const step = Math.sin(s.stats.distance * 1.6 + x) * 0.12
        p([x, 0.12, 2.9], [0.36, 0.42, 0.85], [0.55, 0.3, 0.12])
        p([x, 0.42, 3.85], [0.24, 0.26, 0.28], [0.55, 0.3, 0.12])
        p([x, 0.68, 3.85], [0.46, 0.05, 0.05], WHITE)
        for (const z of [2.3, 3.5]) p([x, -0.6, z + step * (z > 3 ? 1 : -1)], [0.26, 0.34, 0.1], DARK)
      }
      if (c.wheelsOn) for (const [x, z] of [[1.05, 0.85], [-1.05, 0.85], [1.05, -1.5], [-1.05, -1.5]] as const) {
        p([x, -0.3, z], [0.14, 0.62, 0.62], [0.75, 0.1, 0.05])
        p([x * 1.03, -0.3, z], [0.1, 0.18, 0.18], DARK)
      }
      break
    }
    case 'coupe':
    case 'stunt': {
      p([0, -0.05, 0], [1, 0.33, 2.15], body)
      p([0, 0.5, -0.25], [0.82, 0.25, 1], [0.12, 0.18, 0.3])
      p([0, 0.72, -0.25], [0.84, 0.04, 0.95], body)
      head(0.62, 2.14)
      head(-0.62, 2.14)
      tail(0.65, -2.15, 0.8)
      tail(-0.65, -2.15, 0.8)
      if (look.car === 'coupe') {
        // A racing number on the doors.
        for (const side of [-1, 1]) p([side * 1.01, 0.02, 0.2], [0.01, 0.22, 0.32], WHITE)
        p([0, 0.29, 1.4], [0.5, 0.04, 0.7], [0.95, 0.95, 0.95])
      } else {
        // The stunt car: twin stripes, a wing and a roll bar.
        for (const side of [-1, 1]) p([side * 0.28, 0.29, 0.2], [0.14, 0.04, 2.1], WHITE)
        p([0, 0.62, -2.05], [0.95, 0.05, 0.25], DARK)
        p([0.6, 0.45, -2], [0.05, 0.15, 0.05], DARK)
        p([-0.6, 0.45, -2], [0.05, 0.15, 0.05], DARK)
        p([0, 0.83, -0.55], [0.86, 0.05, 0.05], [0.85, 0.85, 0.88])
      }
      for (const [x, z] of [[1.05, 1.4], [-1.05, 1.4], [1.05, -1.35], [-1.05, -1.35]] as const) wheel(x, z)
      break
    }
    case 'wagon': {
      p([0, -0.05, 0], [1.05, 0.38, 2.45], body)
      // The doors, which a crash knocks off.
      const panel: Vec3 = [body[0] * 0.85, body[1] * 0.85, body[2] * 0.85]
      const doors: Vec3[] = [[1.08, 0.05, 0.55], [-1.08, 0.05, 0.55], [1.08, 0.05, -0.75], [-1.08, 0.05, -0.75]]
      doors.forEach((d, i) => {
        if (i >= c.partsLost) p(d, [0.04, 0.3, 0.62], panel)
      })
      p([0, 1.02, -0.4], [0.98, 0.05, 1.55], body)
      for (const [x, z] of [[0.92, 1.05], [-0.92, 1.05], [0.92, -1.9], [-0.92, -1.9], [0.92, -0.4], [-0.92, -0.4]] as const) {
        p([x, 0.66, z], [0.06, 0.34, 0.06], body)
      }
      p([0, 0.62, 1.12], [0.9, 0.3, 0.03], [0.4, 0.55, 0.6], 0.1)
      p([0.85, 1.12, -0.4], [0.04, 0.05, 1.5], DARK)
      p([-0.85, 1.12, -0.4], [0.04, 0.05, 1.5], DARK)
      head(0.65, 2.44)
      head(-0.65, 2.44)
      tail(0.7, -2.46, 1)
      tail(-0.7, -2.46, 1)
      for (const [x, z] of [[1.07, 1.55], [-1.07, 1.55], [1.07, -1.55], [-1.07, -1.55]] as const) wheel(x, z)
      family(s, p, t)
      roofCargo(s, p)
      if (s.phase === 'pack') p([0, 1.1, -2.7], [0.95, 0.6, 0.04], body)
      break
    }
  }
  if (c.tape > 0) p.as('tapeBall', () => tapeBall(s, p))
  if (c.burst > 0) fireball(s, emit)
  if (s.hornOn && look.detail >= 1 && Math.floor(t * 6) % 2 === 0) p([0, 1.6, 2.2], [0.18, 0.18, 0.18], [1, 0.95, 0.3], 1.4)
}

/** landingExplodes: a ball of fire where the car was, while its parts are apart. */
function fireball(s: DriveState, emit: Emit): void {
  const c = s.car
  const k = Math.sin(Math.PI * c.burst)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    const r = (0.6 + hash2(i, 5) * 1.8) * k
    const at = add(c.pos, [Math.cos(a) * r, 0.4 + hash2(i, 6) * 1.6 * k, Math.sin(a) * r])
    const size = (0.35 + hash2(i, 7) * 0.5) * k
    emit(at, [size, size, size], qYaw(a), i % 3 === 0 ? [1, 0.85, 0.3] : [1, 0.42, 0.1], 1.6, false, null)
  }
}

/** tapeBall: each repair wraps one more band of grey tape round the car; past five it is a ball. */
function tapeBall(s: DriveState, p: Painter): void {
  const tape = s.car.tape
  const grey: Vec3 = [0.66, 0.67, 0.7]
  for (let i = 0; i < Math.min(tape, 12); i++) {
    const grow = 1 + i * 0.07
    p([0, 0.1, -1.6 + (i % 5) * 0.8], [1.12 * grow, 0.55 * grow, 0.16], grey, 0, qAxisAngle([0, 0, 1], i * 0.45))
    p([0, 0.1, 0], [0.16, 0.6 * grow, 2.5 * grow], grey, 0, qAxisAngle([0, 0, 1], 0.3 + i * 0.6))
  }
  if (tape > 5) {
    const r = 1.2 + (tape - 5) * 0.15
    p([0, 0.3, 0], [r * 1.1, r, r * 1.6], [0.62, 0.63, 0.66], 0, qAxisAngle([0, 1, 0], tape * 0.3))
  }
}

const SEATS: Vec3[] = [
  [0.45, 0.4, 0.35],
  [-0.45, 0.4, 0.35],
  [0.45, 0.4, -0.95],
  [-0.45, 0.4, -0.95],
  [0, 0.3, -1.9],
]

function family(s: DriveState, p: Painter, t: number): void {
  const cubes = on(s, 'familyCubes')
  for (const m of s.family) {
    if (m.out || m.inTrunk) continue
    const seat = SEATS[m.seat]!
    if (m.name === 'Grandma' && on(s, 'grandmaRoof')) {
      p.as('grandmaRoof', () => tpose(p))
      continue
    }
    if (cubes) {
      // Placeholder cubes, big enough to stick out through the roof.
      p.as('familyCubes', () => p(add(seat, [0, 0.72, 0]), [0.6, 0.6, 0.6], [0.78, 0.78, 0.8]))
      continue
    }
    if (m.name === 'Dog' && m.seat === 0) {
      p.as('dogDriving', () => dogAtTheWheel(p, m.color, t))
      continue
    }
    if (m.name === 'Dog') {
      p(seat, [0.16, 0.16, 0.28], m.color)
      p(add(seat, [0, 0.26, 0.3]), [0.13, 0.13, 0.14], m.color)
      p(add(seat, [0.1, 0.42, 0.28]), [0.04, 0.08, 0.04], [0.35, 0.24, 0.12])
      p(add(seat, [-0.1, 0.42, 0.28]), [0.04, 0.08, 0.04], [0.35, 0.24, 0.12])
      continue
    }
    passengerBox(p, m, seat, t)
  }
}

/**
 * dogDriving, drawn so the chase camera can read it from behind: paws on the wheel, and the head out of the driver's
 * window with its ears and tongue flapping in the wind.
 */
function dogAtTheWheel(p: Painter, color: Vec3, t: number): void {
  const seat = SEATS[0]!
  const ear: Vec3 = [0.35, 0.24, 0.12]
  const flap = Math.sin(t * 14) * 0.35
  p(add(seat, [0, 0.25, 0]), [0.2, 0.22, 0.3], color)
  p([0.45, 0.62, 0.85], [0.2, 0.2, 0.03], DARK, 0, qAxisAngle([1, 0, 0], -0.5))
  for (const dx of [-0.1, 0.1]) p([0.45 + dx, 0.66, 0.72], [0.05, 0.05, 0.14], color)
  const head: Vec3 = [1.4, 1.02, 0.5]
  p(head, [0.32, 0.29, 0.34], color)
  p(add(head, [0.02, -0.08, 0.4]), [0.19, 0.15, 0.16], color)
  p(add(head, [0.02, 0.0, 0.57]), [0.08, 0.07, 0.03], DARK)
  for (const dz of [-0.1, 0.1]) p(add(head, [0.33, 0.1, dz + 0.15]), [0.02, 0.05, 0.05], DARK)
  p(add(head, [0.08, -0.27, 0.36]), [0.08, 0.16, 0.04], [0.95, 0.45, 0.55], 0, qAxisAngle([1, 0, 0], flap))
  for (const dz of [-0.16, 0.16]) p(add(head, [0.14, 0.32, dz - 0.12]), [0.07, 0.22, 0.13], ear, 0, qAxisAngle([0, 0, 1], -0.9 + flap))
}

function passengerBox(p: Painter, m: Passenger, seat: Vec3, t: number): void {
  const bob = Math.sin(t * 6 + m.seat) * 0.02
  const small = m.name === 'Kid' ? 0.8 : 1
  p(add(seat, [0, bob, 0]), [0.22 * small, 0.22 * small, 0.14], m.color)
  p(add(seat, [0, 0.36 * small + bob, 0.02]), [0.15 * small, 0.15 * small, 0.15 * small], SKIN)
  p(add(seat, [0, 0.5 * small + bob, 0]), [0.16 * small, 0.05, 0.16 * small], m.name === 'Grandma' ? [0.85, 0.85, 0.85] : [0.2, 0.13, 0.08])
}

function tpose(p: Painter): void {
  const purple: Vec3 = [0.6, 0.45, 0.75]
  const at: Vec3 = [0, 1.07, -0.6]
  p(add(at, [0.1, 0.3, 0]), [0.08, 0.3, 0.08], [0.3, 0.3, 0.4])
  p(add(at, [-0.1, 0.3, 0]), [0.08, 0.3, 0.08], [0.3, 0.3, 0.4])
  p(add(at, [0, 0.85, 0]), [0.22, 0.25, 0.13], purple)
  p(add(at, [0, 1.02, 0]), [0.8, 0.06, 0.06], purple)
  p(add(at, [0, 1.25, 0]), [0.15, 0.15, 0.15], SKIN)
  p(add(at, [0, 1.41, 0]), [0.16, 0.05, 0.16], [0.88, 0.88, 0.88])
}

function roofCargo(s: DriveState, p: Painter): void {
  if (!s.packing) return
  // The trunk grid, shown on the roof rack so packing pays off on screen: one cell is 0.3 m.
  const cell = 0.3
  const pk = s.packing
  for (const it of pk.placed) {
    const def = cargoDef(it.id)
    if (!def) continue
    // familyInTrunk packs people too; they ride up there with the tent.
    if (s.glitch.cargoGone && def.gives !== 'person') continue
    const x = (it.x + it.w / 2 - pk.cols / 2) * cell
    const z = -0.4 + (it.y + it.h / 2 - pk.rows / 2) * cell * 1.6
    const tall = def.gives === 'person' ? 0.3 : def.gives === 'junk' ? 0.22 : 0.16
    const box = () => p([x, 1.07 + tall, z], [(it.w * cell) / 2 - 0.02, tall, (it.h * cell * 1.6) / 2 - 0.02], def.color)
    if (def.gives !== 'person') box()
    else
      p.as('familyInTrunk', () => {
        box()
        p([x, 1.07 + tall * 2 + 0.1, z + 0.12], [0.12, 0.12, 0.12], SKIN)
      })
  }
}
