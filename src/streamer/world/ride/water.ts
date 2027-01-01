import type { Input, State, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { groundAt, touching } from './ground'
import { say } from './moments'
import { goes } from './room'
import { sea } from './sea'
import { DT, G, SEA, WHEEL, clamp, wrap } from './tuning'

// The cheese swims: as deep as its middle, and as easily turned as a log. Whoever falls in gets a swimming ring, and with
// that he cannot fall; it flies off where one can stand again, and shoots him up where there is a cliff.

/** Where there is water at this point: its level, without its waves; or null. Rivers and ponds go before the sea, which ends with the map. `y`: how high whoever asks is, where a brook may run over him. */
export function waterAt(w: World, x: number, z: number, y = Infinity): number | null {
  for (const p of w.waters) {
    if (p.above !== undefined && y < p.above) continue
    if (p.box && (x < p.box[0] || z < p.box[1] || x > p.box[2] || z > p.box[3])) continue
    if (p.inside(x, z)) return p.at ? p.at(x, z) : p.y
  }
  return Math.max(Math.abs(x), Math.abs(z)) <= w.map.half ? w.map.sea : null
}

/** Whether whoever looks from here is under water: only with a goldfish bowl on top does the eye go down after him (isle/eyes.ts). It is asked of the eye that takes the picture, and never of the
 * one before: the light of the water had come one picture late (2026-12-31). */
export function drowned(w: World, s: State, at: V3): boolean {
  if (s.top?.id !== 'fish' || s.held === 'cursor') return false
  const him = s.fall?.him.at ?? s.ride.at
  return at[1] < (waterAt(w, him[0], him[2], him[1]) ?? -Infinity)
}

/** Over the edge of the world: the sea takes him along, and he comes clear of it. */
export function spilled(w: World, r: Wheel): [number, number] | null {
  const [x, , z] = r.at
  if (Math.max(Math.abs(x), Math.abs(z)) < w.map.half) return null
  return Math.abs(x) > Math.abs(z) ? [Math.sign(x) * SEA.spills, 0] : [0, Math.sign(z) * SEA.spills]
}

/** The current here, in metres a second. */
export function flowAt(w: World, x: number, z: number): readonly [number, number] {
  for (const p of w.waters) if (p.inside(x, z)) return p.flow?.(x, z) ?? [0, 0]
  return [0, 0]
}

/** Deeper than this and it swims. */
export const DRAFT_AT = SEA.draft

/** How high the sea stands over its level at this moment: its swell, and a wave that comes into a bay (Place.bay). The page of the mouse has a world without places (hero/demo.ts). */
const wavesAt = (w: World, s: State, x: number, z: number, deep: number): number =>
  sea(s.tick * DT, x, z, deep).y + (w.map.places?.find((p) => p.bay)?.bay?.lift(s, x, z) ?? 0)

const bedAt = (w: World, x: number, y: number, z: number): number => w.solid.under(x, y + 0.5, z)?.y ?? y - 20

/** The water one swims on at this moment, waves and all. */
export function skinAt(w: World, s: State, x: number, z: number): number | null {
  const y = waterAt(w, x, z)
  return y === null || y !== w.map.sea ? y : y + wavesAt(w, s, x, z, y - bedAt(w, x, y, z))
}

/**
 * How much air there is in the ring one sees round him, 0 to 1. On the alp there is none: nobody has toys of pink plastic up there, and its own page never had one. It still helps him, unseen, for else he would get up no steep bank:
 * but he lies in the water as deep as his cheese does, and paddles.
 */
export const ringSeen = (s: State, r: Wheel): number => (s.map === 'alp' ? 0 : r.ring ?? 0)
/** Lifts it as water does. True while it swims: it is off the ground. */
export function swim(w: World, s: State, r: Wheel, ground: number): boolean {
  const level = s.carry?.deep ? null : waterAt(w, r.at[0], r.at[2], r.at[1])
  if (level === null) {
    r.wet = Math.max(0, r.wet - 0.1)
    return !!(r.ring = undefined)
  }
  const bed = Math.max(ground, bedAt(w, r.at[0], level, r.at[2]))
  const y = level === w.map.sea ? level + wavesAt(w, s, r.at[0], r.at[2], level - bed) : level
  const draft = (s.carry?.swims ? SEA.duck : SEA.draft + (SEA.ring - SEA.draft) * ringSeen(s, r)) * r.radius
  const dry = r.wet < 0.25
  r.wet += (clamp((y - r.at[1]) / draft) - r.wet) * 0.2
  if (dry && r.wet >= 0.25 && Math.abs(r.v) > 1.2) say(s, 'splash', 1, r.at, clamp(Math.abs(r.v) / 9))
  if (r.wet < 0.01) r.wet = 0
  if (r.ring) {
    if (level - bed < SEA.off * r.radius) {
      r.ring = undefined
      say(s, 'ringOff', 2, r.at)
    } else if (r.ring < 1) r.ring = Math.min(1, r.ring + DT / SEA.blow)
  }
  if (y - draft <= ground || y - r.at[1] < draft * 0.5) return false
  r.vy += ((y - draft - r.at[1]) * 38 - r.vy * 6) * DT
  goes(w, r, [r.at[0], Math.max(ground, r.at[1] + r.vy * DT), r.at[2]])
  return true
}

/** What the water does to him as he swims: a current, the waves, and with his hands off the way to the nearest beach. */
export function drift(w: World, s: State, r: Wheel, key: Required<Input>): readonly [number, number] {
  let [x, z] = flowAt(w, r.at[0], r.at[2])
  const y = waterAt(w, r.at[0], r.at[2], r.at[1])
  if (y === w.map.sea && y !== null && !x && !z) {
    const { dx, dz } = sea(s.tick * DT, r.at[0], r.at[2], y - bedAt(w, r.at[0], y, r.at[2]))
    ;[x, z] = [-dx * 6, -dz * 6]
    if (!key.drive && !key.lean) {
      if (r.home === undefined || s.tick % 60 === 0) r.home = homeward(w, r.at, y)
      const home = r.home
      if (home) [x, z] = [x + home[0] * SEA.home, z + home[1] * SEA.home]
    } else if (key.drive > 0 && Math.abs(key.lean) < 0.1) {
      // Past land that is close by he does not paddle out to sea: his nose comes round to it, unless he turns his back on it.
      if (s.tick % 30 === 0) r.home = homeward(w, r.at, y, SEA.near)
      const off = r.home ? wrap(Math.atan2(-r.home[1], r.home[0]) - r.yaw) : 0
      if (Math.abs(off) < SEA.back && off * key.lean <= 0) r.yaw = wrap(r.yaw + clamp(off, -1, 1) * SEA.turns * DT)
    }
  }
  return [x, z]
}

/** The way to the nearest ground one can stand on: to the middle of it, if there is some to several sides. */
function homeward(w: World, at: V3, sea: number, most = 420): readonly [number, number] | null {
  for (let far = 6; far < most; far *= 1.35) {
    let [x, z, first]: [number, number, readonly [number, number] | null] = [0, 0, null]
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 2 * Math.PI
      const [c, n] = [Math.cos(a), Math.sin(a)]
      const y = w.solid.under(at[0] + c * far, sea + 1, at[2] + n * far)?.y
      if (y !== undefined && y > sea - 0.3) [x, z, first] = [x + c, z + n, first ?? [c, n]]
    }
    const l = Math.hypot(x, z)
    if (first) return l > 0.5 ? [x / l, z / l] : first
  }
  return null
}

/** Inland is where there is most room to stand, and not where he happens to look: along the shore he came down on the edge of it and slid back into the sea (a player, four times in seventy seconds, 2026-12-31).
 * `high`: how high the ground is, so many metres from him on such a way. */
function inland(high: (d: number, yaw: number) => number, yaw: number, sea: number): number {
  const room = (a: number): number => [5, 7, 9, 11, 14, 17, 20].filter((d) => { const y = high(d, a); return y > sea + 1.5 && y < sea + 14 && Math.abs(high(d + 1.5, a) - y) < 0.7 }).length
  let [best, most] = [yaw, room(yaw) + 1.5]
  for (let k = 1; k < 8; k++) for (const side of [1, -1]) {
    const a = yaw + side * k * 0.262, n = room(a) - k * 0.12
    if (n > most) [best, most] = [a, n]
  }
  return best
}

/** Over which height he has to go, how far, and how deep he falls behind it, so that he comes down where one can stand. */
function landsAt(high: (d: number) => number, top: number, sea: number, shore: boolean): { top: number; far: number; falls: number } {
  // A bank too steep to roll up belongs to it: half way up he would only slide back into the water.
  let far = 4.5
  for (let y = high(far + 1.5); far < 15 && y > top + 0.8; y = high(far + 1.5)) [top, far] = [y, far + 1.5]
  // And a ledge half way up is no place to stand: on to the first that is five metres deep.
  const deep = (d: number): boolean => { const all = [0, 1.6, 3.2, 4.8].map((more) => high(d + more)); return all[0]! > sea + 2.2 && Math.max(...all) - Math.min(...all) < 0.9 }
  if (shore && !deep(far)) for (let d = far + 1; d < 19; d++) if (deep(d)) {
    while (far < d + 1) top = Math.max(top, high(++far))
    break
  }
  // A wall of tyres near the edge of it, or a fence: over that too, if it is low and one can stand behind it. Beside the race track he had come down on the strip before it and tipped back.
  for (let d = far + 1; d < far + 13; d++) {
    const [foot, y, behind] = [high(d - 1), high(d), high(d + 3.5)]
    if (y > foot + 0.7 && y < foot + 3.4 && Math.abs(behind - foot) < 1.6 && Math.abs(high(d + 5.5) - behind) < 0.9) return { top: Math.max(top, y), far: d + 3, falls: Math.max(top, y) + SEA.over - behind }
  }
  return { top, far, falls: SEA.over }
}

/** At the foot of a cliff, or of a boat, the ring lets out its air downwards: up he goes, and inland. */
export function climbOut(w: World, s: State, r: Wheel, near: readonly Near[], key: Required<Input>, blocked: boolean): void {
  // Already dry he still pushes, on a bank he does not get up.
  if (r.wet < 0.05 && !(r.cliff?.over === null && blocked)) {
    // Whoever has got half a metre up it slides down again, and has not begun anew: so one could push for ten seconds and more.
    if (r.cliff && r.cliff.over === null && (r.cliff.dry = (r.cliff.dry ?? 0) + 1) > 80) r.cliff = undefined
    return
  }
  const c = (r.cliff ??= { pushed: 0, over: null })
  if (r.wet > 0.4) c.dry = 0
  c.pushed = blocked && key.drive > 0 ? c.pushed + DT : Math.max(0, c.pushed - DT * (key.drive > 0 ? 0.3 : 1))
  if (c.pushed < SEA.push) return
  // Half out of it already he needs no ring for that.
  if (!r.ring && r.wet > 0.7) {
    c.pushed = 0
    r.ring = 0.01
    say(s, 'ring', 3, r.at)
    return
  }
  let [x, z] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const on = (d: number): ReturnType<typeof groundAt> => groundAt(w, near, r.at[0] + x * d, r.at[1] + 60, r.at[2] + z * d)
  const high = (d: number): number => on(d)?.y ?? -Infinity
  let before = [1.2, 2, 3, 4.5].map(on)
  const tops = (): number => Math.max(...before.map((g) => g?.y ?? -Infinity))
  if (tops() < r.at[1] + WHEEL.climb) {
    // It is beside him and not before him: he turns to it.
    const [rubs] = touching(w, near, [r.at[0], r.at[1] + 1, r.at[2]], 1.1)
    const [nx, nz] = rubs?.wall?.n ?? [rubs?.n[0] ?? 0, rubs?.n[2] ?? 0]
    const l = Math.hypot(nx, nz)
    if (l > 0.3) {
      [x, z] = [-nx / l, -nz / l]
      before = [1.2, 2, 3, 4.5].map(on)
      r.yaw = Math.atan2(-z, x)
    }
  }
  let top = tops()
  if (top < r.at[1] + WHEEL.climb) return void (c.pushed = 0)
  // Somebody's boat: into the middle of it, and there he faces along it.
  const who = before.find((g) => g && g.y > r.at[1] + WHEEL.climb)?.who
  const way = who ? r.yaw : inland((d, yaw) => groundAt(w, near, r.at[0] + Math.cos(yaw) * d, r.at[1] + 60, r.at[2] - Math.sin(yaw) * d)?.y ?? -Infinity, r.yaw, r.at[1])
  if (way !== r.yaw) {
    r.yaw = way
    ;[x, z] = [Math.cos(way), -Math.sin(way)]
    before = [1.2, 2, 3, 4.5].map(on)
    top = Math.max(tops(), top)
  }
  // Seconds from where he goes inland, over the edge and down again.
  const flies = Math.sqrt((2 * (SEA.over - 0.3)) / G) + Math.sqrt((2 * SEA.over) / G)
  if (who && Math.max(who.body.half[0], who.body.half[2]) < SEA.deck) {
    const { f, half } = who.body
    const [lx, lz] = half[0] > half[2] ? [f.x[0], f.x[2]] : [f.z[0], f.z[2]]
    const way = lx * x + lz * z < 0 ? -1 : 1
    c.onto = { by: [(f.o[0] - r.at[0]) / flies, (f.o[2] - r.at[2]) / flies], yaw: Math.atan2(-lz * way, lx * way) }
  }
  const to = landsAt(high, top, r.at[1], !who)
  top = to.top
  c.over = top + 0.3
  c.fast = Math.max(5, (to.far + 1) / (Math.sqrt((2 * (SEA.over - 0.3)) / G) + Math.sqrt((2 * Math.max(SEA.over - 0.3, to.falls - 0.3)) / G)))
  r.vy = Math.sqrt(2 * G * (top + SEA.over - r.at[1]))
  r.air = 14
  r.ring = undefined
  r.wet = 0
  say(s, 'ringUp', 4, r.at, clamp((top - r.at[1]) / 12))
}
