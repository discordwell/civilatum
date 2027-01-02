import { add, clamp, dice, mix3, mul, sub, turned, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { highSeen, turnSeen } from '../../../hero/rolls'
import { hills } from '../../../land/noise'
import { catchHim, throwOff } from '../../../ride/fling'
import { say } from '../../../ride/moments'
import { DT, wrap } from '../../../ride/tuning'
import type { Actor, Body, Rail, State, Wheel, World } from '../../../types'
import { DRESSES, hen, type HenPose } from './hen'
import { BEND, BOWL, CLIMB, EAST, FLIGHT, GROUND, HATCH, HOUSE, LADDER, LID, lidAt, PERCH, ROOF, ROOST, SOUTH, TROUGH, WAY_IN, WINDOW } from './plan'
import { COATS, feather, stalk, strawAt } from './straw'
import { grain, spilt, within } from './yard'

// Three hens, what is left of the dinosaurs, and the fright of his life. They walk about, look at him with one eye and then with the other. Whoever has grain on his wheel, or comes too near, has them after him: along the way he takes, one behind the
// other, up to the window at the other end of the house. There they look after him, and then they have forgotten why. What they look like is alp/folk/shapes/hen.ts; the way of the chase, and who wins, is this place's own.

type Does = 'walks' | 'stands' | 'pecks' | 'scratches' | 'looks' | 'stalks' | 'starts' | 'runs' | 'stares' | 'goes' | 'sits'
/** The numbers of a pose that go over softly into the next. */
interface Now { ahead: number; up: number; turn: number; nod: number; cock: number; low: number; rear: number; wings: number; open: number; tail: number }
const REST: Now = { ahead: 0, up: 0, turn: 0, nod: 0, cock: 0, low: 0, rear: 0, wings: 0, open: 0, tail: 0 }
interface Hen {
  x: number; y: number; z: number; yaw: number; pitch: number; v: number
  step: number
  does: Does; since: number; till: number
  to: [x: number, z: number]
  now: Now
  /** Running: so far along his trail she is, and how far beside it she still is. */
  at: number; off: [x: number, z: number]
  /** On her way down again: the next point of it. */
  back: number
  /** 0 on the ground, 1 on the ladder, 2 in the house. */
  level: number
  /** When she looked at him last. */
  saw: number
  /** How far to the right of his trail she runs now. */
  side: number
  /** Who runs first, 0, and who last: whoever is nearest to him when it begins. */
  rank: number
  n: number
}
export interface Flock {
  hens: Hen[]
  /** Where he has gone: a point every so often, x, y, z one after the other; and how far he has come since the first one there is. */
  trail: number[]; from: number; long: number
  /** The tick at which they were after him, 0: they are not; how it ended. */
  alarm: number
  ended: { how: 'away' | 'caught' | 'forgot'; tick: number } | null
  /** What sticks to his cheese: where round it, and how far beside its middle. */
  grain: [round: number, beside: number][]
  shed: number
  /** The tick at which two of them came to the hatch at once. */
  jam: number
  /** Feathers and straw in the air, dust: from where, how fast, since when, which kind. */
  flies: { at: V3; v: V3; tick: number; kind: 'feather' | 'straw' | 'dust'; seed: number }[]
  near: number
  /** When he was last in the air over straw, and when the bowl rang last. */
  falls: number; rang: number
  n: number
}
export const FLOCK = 'hens.flock'
export const flockOf = (s: State): Flock | undefined => s.cast[FLOCK] as Flock | undefined
export const chased = (s: State): boolean => { const f = flockOf(s); return !!f?.alarm && !f.ended }

/** Metres between two points of the trail, and how many of them are kept. */
const GAP = 0.7, KEPT = 150
/** How far the beak of the first one is behind him when it begins, and later; so near she has him. The others come after her, to one side and to the other. Her beak is so far before her. */
const FAR = 5, NEAR = 1.9, HAS = 0.6, BEAK = 3.4, BEHIND = [0, 4.6, 8.4] as const, ASIDE = [0, 1.5, -1.6] as const
/** They stand there for so long before they come: one sees that it was a mistake. */
const STARTS = 0.55
/** There is room for one in the hatch: so many ticks two of them are stuck in it. */
const JAM = 50
/** How fast they are at least and at most, on the ground, on the ladder, in the house. */
const SPEED = [[5, 15], [3.4, 9.8], [3.4, 9.6]] as const

/** The part of the yard in which they walk about. */
const ROAM = { x0: -151, x1: -113, z0: 101, z1: 135 } as const
/** Down again: from the window to the hatch, down the ladder, out into the yard. */
const DOWN: readonly (readonly [x: number, z: number, level: number])[] = [[-155, 82, 2], [HATCH.x, 88, 2], [HATCH.x, SOUTH, 1], [HATCH.x, LADDER[0][2], 1], [-153, 124, 0]]

const floorAt = (w: World, x: number, z: number, level: number): number => {
  if (level === 2) return HOUSE.floor + 0.14
  if (level === 1) { const [a, b] = LADDER, u = clamp((a[2] - z) / (a[2] - b[2])); return a[1] + (b[1] - a[1]) * u + 0.1 }
  return w.solid.under(x, GROUND + 2.4, z)?.y ?? GROUND
}
const her = (n: number, x: number, z: number, yaw: number): Hen => ({ x, y: GROUND, z, yaw, pitch: 0, v: 0, step: dice(n), does: 'walks', since: 0, till: 420 + 90 * n, to: [x + Math.cos(yaw) * 20, z - Math.sin(yaw) * 20], now: { ...REST }, at: 0, off: [0, 0], back: -1, level: 0, saw: -999, side: 0, rank: n, n: n * 37 })
export const begins = (): Flock => ({ hens: [her(0, -122.5, 117.5, 2.95), her(1, -130.5, 123, 3.05), her(2, -139, 126.5, 2.9)], trail: [], from: 0, long: 0, alarm: 0, ended: null, grain: [], shed: 0, jam: 0, flies: [], near: 0, falls: 0, rang: -99, n: 1 })

/** Along the perch, from the straw to the sill of the window and out onto the little roof: whoever has come that far with three beaks behind him is not to fall between them. */
export const perch: Rail = { id: 'hens.perch', kind: 'slide', points: [add(PERCH[0], [0, 0.05, 0]), add(PERCH[1], [0, 0.05, 0]), [EAST + 4, lidAt(EAST + 4) + 0.5, WINDOW.z]], reach: 2.6, wide: 0.3, floor: 'wood' }

const does = (h: Hen, s: State, what: Does, seconds: number): void => { h.does = what; h.since = s.tick; h.till = s.tick + Math.round(seconds / DT) }
const roll = (h: Hen): number => dice(++h.n * 1.37)
/** What she does next, when nobody is there. */
function next(h: Hen, i: number, s: State, all: readonly Hen[]): void {
  const k = roll(h)
  if (h.does !== 'walks' && k < 0.72) {
    // Not onto somebody's toes, and not into the bowl.
    for (let q = 0; q < 8; q++) {
      const x = ROAM.x0 + (ROAM.x1 - ROAM.x0) * roll(h), z = ROAM.z0 + (ROAM.z1 - ROAM.z0) * roll(h)
      if (Math.hypot(x - BOWL[0], z - BOWL[2]) < 7 || all.some((o) => o !== h && Math.hypot(o.x - x, o.z - z) < 9) || within(x, z) < 6 || (x > -119 && z > 104)) continue
      h.to = [x, z]
      break
    }
    return does(h, s, 'walks', 4 + 5 * roll(h))
  }
  // The greedy one pecks, the coward looks, the mad one scratches.
  const what = ([['pecks', 'pecks', 'stands'], ['stands', 'stands', 'pecks'], ['scratches', 'scratches', 'stands']] as const)[i]![Math.floor(roll(h) * 3)]!
  does(h, s, what, what === 'stands' ? 1.4 + 1.6 * roll(h) : 1.6 + 1.7 * roll(h))
}

/** Where on his trail that is: a point, and which way he went there. */
function onTrail(me: Flock, at: number): { p: V3; go: readonly [x: number, z: number] } {
  const { trail } = me, m = trail.length / 3, f = clamp((at - me.from) / GAP, 0, Math.max(0, m - 1.001)), i = Math.floor(f), u = f - i, g = (k: number, a: number): number => trail[Math.min(m - 1, Math.max(0, k)) * 3 + a] ?? 0
  const dx = g(i + 1, 0) - g(i - 1, 0), dz = g(i + 1, 2) - g(i - 1, 2), l = Math.hypot(dx, dz) || 1
  return { p: [0, 1, 2].map((a) => g(i, a) + (g(i + 1, a) - g(i, a)) * u) as unknown as V3, go: [dx / l, dz / l] }
}
const levelOf = ([x, y, z]: V3): number => (y < GROUND + 1.4 || y > HOUSE.floor + 9 ? 0 : z > SOUTH - 0.4 ? (Math.abs(x - HATCH.x) < 2.7 ? 1 : 0) : x < EAST + 1 && y > HOUSE.floor - 1 ? 2 : 0)
const turns = (h: Hen, to: number, fast: number): void => { h.yaw = wrap(h.yaw + clamp(wrap(to - h.yaw), -fast * DT, fast * DT)) }
/** With one eye, and then with the other: her eyes are on the sides of her head. */
const eyed = (h: Hen, at: V3, s: State, i: number, slow = 1): Partial<Now> => {
  const side = Math.floor((s.tick - h.since) / (52 * slow) + i * 0.4) % 2 ? 1 : -1, to = wrap(Math.atan2(h.z - at[2], at[0] - h.x) - h.yaw)
  return { turn: clamp(wrap(to - side * 1.15), -1.7, 1.7), cock: side * 0.34, nod: clamp((h.y + 6 - at[1] - 2) / Math.max(4, Math.hypot(at[0] - h.x, at[2] - h.z)), -0.5, 0.8) * 0.5, up: 0.25, ahead: -0.1 }
}

export function throws(me: Flock, s: State, kind: 'feather' | 'straw' | 'dust', at: V3, many: number, hard: number, up: number, wide = 1): void {
  for (let i = 0; i < many; i++) { const n = ++me.n, a = dice(n * 3.3) * 6.28, r = hard * (0.35 + 0.65 * dice(n * 5.1)); me.flies.push({ at: [at[0] + (dice(n) - 0.5) * wide, at[1] + 0.6 * dice(n * 7), at[2] + (dice(n * 2) - 0.5) * wide], v: [Math.cos(a) * r, up * (0.4 + 0.6 * dice(n * 9)), Math.sin(a) * r], tick: s.tick, kind, seed: n }) }
  if (me.flies.length > 110) me.flies.splice(0, me.flies.length - 110)
}

const first = (me: Flock): Hen => me.hens.find((h) => h.rank === 0)!
function after(me: Flock, s: State, w: World, r: Wheel): void {
  const t = (s.tick - me.alarm) * DT, him: V3 = r.at
  for (const h of me.hens) {
    const i = h.rank
    if (h.does === 'starts') {
      h.v *= 0.8
      Object.assign(h.now, toward(h.now, { ...REST, ...eyed(h, him, s, i, 0.5), up: 0.7, open: i === 0 ? 0.8 : 0 }, 0.3))
      if (s.tick < h.till) continue
      does(h, s, 'runs', 99)
      // She takes his way from where it is nearest to her.
      let [best, at] = [Infinity, me.long - FAR]
      for (let k = me.from; k <= me.long - 2.5; k += GAP) { const { p } = onTrail(me, k), d = Math.hypot(p[0] - h.x, p[2] - h.z) + Math.max(0, me.long - 24 - k) * 0.6 + Math.abs(p[1] - h.y) * 3; if (d < best) [best, at] = [d, k] }
      h.at = at
      const { p } = onTrail(me, at)
      h.off = [h.x - p[0], h.z - p[2]]
      if (i === 0) say(s, 'bucks', 3, [h.x, h.y + 6, h.z], 1)
      throws(me, s, 'feather', [h.x, h.y + 3.4, h.z], 2, 2, 3)
    }
    if (h.does !== 'runs') continue
    const gap = me.long - h.at - BEHIND[i]! - BEAK, want = FAR + (NEAR - FAR) * clamp(t / 5), [least, most] = SPEED[h.level as 0 | 1 | 2], far = Math.hypot(...h.off)
    h.v += (clamp(Math.abs(r.v) + (gap - want) * 1.1, least, most) - h.v) * 0.09
    // In the house nobody of them goes farther than the window.
    const { p, go } = onTrail(me, h.at), level = levelOf(p), stuck = i > 0 && me.jam > 0 && s.tick - me.jam < JAM, door = level > 0 && p[2] < SOUTH + 1.3 && p[2] > SOUTH - 1.5
    if (level === 2 && p[0] > EAST - 5.2 - i * 0.4) h.v = 0
    if (i === 1 && !me.jam && door) { me.jam = s.tick; say(s, 'bucks', 3, [HATCH.x, HOUSE.floor + 4, SOUTH], 1) }
    if (stuck && i === 1) h.v = 0
    if (stuck && i === 2) h.v = door ? 0 : 9
    if (i === 1 && me.jam && s.tick - me.jam === JAM) { throws(me, s, 'feather', [HATCH.x, HOUSE.floor + 4, SOUTH - 1], 9, 4, 3, 3); throws(me, s, 'straw', [HATCH.x, HOUSE.floor + 1, SOUTH - 2], 6, 3, 3, 3); say(s, 'pop', 3, [HATCH.x, HOUSE.floor + 4, SOUTH], 1) }
    // None runs into the one before her, however suddenly he stands.
    h.at = Math.max(h.at, Math.min(h.at + h.v * DT, me.long - BEAK - 0.2 - BEHIND[i]! * (stuck ? 0.3 : 0.86)))
    // Beside the perch there is room on both sides, and on the ladder there is none.
    const k = Math.max(0, 1 - ((far > 5 ? 8 : 5) * DT) / Math.max(far, 0.01)), beside = stuck ? (i === 1 ? 1.45 : -1.45) : level === 2 && p[0] > PERCH[0][0] - 3 ? [-2.9, 2.9, -2.9][i]! : ASIDE[i]! * (level ? 0.3 : 1)
    h.side += clamp(beside - h.side, -7 * DT, 7 * DT)
    h.off = [h.off[0] * k, h.off[1] * k]
    // Nor through one who is there already.
    for (const o of me.hens) if (o.rank < i && o.does === 'runs' && !stuck) { const dx = h.x - o.x, dz = h.z - o.z, d = Math.hypot(dx, dz) || 0.01, room = level ? 3 : 4.2; if (d < room && Math.abs(o.y - h.y) < 4) h.off = [h.off[0] + (dx / d) * (room - d) * 0.16, h.off[1] + (dz / d) * (room - d) * 0.16] }
    // Only the first one is beside him: whoever comes from the other side goes round behind him.
    if (!level && i > 0) { const dx = h.x - him[0], dz = h.z - him[2], d = Math.hypot(dx, dz) || 0.01; if (d < 8) h.off = [h.off[0] + (dx / d) * (8 - d) * 0.25, h.off[1] + (dz / d) * (8 - d) * 0.25] }
    if (!level) { const dx = h.x - BEND[0], dz = h.z - BEND[2], d = Math.hypot(dx, dz) || 0.01; if (d < 7.5) h.off = [h.off[0] + (dx / d) * (7.5 - d) * 0.2, h.off[1] + (dz / d) * (7.5 - d) * 0.2] }
    const [x, z] = [p[0] + h.off[0] - go[1] * h.side, p[2] + h.off[1] + go[0] * h.side], moved = Math.hypot(x - h.x, z - h.z)
    if (moved > 0.02 && !stuck) turns(h, Math.atan2(h.z - z, x - h.x), 7)
    ;[h.x, h.z, h.level] = [x, z, level]
    const y = floorAt(w, x, z, level)
    h.y += clamp(y - h.y, -0.3, 0.3)
    h.pitch += ((level === 1 ? Math.atan2(LADDER[1][1] - LADDER[0][1], LADDER[0][2] - LADDER[1][2]) * (Math.sin(h.yaw) > 0 ? 1 : -1) : 0) - h.pitch) * 0.12
    const was = h.step
    h.step += (moved / DT / cycle(moved / DT)) * DT
    if (Math.floor(was * 2) !== Math.floor(h.step * 2)) { if (i === 0) say(s, 'stamp', 1, [h.x, h.y, h.z], 0.6); throws(me, s, level ? 'straw' : 'dust', [h.x, h.y + 0.2, h.z], level ? 1 : 2, 1.6, 1.1) }
    // Low and long, her skirts held up; now and then the beak comes down beside him.
    const stab = i === 0 && gap < 5 ? Math.max(0, Math.sin((s.tick - me.alarm) * 0.13)) ** 5 : 0
    Object.assign(h.now, toward(h.now, { ahead: 0.95 + stab * 1.1, up: (level === 1 ? 0.35 - 0.5 * i : -1.5) - stab * 2.2, turn: 0, nod: 0.12 + stab * 0.7, cock: 0, low: 0.35, rear: -0.2 - stab * 0.12, wings: stuck ? 0.75 + 0.5 * Math.sin(s.tick * 0.9 + i * 2) : 0.5 + 0.22 * Math.sin(s.tick * 0.7 + i), open: 0.5 + 0.5 * Math.sin(s.tick * 0.31 + i * 2), tail: 0.25 }, 0.2))
  }
  const a = first(me), reach = Math.hypot(a.x + Math.cos(a.yaw) * BEAK - him[0], a.z - Math.sin(a.yaw) * BEAK - him[2])
  // Out at the window: she has lost him.
  if (r.at[0] > EAST + 1.4 && r.at[1] > GROUND + 5 && me.hens.some((h) => h.level > 0)) return ends(me, s, 'away')
  // Whoever turns round and rides back into them has it at once.
  const met = me.hens.some((h) => h.does === 'runs' && Math.hypot(...h.off) < 1 && (h.x - him[0]) * Math.cos(r.yaw) - (h.z - him[2]) * Math.sin(r.yaw) > 0.5 && Math.hypot(h.x + Math.cos(h.yaw) * 1.4 - him[0], h.z - Math.sin(h.yaw) * 1.4 - him[2]) < 2.1 && Math.abs(h.y - him[1]) < 3)
  if (a.does === 'runs' && t > 1.2 && (met || (me.long - a.at < BEAK + HAS && reach < (a.level === 2 ? 4.3 : 2.4)) || (s.fall && reach < 3)) && Math.abs(a.y - him[1]) < 4.5) {
    if (!s.fall) throwOff(w, s, [Math.cos(a.yaw) * 5, 5.5, -Math.sin(a.yaw) * 5])
    say(s, 'peck', 4, him, 1)
    throws(me, s, 'feather', add(him, [0, 1.6, 0]), 7, 4, 4)
    throws(me, s, 'straw', him, 10, 5, 5)
    a.now.up = -4.6
    a.now.nod = 0.9
    return ends(me, s, 'caught')
  }
  // At the fence their world ends.
  if ((t > 8 && (me.long - a.at > 17 || t > 19)) || (a.does === 'runs' && a.level === 0 && within(a.x, a.z) < -1)) ends(me, s, 'forgot')
}
function ends(me: Flock, s: State, how: 'away' | 'caught' | 'forgot'): void {
  me.ended = { how, tick: s.tick }
  if (s.act?.kind === 'flee') s.act = null
  me.grain = []
  if (how === 'away') { say(s, 'away', 4, s.ride.at, 1, 'hens'); throws(me, s, 'feather', [EAST + 1, WINDOW.sill + 3.5, WINDOW.z], 9, 3.5, 3, 3); throws(me, s, 'straw', [EAST + 1, WINDOW.sill + 1, WINDOW.z], 8, 4, 3, 3) }
  for (const h of me.hens) does(h, s, 'stares', how === 'away' ? 4.4 : 2.6)
}
/** Metres for two steps, by how fast she goes. */
const cycle = (v: number): number => 2.9 + 2.3 * clamp((v - 2) / 7)
const toward = (a: Now, b: Now, k: number): Now => { const out = { ...a }; for (const q of Object.keys(b) as (keyof Now)[]) out[q] += (b[q] - out[q]) * k; return out }

/** How each of them stands in the window: where her body is, how high she holds her head. */
const LOOKS = [{ x: -3.5, z: -1.7, yaw: -0.18, up: -1.5, ahead: 0.7 }, { x: -3.9, z: 1.6, yaw: 0.2, up: 0.1, ahead: 0.8 }, { x: -5.4, z: 0, yaw: 0, up: 1.35, ahead: 1.6 }] as const

function idle(me: Flock, s: State, w: World, him: V3): void {
  const inn = within(him[0], him[2]) > 0 && him[1] < GROUND + 5 && !s.fall, stalk_ = inn && Math.hypot(him[0] - TROUGH.x, him[2] - TROUGH.z) < 52 && Math.abs(s.ride.v) > 1.5
  const night = (s.night ?? 0) > 0.6
  for (const [i, h] of me.hens.entries()) {
    const far = Math.hypot(him[0] - h.x, him[2] - h.z)
    if (night && h.level === 0 && h.does !== 'sits' && h.does !== 'stares') does(h, s, 'sits', 1e6)
    else if (!night && h.does === 'sits') next(h, i, s, me.hens)
    let now: Partial<Now> = {}, v = 0
    if (h.does === 'stares') {
      const e = me.ended
      if (e?.how === 'away' && h.level > 0) {
        // Three heads in one window.
        const to = LOOKS[i]!, [x, z] = [EAST + to.x, WINDOW.z + to.z], d = Math.hypot(x - h.x, z - h.z)
        if (d > 0.15) { const k = Math.min(1, (6 * DT) / d); h.x += (x - h.x) * k; h.z += (z - h.z) * k; h.step += (6 * DT) / 4; h.level = h.x > WINDOW.z || h.z < SOUTH - 0.5 ? 2 : 1 } 
        turns(h, to.yaw, 5)
        const lost = s.tick - h.since > 130 + i * 14
        now = lost ? { ...eyed(h, [h.x + 9, h.y, h.z + (i - 1) * 9], s, i, 0.8), up: to.up, ahead: to.ahead } : { turn: clamp(wrap(Math.atan2(h.z - him[2], him[0] - h.x) - h.yaw), -0.9, 0.9), nod: 0.45, up: to.up, ahead: to.ahead, cock: s.tick - h.since > 70 ? (i - 1) * 0.5 || 0.4 : 0 }
      } else now = far < 14 ? eyed(h, him, s, i) : { up: 0.4 }
      if (s.tick > h.till) { if (h.level) { h.back = h.level === 2 ? 0 : 3; does(h, s, 'goes', 60) } else next(h, i, s, me.hens) }
    } else if (h.does === 'sits') {
      // Each to her place, and down: then there is only a round thing with feathers, that breathes.
      const [x, z] = ROOST[i]!, d = Math.hypot(x - h.x, z - h.z)
      if (d > 0.9) { turns(h, Math.atan2(h.z - z, x - h.x), 2); v = clamp(d, 0.6, 2.4) } else now = { low: 1.6, up: -2.1, ahead: -0.75, cock: 0.3 }
    } else if (h.does === 'goes') {
      const to = DOWN[h.back]
      if (!to) { h.back = -1; next(h, i, s, me.hens) } else {
        // One after the other: there is room for one.
        const waits = me.hens.some((o, k) => k < i && o.back >= 0 && Math.hypot(o.x - h.x, o.z - h.z) < 8 && o.back <= h.back + 1 && s.tick - h.since < 900)
        turns(h, Math.atan2(h.z - to[1], to[0] - h.x), 3)
        v = waits ? 0 : 2.6
        if (Math.hypot(to[0] - h.x, to[1] - h.z) < 1.3) { h.back++; const n = DOWN[h.back]; h.level = to[2] && n ? Math.min(to[2], n[2] === 1 ? 1 : to[2]) : 0; if (h.back === 4) h.level = 0 }
      }
    } else if (inn && far < 32 && h.does !== 'looks' && h.does !== 'stalks' && h.level === 0 && (stalk_ || s.tick - h.saw > 560 + 90 * i)) { h.saw = s.tick; does(h, s, 'looks', stalk_ ? 0.5 + 0.25 * i : 1.9 + 0.5 * i) }
    else if (h.does === 'looks') {
      now = eyed(h, him, s, i)
      if (s.tick > h.till) { if (stalk_ && far > 7) does(h, s, 'stalks', 6); else next(h, i, s, me.hens) }
    } else if (h.does === 'stalks') {
      // He goes to the grain. That is theirs: they fall in behind him, one after the other.
      const back = 7 + i * 3.4, [x, z] = [him[0] - Math.cos(s.ride.yaw) * back - Math.sin(s.ride.yaw) * (i - 1) * 2, him[2] + Math.sin(s.ride.yaw) * back - Math.cos(s.ride.yaw) * (i - 1) * 2], d = Math.hypot(x - h.x, z - h.z)
      turns(h, d > 2 ? Math.atan2(h.z - z, x - h.x) : Math.atan2(h.z - him[2], him[0] - h.x), 3.4)
      v = far < 6.5 ? 0 : clamp(d * 1.3, 0, 7.8)
      now = { up: -0.7, ahead: 0.5, nod: 0.1 }
      if (!stalk_ || s.tick > h.till) does(h, s, 'looks', 0.6)
    } else if (h.does === 'walks') {
      const [x, z] = h.to
      turns(h, Math.atan2(h.z - z, x - h.x), 1.3)
      v = 1.9 + 0.25 * i
      if (Math.hypot(x - h.x, z - h.z) < 2.2 || s.tick > h.till + 300) next(h, i, s, me.hens)
    } else if (h.does === 'pecks') {
      // Down, down again, and up: she looks whether anybody has seen it.
      const u = ((s.tick - h.since) % 46) / 46, down = u < 0.62 ? Math.max(0, Math.sin((u / 0.31) * Math.PI)) ** 0.8 * (Math.floor(u / 0.31) ? 0.94 : 1) : 0, hit = u < 0.31 ? 7 : 21
      now = { up: -4.7 * Math.max(down, u < 0.6 ? 0.72 : 0), ahead: 0.35, nod: 1.05 * (u < 0.6 ? 1 : 0), rear: -0.34 * (u < 0.6 ? 1 : 0), low: 0.2, tail: 0.3 }
      if ((s.tick - h.since) % 46 === hit) { say(s, 'peck', 1, [h.x + Math.cos(h.yaw) * 3, h.y, h.z - Math.sin(h.yaw) * 3], 0.5); throws(me, s, 'dust', [h.x + Math.cos(h.yaw) * 3, h.y + 0.1, h.z - Math.sin(h.yaw) * 3], 2, 1, 0.8) }
      if (s.tick > h.till) next(h, i, s, me.hens)
    } else if (h.does === 'scratches') {
      // One foot, the other, a step back, and a look at what has come up.
      const u = ((s.tick - h.since) % 70) / 70
      now = u < 0.55 ? { up: -2.4, ahead: 0.5, nod: 0.7, rear: -0.22, tail: 0.35 } : { up: -4.4, ahead: 0.1, nod: 1.1, rear: -0.34, tail: 0.3 }
      if (u < 0.55 && (s.tick - h.since) % 19 === 9) throws(me, s, 'dust', [h.x - Math.cos(h.yaw) * 1.6, h.y + 0.1, h.z + Math.sin(h.yaw) * 1.6], 4, 2.6, 2.2)
      if (s.tick > h.till) next(h, i, s, me.hens)
    } else { now = { turn: 0.7 * Math.sin((s.tick - h.since) * 0.03 + i), cock: 0.2 * Math.sin(s.tick * 0.02 + i) }; if (s.tick > h.till) next(h, i, s, me.hens) }
    h.v += (v - h.v) * 0.08
    if (h.v > 0.05) {
      h.x += Math.cos(h.yaw) * h.v * DT
      h.z -= Math.sin(h.yaw) * h.v * DT
      const was = h.step
      h.step += (h.v / cycle(h.v)) * DT
      if (Math.floor(was * 2) !== Math.floor(h.step * 2)) throws(me, s, 'dust', [h.x, h.y + 0.1, h.z], 1, 0.6, 0.4)
    }
    if (h.level === 0 && h.does !== 'stares') for (const [q, o] of me.hens.entries()) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (q !== i && d < 6 && d > 0.01) { h.x += ((h.x - o.x) / d) * 1.2 * DT; h.z += ((h.z - o.z) / d) * 1.2 * DT } }
    h.y += clamp(floorAt(w, h.x, h.z, h.level) - h.y, -0.2, 0.2)
    h.pitch += ((h.level === 1 && h.does !== 'stares' ? Math.atan2(LADDER[1][1] - LADDER[0][1], LADDER[0][2] - LADDER[1][2]) * Math.sin(h.yaw) : 0) - h.pitch) * 0.12
    Object.assign(h.now, toward(h.now, { ...REST, ...now }, h.does === 'pecks' ? 0.34 : 0.22))
  }
}

/** He is afraid: that makes him quick, most of all where it goes up. */
function runs(s: State, r: Wheel): void {
  r.hot = Math.max(r.hot ?? 0, 3)
  if (s.fall || s.input.drive <= 0) return
  if (s.rail?.id === perch.id) s.rail.v += (10 - s.rail.v) * 3 * DT
  else if (r.air < 3 && r.v > 1) { if (levelOf(r.at) === 1) { if (r.v < 9.6) r.v += 7 * DT } else if (r.v < 10.4 && r.at[2] < 103) r.v += 2.5 * DT }
}
/** Straw flies when he goes through it and swallows whoever falls into it; the bowl rings. */
function answers(me: Flock, s: State, r: Wheel): void {
  if (s.fall) {
    const { at: [x, y, z], v } = s.fall.him, lies = strawAt(x, z)
    if (lies > 0.3 && !s.fall.caught && v[1] < -6 && y < GROUND + lies + 3.2) { catchHim(s, [x, GROUND + lies * 0.7, z]); throws(me, s, 'straw', [x, GROUND + lies, z], 22, 5, 7, 2.5); say(s, 'straw', 3, [x, GROUND + lies, z], 1) }
    return
  }
  const deep = strawAt(r.at[0], r.at[2]), low = r.at[1] < GROUND + 7
  if (deep > 0.25 && low) {
    if (r.air > 8) { r.soft = true; me.falls = s.tick } else if (me.falls && !r.air) {
      if (s.tick - me.falls < 4) { say(s, 'straw', 3, r.at, 1); throws(me, s, 'straw', add(r.at, [0, 0.4, 0]), 16, 5, 6, 2) }
      me.falls = 0
    } else if (Math.abs(r.v) > 2.5 && s.tick % 5 === 0) { throws(me, s, 'straw', add(r.at, [0, 0.3, 0]), 1, 2.6, 2.8); if (s.tick % 20 === 0) say(s, 'straw', 1, r.at, 0.4) }
  }
  if (low && Math.hypot(r.at[0] - BOWL[0], r.at[2] - BOWL[2]) < 4.25 && Math.abs(r.v) > 1 && s.tick - me.rang > 50) { me.rang = s.tick; say(s, 'bowl', 2, BOWL, clamp(Math.abs(r.v) / 7)) }
}
const LANE: readonly V3[] = WAY_IN.map(([x, z]) => [x, GROUND, z])
/** With nobody steering the other way his cheese knows where to: along a line, so fast, as long as he is on it. */
export function leads(s: State, r: Wheel, line: readonly V3[], near: number, fast: number): void {
  if (s.fall || s.rail || Math.abs(r.v) < 1 || r.air > 6) return
  let [best, at] = [Infinity, 1]
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1]!, line[i]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]], u = clamp(((r.at[0] - a[0]) * dx + (r.at[2] - a[2]) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(a[0] + dx * u - r.at[0], a[2] + dz * u - r.at[2]) + Math.abs(a[1] + (b[1] - a[1]) * u - r.at[1]) * 2; if (d < best - 0.01) [best, at] = [d, i] }
  if (best > near) return
  let [x, , z] = r.at, left = clamp(Math.abs(r.v) * 0.42, 1.8, 4.6)
  for (let i = at; i < line.length; i++) { const b = line[i]!, d = Math.hypot(b[0] - x, b[2] - z); if (d >= left) { x += ((b[0] - x) * left) / d; z += ((b[2] - z) * left) / d; break } left -= d; [x, , z] = b }
  const off = wrap(Math.atan2(r.at[2] - z, x - r.at[0]) - r.yaw), { lean } = s.input
  if (Math.abs(off) > 2 || (lean && Math.sign(lean) === Math.sign(off))) return
  r.yaw = wrap(r.yaw + clamp(off * 4.2, -fast, fast) * DT)
}

export const flock: Actor<Flock> = {
  id: FLOCK, at: [HOUSE.x, GROUND, HOUSE.z + 22], wakes: 150, seen: 260, roams: true,
  begin: begins,
  step(me, s, w) {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const him: V3 = s.fall?.him.at ?? r.at
    // His trail.
    const m = me.trail.length, last: V3 | null = m ? [me.trail[m - 3]!, me.trail[m - 2]!, me.trail[m - 1]!] : null, d = last ? Math.hypot(him[0] - last[0], him[2] - last[2]) : Infinity
    if (d > 12) { me.trail = [him[0], him[1], him[2]]; me.from = me.long = 0 } else if (d >= GAP) {
      for (let k = 1; k <= Math.floor(d / GAP); k++) { const u = (k * GAP) / d; me.trail.push(last![0] + (him[0] - last![0]) * u, last![1] + (him[1] - last![1]) * u, last![2] + (him[2] - last![2]) * u) }
      while (me.trail.length > KEPT * 3) { me.trail.splice(0, 3); me.from += GAP }
      me.long = me.from + (me.trail.length / 3 - 1) * GAP
    }
    while (me.flies.length && s.tick - me.flies[0]!.tick > 420) me.flies.shift()
    if (me.alarm && !me.ended) { runs(s, r); after(me, s, w, r); if (!me.ended) leads(s, r, FLIGHT, 7, 1.9) } else {
      idle(me, s, w, him)
      // Whoever has come in through the hole goes to where the grain is; and up to the ridge only once he is on the first plank.
      if (!me.alarm && within(r.at[0], r.at[2]) > -3 && Math.hypot(r.at[0] - CLIMB[0]![0], r.at[2] - CLIMB[0]![2]) > 3.6) leads(s, r, LANE, 3, 1.1)
    }
    if (r.at[1] > GROUND + 1) leads(s, r, CLIMB, r.at[1] > ROOF.ridge - 7 ? 11 : r.at[1] > LID.y1 && r.at[2] > WINDOW.z + 8 ? 5 : 2, 2.2)
    // Again only when he has been away, or all of them are down in the yard.
    if (me.ended && s.tick - me.ended.tick > 300 && me.hens.every((h) => h.level === 0)) { me.alarm = me.jam = 0; me.ended = null }
    answers(me, s, r)
    // Grain sticks to a warm cheese.
    if (!s.fall && r.at[1] < GROUND + 1.6 && r.air < 3 && Math.abs(r.v) > 0.6 && me.grain.length < 9 && !me.ended) {
      for (let i = 0; i < 150; i += 1) { const [x, z] = spilt(i); if (Math.hypot(x - r.at[0], z - r.at[2]) < 0.75 && !me.grain.some((g) => Math.abs(wrap(g[0] - r.turn)) < 0.3)) { me.grain.push([r.turn % (Math.PI * 2), 0.5 * (dice(i) - 0.5)]); say(s, 'grain', 1, r.at, 0.6); break } }
    }
    // Too near is as bad.
    const close = me.hens.some((h) => h.level === 0 && Math.hypot(h.x - r.at[0], h.z - r.at[2]) < 4.4) && Math.abs(r.at[1] - GROUND) < 3 && !s.fall
    me.near = close ? me.near + 1 : Math.max(0, me.near - 2)
    if (!me.alarm && !s.fall && (s.night ?? 0) < 0.6 && (me.near > 26 || me.grain.length > 1)) {
      me.alarm = s.tick
      me.shed = s.tick + 150
      { const h = first(me); say(s, 'cluck', 4, [h.x, h.y + 6, h.z], 1, 'alarm') }
      const by = [...me.hens].sort((a, b) => Math.hypot(a.x - r.at[0], a.z - r.at[2]) - Math.hypot(b.x - r.at[0], b.z - r.at[2]))
      for (const [i, h] of by.entries()) { h.rank = i; does(h, s, 'starts', STARTS + 0.22 * i) }
      s.act = { kind: 'flee', tick: s.tick + 24 }
    }
    // It comes off again, a grain at a time, and the greedy one cannot leave it.
    if (me.alarm && !me.ended && me.grain.length && s.tick > me.shed) { me.shed = s.tick + 95; me.grain.pop(); const h = first(me); h.v *= 0.72; h.now.up = -4; h.now.nod = 0.9 }
    if (!me.alarm && me.grain.length && within(r.at[0], r.at[2]) < -12) me.grain = []
  },
  draw(me, sink, s, shot) {
    const now = s.tick * DT
    for (const [i, h] of me.hens.entries()) hen(sink, DRESSES[i]!, poseOf(h, i), i, now)
    const r = s.ride
    if (r.kind === 'wheel' && !s.fall) for (const [round, beside] of me.grain) {
      const a = round - turnSeen(r) - Math.PI / 2, f = turned(add(r.at, r.up, highSeen(r) * r.radius), r.yaw, 0, 0), up = add(mul(f.y, Math.cos(r.lean)), f.z, Math.sin(r.lean)), side = add(mul(f.z, Math.cos(r.lean)), f.y, -Math.sin(r.lean)), out = add(mul(f.x, Math.cos(a)), up, Math.sin(a)), way = add(mul(f.x, -Math.sin(a)), up, Math.cos(a))
      grain(sink, { o: add(add(f.o, out, r.radius + 0.04), side, beside), x: way, y: out, z: side }, 6, 3)
    }
    const faces: V3[] = [s.fall ? add(s.fall.him.at, [0, 0.3, 0]) : add(s.ride.at, [0, 2.9, 0]), ...(shot.also ? [shot.also] : [])]
    for (const f of me.flies) flying(sink, f, now - f.tick * DT, (p) => unseen(shot.at, faces, p))
  },
  body: (me) => me.hens.filter((h) => h.does !== 'runs' && h.does !== 'starts' && h.level === 0).map((h): Body => ({ shape: 'post', f: turned([h.x, h.y + 3.2, h.z], h.yaw), half: [1.25, 3.2, 1.25], floor: 'cloth', v: [Math.cos(h.yaw) * h.v, 0, -Math.sin(h.yaw) * h.v] })),
}
/** Her head stands still in the air while she goes on under it, and then it comes after her: twice for two steps. */
export function poseOf(h: Hen, i: number): HenPose {
  const n = h.now, d = cycle(h.v), walks = clamp(h.v / 1.2), runs = clamp((h.v - 3.6) / 3), u = (h.step * 2) % 1, bob = (u < 0.74 ? 1 - (2 * u) / 0.74 : -1 + 2 * ((u - 0.74) / 0.26)) * d * 0.17 * walks * (1 - runs)
  return { at: [h.x, h.y, h.z], yaw: h.yaw, pitch: h.pitch, step: h.step, stride: d * 0.58 * walks, head: [n.ahead + bob, n.up], turn: n.turn, nod: n.nod, cock: n.cock, open: n.open, wings: n.wings * 0.8 + (n.wings > 0.3 ? 0.12 * Math.sin(h.step * 12) : 0), wide: runs, shut: h.does === 'sits' && n.low > 1 ? 1 : 0, low: n.low, rear: n.rear, tail: n.tail, thinks: h.does === 'looks' && h.v < 0.3 ? 0.9 : 0, size: [1.04, 0.97, 1][i] }
}
const GOLDEN: RGB = [0.95, 0.76, 0.48]
/** How much of a feather there is at a point, 0 to 1: none right before the lens, and none before his face or hers, over whose eye one had lain as she looked down on him (two art directors, 2027-01-02). In metres. */
const SEES = { lens: 3, face: 0.9, over: 0.7 } as const
function unseen(eye: V3, faces: readonly V3[], p: V3): number {
  const d = sub(p, eye)
  return faces.reduce((least, face) => { const to = sub(face, eye), l = Math.hypot(...to) || 1, u = clamp((d[0] * to[0] + d[1] * to[1] + d[2] * to[2]) / l / l), off = Math.hypot(d[0] - to[0] * u, d[1] - to[1] * u, d[2] - to[2] * u); return Math.min(least, clamp((off - SEES.face) / SEES.over)) }, clamp((Math.hypot(...d) - SEES.lens) / SEES.over))
}
/** Where something light is, so many seconds after it was thrown up: feathers take their time. */
function flying(sink: Sink, { at, v, kind, seed }: Flock['flies'][number], t: number, there: (p: V3) => number): void {
  if (kind === 'dust') {
    const life = 2.6 + 1.6 * dice(seed)
    if (t > life) return
    const k = 1 - Math.exp(-t * 2.2), u = t / life
    return soft({ at: [at[0] + v[0] * k * 0.6 + 0.4 * t, at[1] + v[1] * k * 0.5 + 0.25 * t, at[2] + v[2] * k * 0.6], size: 0.5 + 1.9 * Math.sqrt(u), tint: GOLDEN, thick: 0.3 * Math.min(1, t * 9) * (1 - u) ** 1.4, odd: dice(seed * 3) })
  }
  if (kind === 'straw') {
    const y = at[1] + v[1] * t - 5.5 * t * t, floor = Math.max(GROUND + strawAt(at[0], at[2]), at[1] - 1.4)
    if (t > 2.4 || (y < floor && t > 0.3)) return
    const o: V3 = [at[0] + v[0] * t, Math.max(y, floor), at[2] + v[2] * t], a = seed * 2.1 + t * 5, go: V3 = [Math.cos(a), 0.5 * Math.sin(a * 0.7), Math.sin(a)], long = 0.7 + 1.1 * dice(seed)
    return stalk(sink, add(o, go, -long), o, add(add(o, go, long), [0, 0.15, 0]), 0.06, mix3([0.72, 0.54, 0.25], [0.8, 0.68, 0.42], dice(seed + 4)))
  }
  const life = 5 + 2 * dice(seed), k = 1 - Math.exp(-t * 2.6), sway = 0.9 * Math.sin(t * 2.1 + seed), y = at[1] + v[1] * k * 0.55 - 0.85 * Math.max(0, t - 0.3)
  if (t > life || y < GROUND - 0.2) return
  const f: Frame = turned([at[0] + v[0] * k * 0.7 + sway * 0.8, y + 0.18 * Math.abs(sway), at[2] + v[2] * k * 0.7 + 0.5 * Math.cos(t * 1.7 + seed)], seed + t * 0.7, 0.75 * Math.cos(t * 2.1 + seed), 0.35 * Math.sin(t * 1.3 + seed)), c = COATS[seed % 3]!, k_ = there(f.o)
  if (k_ > 0.05) feather(sink, f, (1.3 + 0.9 * dice(seed * 3)) * k_, 0.62 * k_, c[0], c[1], 0.16 * k_, seed % 7, 6)
}
void hills
