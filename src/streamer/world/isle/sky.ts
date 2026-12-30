import { add, hex, turned, type Sink } from '../../deadwatch/ending/mesh'
import { LATER } from '../ride/fall'
import { say } from '../ride/moments'
import { newWheel } from '../ride/state'
import { leaning, spun, toQuat } from '../ride/turns'
import { waterAt } from '../ride/water'
import type { Actor, Eye, RGB, Spot, State, V3, World } from '../types'
import { STUFF } from '../types'

// Whoever falls out of the world falls into it again, from above: out of `under`, over the edge of the sea, off the moon, and
// whoever clicks a folder in the pause. Six seconds, the island grows under him, the keys carry him up to 90 m to any side, but
// never over the edge again. He lands flat, and leaves a hole in his own shape.
//
//   fallIn(s, x, z)            call it, and he is 180 m over that point
//   fallIn(s, x, z, 90, 3)     from 90 m, in three seconds
//   fallOnto(s, spot, 20)      the same, he looks as the spot does, and the keys carry him 20 m from it at most

export const SKY = 'sky'
const T = { high: 180, falls: 6, carry: 16, turn: 2.4, stays: 50 }

/** `down`: the tick at which he hit the ground or the sea. */
interface SkyMe { since: number; /** Seconds it takes, if not six. */ falls?: number; down: number; carry: [number, number]; from: V3; most?: number; holes: { at: V3; yaw: number; tick: number }[] }

export function fallIn(s: State, x: number, z: number, high = T.high, falls?: number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const yaw = r.yaw
  const at: V3 = [x, high, z]
  s.rail = null
  s.held = SKY
  s.place = null
  s.ride = { ...newWheel({ at, yaw }), radius: r.radius }
  s.fall = {
    kind: 'drop', tick: s.tick, him: { at, q: toQuat(leaning(yaw, 0)), v: [0, -20, 0], w: [0.4, 0.2, -0.8] },
    thing: { at: add(at, [Math.cos(yaw) * 3, -6, -Math.sin(yaw) * 3]), q: toQuat(leaning(yaw, 0)), v: [0, -20, 0], w: [1.2, 0.5, 2.6] },
    still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw, lean: 1.2, turn: 0, v: 0, coin: LATER }, from: { at, yaw }, wet: false,
  }
  const me = (s.cast[SKY] ??= blank()) as SkyMe
  me.since = s.tick
  me.carry = [0, 0]
  me.from = at
  delete me.most
  if (falls) me.falls = falls
  else delete me.falls
  say(s, 'sky', 4, at)
}
export function fallOnto(s: State, { at, yaw }: Spot, most: number): void {
  s.ride.yaw = yaw
  fallIn(s, at[0], at[2])
  ;(s.cast[SKY] as SkyMe).most = most
}
const blank = (): SkyMe => ({ since: 0, down: -1e6, carry: [0, 0], from: [0, 0, 0], holes: [] })

/** One for each map that he can fall out of. */
export const sky: Actor<SkyMe> = {
  id: SKY, at: [0, 0, 0], wakes: 1e5, seen: 1e5,
  begin: blank,
  step(me, s, w) {
    me.holes = me.holes.filter((h) => s.tick - h.tick < 60 * 90)
    const f = s.fall
    if (s.held !== SKY || !f) return
    const t = (s.tick - me.since) / 60
    const { drive, lean } = s.input
    const yaw = f.from.yaw
    // Where the keys carry him, as he looks from behind himself.
    const want: [number, number] = [Math.cos(yaw) * drive + Math.sin(yaw) * lean, -Math.sin(yaw) * drive + Math.cos(yaw) * lean]
    me.carry = [me.carry[0] + (want[0] * T.carry - me.carry[0]) * 0.05, me.carry[1] + (want[1] * T.carry - me.carry[1]) * 0.05]
    const fast = (me.from[1] - 6) / (me.falls ?? T.falls)
    const v: V3 = [me.carry[0], -Math.min(fast * 1.08, 8 + t * 60), me.carry[1]]
    // The keys never carry him past the end of the sea again.
    const [rim, to] = [w.map.half - 24, add(f.him.at, v, 1 / 60)]
    const off = Math.hypot(to[0] - me.from[0], to[2] - me.from[2])
    const near = me.most && off > me.most ? me.most / off : 1
    const within = (i: 0 | 2): number => Math.max(-rim, Math.min(rim, me.from[i] + (to[i] - me.from[i]) * near))
    const at: V3 = [within(0), to[1], within(2)]
    // On his stomach, arms wide, and he tips the way he is carried.
    const flat = leaning(yaw, 0)
    const [nose, side] = [-1.25 - 0.3 * drive + 0.08 * Math.sin(t * 5), 0.5 * lean + 0.12 * Math.sin(t * 3.1)]
    const q = toQuat(tip(flat, nose, side))
    const spin = spun(f.thing.q, f.thing.w, 1 / 60)
    const below = 5.5 + Math.sin(t * 1.7) * 1.2
    const thing = add(at, [Math.cos(yaw) * 3.4 + Math.sin(yaw) * 1.6, -below, -Math.sin(yaw) * 3.4 + Math.cos(yaw) * 1.6])
    s.fall = { ...f, tick: s.tick - 30, him: { at, q, v, w: [0, 0, 0] }, thing: { ...f.thing, at: thing, q: spin, v } }
    s.ride.at = [at[0], at[1] - 0.6, at[2]]
    const y = groundUnder(w, at)
    if (at[1] > y + 0.7) return
    // Down. The ground has a hole in his shape, and the rest is a fall like any other.
    s.held = null
    me.down = s.tick
    s.safe = { at: [at[0], y, at[2]], yaw }
    const wet = (waterAt(w, at[0], at[2]) ?? -1e9) >= y
    say(s, wet ? 'splash' : 'land', 5, [at[0], y, at[2]], 1, 'him')
    // Into the sea he falls as he always does.
    if (wet) {
      s.fall = { ...s.fall, tick: s.tick, him: { at: [at[0], y + 0.6, at[2]], q, v: [0, -9, 0], w: [0, 0, 0] },
        thing: { at: [thing[0], y + 5, thing[2]], q: spin, v: [0, -14, 0], w: [0, 0, 0] }, alone: { yaw, lean: 0.9, turn: 0, v: 0.5, coin: LATER } }
      return
    }
    me.holes.push({ at: [at[0], y, at[2]], yaw, tick: s.tick })
    s.fall = { ...s.fall, kind: 'squash', tick: s.tick, him: { at: [at[0], y + 0.6, at[2]], q, v: [0, 0, 0], w: [0, 0, 0] }, still: s.tick, up: s.tick + 62,
      thing: { at: [thing[0], y + 9, thing[2]], q: spin, v: [0, -14, 0], w: [0, 0, 0] }, alone: { yaw, lean: 0.9, turn: 0, v: 0.5, coin: LATER } }
  },
  draw(me, sink, s) {
    for (const h of me.holes) hole(sink, h.at, h.yaw, Math.min(1, (s.tick - h.tick) / 8))
  },
}

const groundUnder = (w: World, p: V3): number => {
  const y = w.solid.under(p[0], p[1] + 1, p[2])?.y ?? -1e9
  return Math.max(y, waterAt(w, p[0], p[2]) ?? -1e9)
}
function tip(f: { x: V3; y: V3; z: V3 }, nose: number, side: number): { x: V3; y: V3; z: V3 } {
  const [c, s] = [Math.cos(nose), Math.sin(nose)]
  const x = mix(f.x, f.y, c, s)
  const y = mix(f.x, f.y, -s, c)
  const [d, e] = [Math.cos(side), Math.sin(side)]
  return { x, y: mix(y, f.z, d, e), z: mix(y, f.z, -e, d) }
}
const mix = (a: V3, b: V3, u: number, v: number): V3 => [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v]

const dark: RGB = hex(0x2a1c33), rim: RGB = hex(0x8f6a4a)
/** Arms wide, legs apart, two round ears and a tail. */
function hole(s: Sink, o: V3, yaw: number, k: number): void {
  const f = turned([o[0], o[1] + 0.05, o[2]], yaw)
  const spot = (x: number, z: number, a: number, b: number, way: number, c: RGB, up: number): void => {
    const n = 16
    const [cw, sw] = [Math.cos(way), Math.sin(way)]
    const p = (i: number): V3 => {
      const [u, v] = [Math.cos((i / n) * 6.2832) * a, Math.sin((i / n) * 6.2832) * b]
      return add(add(add(f.o, f.x, (x + u * cw - v * sw) * k), f.z, (z + u * sw + v * cw) * k), [0, 1, 0], up)
    }
    const mid = add(add(add(f.o, f.x, x * k), f.z, z * k), [0, 1, 0], up)
    s.room(n * 3)
    for (let i = 0; i < n; i++) for (const q of [mid, p(i + 1), p(i)]) s.corner(q[0], q[1], q[2], 0, 1, 0, c, STUFF.flat)
  }
  for (const [c, g, up] of [[rim, 0.14, 0], [dark, 0, 0.03]] as const) {
    spot(-0.1, 0, 0.72 + g, 0.56 + g, 0, c, up)
    spot(0.78, 0, 0.62 + g, 0.66 + g, 0, c, up)
    for (const side of [-1, 1]) {
      spot(0.95, side * 0.66, 0.34 + g, 0.34 + g, 0, c, up)
      spot(0.2, side * 0.92, 0.6 + g, 0.17 + g, side * 1.25, c, up)
      spot(-0.85, side * 0.5, 0.5 + g, 0.19 + g, side * -0.45, c, up)
    }
    spot(-1.35, 0.1, 0.6 + g, 0.07 + g, 0.25, c, up)
  }
}

/** Above and behind him, the island under his stomach; near the ground it comes down beside him, and there it stays until he sits up. */
export function skyEye(w: World, s: State): Eye | null {
  const me = s.cast[SKY] as SkyMe | undefined
  if (!s.fall || !me || (s.held !== SKY && (s.held || s.tick - me.down > T.stays))) return null
  const { at } = s.fall.him
  const yaw = s.fall.from.yaw
  const far: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
  const right: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  const u = Math.max(0, Math.min(1, (at[1] - 14) / 60))
  const o = add(add(add(at, far, -6.5 - 1.5 * u), [0, 1, 0], 3.5 + 6 * u), right, 2.2)
  // Where the ground rises behind him it stays over it.
  const y = w.solid.under(o[0], o[1] + 3, o[2])?.y ?? -1e9
  return { at: [o[0], Math.max(o[1], y + 1.2), o[2]], aim: add(add(add(at, far, 2 + 3 * u), right, 2.4), [0, 1, 0], -0.5 - 3 * u), up: [0, 1, 0], wide: 0.95 }
}
