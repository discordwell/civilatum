// The camera: behind the wheel, a little above and a little to its outside, so that the cheese shows its side and the
// way ahead opens on the left. It swings slowly, and never against the way you steer.
import { clamp, lerp, smooth } from '../deadwatch/ending/mesh'
import type { V3 } from '../deadwatch/ending/mesh'
import { cover } from './course'
import { START, onWay } from './way'
import { wrap } from './engine'
import { alongArcs } from './fall'
import { heapAt } from './heap'
import { TICK } from './tuning'
import type { RollState } from './types'

export interface Cam {
  yaw: number
  /** What it looks at, eased. */
  x: number
  y: number
  z: number
  back: number
  up: number
  eye: V3
  at: V3
  roll: number
  fov: number
  lift: number
  /** How far back it may go before it is in the Heap. */
  room: number
  shake: number
  sun: number
}

const VIEW = {
  back: 5.4,
  up: 2.15,
  /** Looks past the wheel by this much, and this much above its middle. */
  ahead: 2.2,
  above: 0.55,
  /** To the wheel's outside, in radians. */
  aside: 0.13,
  /** How much of the bend ahead it looks into. */
  bend: 0.45,
  swing: 2.1,
  most: 1.5,
  fov: 0.92,
}

/** How far round it goes there, in radians; the mouse turns to meet it. */
export const FLAG_TURN = 2.25

const wanted = (s: RollState): number => {
  // At the flag it goes round over the open side to the mouse's face, with the flag and the rest of the Heap behind it.
  if (s.mode === 'goal') return s.yaw - FLAG_TURN * smooth(((s.t - s.goalAt!) * TICK - 0.5) / 2.6)
  if (s.mode === 'fall') {
    if (s.fall!.kind === 'tip') return s.fall!.to.yaw - VIEW.aside
    // From the open side, to see the mouse land and the wheel come for it; and behind it again by the time it rolls.
    const u = ((s.t - s.fall!.t) * TICK) / (s.fall!.ticks * TICK)
    return s.fall!.to.yaw - 0.95 * smooth(u / 0.24) * smooth((1.02 - u) / 0.14)
  }
  const bend = wrap(onWay(s.s + 5).yaw - s.yaw)
  return s.yaw + (Math.abs(bend) < 1.2 ? bend * VIEW.bend : 0) - VIEW.aside
}

export function newCam(s: RollState): Cam {
  const yaw = wanted(s)
  return { yaw, x: s.x, y: s.y + 0.6, z: s.z, back: VIEW.back, up: VIEW.up, eye: [0, 0, 0], at: [0, 0, 0], roll: 0,
    fov: VIEW.fov, lift: 0, room: 9, shake: 0, sun: yaw }
}

export function follow(c: Cam, s: RollState, heart: V3, dt: number, aspect: number): void {
  const f = s.fall
  const ease = (a: number, b: number, k: number): number => a + (b - a) * (1 - Math.exp(-dt * k))
  const falling = s.mode === 'fall' && s.fall!.kind !== 'tip'
  // Round it goes, unless the player is steering the other way or rolling back.
  const off = wrap(wanted(s) - c.yaw)
  let swing = f ? clamp(off * 7, -6, 6) : clamp(off * VIEW.swing, -VIEW.most, VIEW.most)
  if (!falling && s.shift * off < 0 && Math.abs(off) < 0.7) swing *= 1 - 0.85 * Math.abs(s.shift)
  if (s.v < -0.3 && !falling) swing = 0
  c.yaw = wrap(c.yaw + swing * dt)

  // In a fall it knows where the mouse is going, and is there with it.
  const soon = falling ? alongArcs(f!.mouse, (s.t - f!.t) * TICK + 0.07) : null
  c.x = ease(c.x, soon?.x ?? heart[0], 16)
  c.z = ease(c.z, soon?.z ?? heart[2], 16)
  // It lets a jump go up before it follows, so that you see how high it is.
  c.y = ease(c.y, soon ? soon.y + 0.2 : heart[1], falling ? 12 : s.mode === 'air' ? 4 : 8)
  const far = falling ? lerp(3.1, 4.7, smooth(((s.t - f!.t) / f!.ticks - 0.5) / 0.2)) : 0
  c.back = ease(c.back, falling ? far : VIEW.back - 0.45 * s.crouch + 0.14 * Math.max(0, s.v - 3), falling ? 6 : 4)
  c.up = ease(c.up, falling ? 0.2 + far * 0.27 : VIEW.up, 3)
  const [fx, fz] = [Math.sin(c.yaw), -Math.cos(c.yaw)]
  // The first look: from low down, all of the Heap, up to the green thing.
  const open = 1 - smooth((s.best > 1 ? 1 : (s.s - START - 0.5) / 9))
  // Its eye stays out of the Heap: nearer if there is no room behind, and over what is under it.
  const up = c.up - 0.75 * open
  let room = 9
  let over = 0
  for (let q = 1.2; q < c.back + 0.8; q += 0.4) {
    // A deck over its head is not something to climb over.
    const deck = cover(c.x - fx * q, c.z - fz * q)
    const solid = Math.max(heapAt(c.x - fx * q, c.z - fz * q), deck < c.y + 0.8 ? deck : -Infinity)
    const need = ((solid + 0.45 - c.y) * c.back) / Math.min(q, c.back)
    if (need > 4.2) {
      room = Math.max(1.6, q - 0.8)
      break
    }
    over = Math.max(over, need - up)
  }
  c.room = ease(c.room, room, room < c.room ? 14 : 1.6)
  const back = Math.min(c.back, c.room)
  const ex = c.x - fx * back
  const ez = c.z - fz * back
  c.lift = ease(c.lift, over + (c.back - back) * 0.35, over > c.lift ? 6 : 2.5)
  for (const e of s.events) if (s.t - e.t < 1 && (e.kind === 'land' || e.kind === 'bump' ||
    e.kind === 'clank')) c.shake = Math.max(c.shake, e.k * 0.5)
  c.shake *= Math.exp(-dt * 9)
  const t = s.t * TICK
  c.eye = [ex, c.y + up + c.lift + Math.sin(t * 71) * c.shake * 0.12, ez]
  const ahead = falling ? 0 : VIEW.ahead
  c.at = [c.x + fx * ahead, c.y + (falling ? 0 : VIEW.above + 2 * open) + Math.sin(t * 83 + 1) * c.shake * 0.08, c.z +
    fz * ahead]
  c.roll = ease(c.roll, falling ? 0 : clamp(s.lean * 0.1, -0.05, 0.05), 4)
  // A tall narrow window sees as much to the sides as a wide one needs to.
  const wide = (VIEW.fov + 0.27 * open) * lerp(1.18, 1, clamp((aspect - 1.1) / 0.5))
  c.fov = ease(c.fov, wide + 0.02 * Math.max(0, s.v - 4.4), 3)
  c.sun = wrap(c.sun +
    wrap((s.mode === 'goal' ? c.yaw : onWay(s.s).yaw) - c.sun) * (1 - Math.exp(-dt * (s.mode === 'goal' ? 1.4 : 0.5))))
}

/** The sun keeps behind you on your right as you go round: the whole Heap is in daylight. */
export const sunOf = (c: Cam): V3 => {
  const a = c.sun + 2.45
  const h = 0.62
  return [Math.sin(a) * h, Math.sqrt(1 - h * h), -Math.cos(a) * h]
}
