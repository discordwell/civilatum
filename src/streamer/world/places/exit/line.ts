import { add, along, atIn, box, clamp, hex, len, mix3, sub, tube, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, ink, lathe, line as rod, metal, oak, puff, sides, violet, wheat, white } from '../../../roll/props/kit'
import { line, lineOf, onTop, playing, type Room } from '../../isle/lines'
import { say, throwHim } from '../../ride'
import { G } from '../../ride/tuning'
import { sign } from '../../signs'
import { STUFF, type Actor, type Rail, type Site, type State, type World } from '../../types'
import { lineOf as railLine, onLine } from '../../ride/rails'
import { BILLBOARD, beside, canopyFrame } from './desert'
import type { FamilyMe } from './family'
import { by, HIGH } from './ground'
import type { Track } from './loop'
import { hang, pole, poleSolid, wire } from './wires'
import { breathAt } from './storm'
import { frameOf, MATTRESS } from './tower'
import { houseFrame } from './home'

// Do not touch the ground, from the billboard to the roof of the house: up the picture of a beach, over the filling station, onto the
// family's mattress, which they bring; off it onto the kid's tree house beside the storm; along the telephone wire while the storm breathes
// across it; and over the ridge to the chair somebody has carried up there. The first who gets there puts the light on.

const DT = 1 / 60

// ---- where it goes

export const board = at(beside(BILLBOARD.along, BILLBOARD.right), [0, 0.02, 0], 0, 0, BILLBOARD.up)
/** The kid's tree house: a deck in a tree at the edge of the road, a little lower than the mattress. */
const TREE = { x: -234.6, z: -142, top: HIGH + 6.9, half: [2.7, 0.14, 4.6] as V3 }
export const deck: Frame = turned([TREE.x, TREE.top, TREE.z], 0)
/** What throws him up there from the ground, and where he comes down. */
export const SPRING = { at: [-234.3, HIGH, -153] as V3, r: 2.1, high: 0.34, to: [TREE.x + 0.5, TREE.top + 0.1, TREE.z - 2] as V3, over: 2 }
/** The ridge of half a house, in the house's own frame: a plank along it, and a deck at its far end. */
const RIDGE = { x: 1.5, y: 8.74, from: -6.7, to: 2.2, wide: 0.72 }
const TOP = { x: 1.9, y: 8.74, z: 4.4, half: [2.3, 0.1, 2.3] as V3 }
export const ridge: Frame = at(houseFrame, [RIDGE.x, RIDGE.y, (RIDGE.from + RIDGE.to) / 2])
export const top: Frame = at(houseFrame, [TOP.x, TOP.y, TOP.z])
/** The pole half way, and the arm at the gable: one wire, that bends at both. */
const POLE: V3 = [-237.2, HIGH + 7.9, -121.4]
const ARM = atIn(houseFrame, [RIDGE.x, RIDGE.y + 0.1, RIDGE.from - 2.6])
export const INTO = atIn(houseFrame, [RIDGE.x, RIDGE.y + 0.03, RIDGE.from + 0.3])
export const FROM: V3 = [TREE.x + 0.4, TREE.top + 0.02, TREE.z + TREE.half[2] - 0.1]
const spans = [hang(FROM, POLE, 0.7, 6), hang(POLE, ARM, 0.4, 4)] as const
const WIRE: readonly V3[] = [...spans[0], ...spans[1].slice(1), INTO]
const HALF = spans[0].slice(1).reduce((sum, q, i) => sum + len(sub(q, spans[0][i]!)), 0)
export const RAIL = 'exit.house'
const poleFrame = turned([POLE[0], HIGH, POLE[2]], Math.atan2(FROM[2] - ARM[2], ARM[0] - FROM[0]))
/** The storm breathes over it: from there. */
const AWAY = unit([1, 0, 0.1])

// ---- the family

/** Where they wait for him: beside the canopy, beside the tree house, before the house; and how much nearer they come to what he has to get over to. */
export const STOPS = { canopy: by(49, 5.1), tree: [-230.2, TREE.z - 0.5] as const, house: [-211.5, -115.2] as const }
const HASTE = 12, BACKS = { most: 62, fast: 8 }
interface Call { want: number; off: number; there: boolean; what: keyof typeof STOPS }
const stops = new WeakMap<Track, Record<keyof typeof STOPS, { along: number; off: number }>>()
function stopsOf(t: Track): Record<keyof typeof STOPS, { along: number; off: number }> {
  let all = stops.get(t)
  if (!all) stops.set(t, all = Object.fromEntries(Object.entries(STOPS).map(([name, [x, z]]) => {
    let [near, k] = [Infinity, 0]
    for (let i = 0; i < t.n; i++) {
      const d = Math.hypot(t.x[i]! - x, t.z[i]! - z)
      if (d < near) [near, k] = [d, i]
    }
    return [name, { along: k * t.step, off: -((x - t.x[k]!) * Math.sin(t.yaw[k]!) + (z - t.z[k]!) * Math.cos(t.yaw[k]!)) }]
  })) as Record<keyof typeof STOPS, { along: number; off: number }>)
  return all
}
/** He stands in the tree, right beside them, and not on their roof. */
export const offThem = (s: State): boolean => (lineOf(s, 'exit')?.on ?? -1) === 3
/** One hears the tune then, and not them. */
export const onLine = (s: State): boolean => playing(lineOf(s, 'exit'))
/** While the line plays the family does what it takes: how fast they want to go and how far beside their own line; null when it is none of their business. */
export function calls(me: { along: number; v: number; on: number; stood: number }, s: State, t: Track): Call | null {
  const l = lineOf(s, 'exit')
  if (!l || (!playing(l) && !(l.won && l.got))) return null
  const what = me.on ? 'tree' : l.on >= 0 && l.on < 2 ? 'canopy' : l.got >= 4 ? 'house' : null
  if (!what) return null
  const { along, off } = stopsOf(t)[what]
  const gap = (((along - me.along) % t.long) + t.long) % t.long
  // They have waited long enough for somebody who sits there and does not get off: once more round.
  if (what === 'tree' && me.stood > 720) return { want: 6, off: 0, there: false, what }
  // He has just come down on the mattress.
  if (me.on && me.on < 55) return { want: 0, off: 0, there: false, what }
  const there = gap < 0.5 || gap > t.long - 2.5
  // They have only just gone past: then backwards, all of them looking over their shoulders.
  if (!there && what === 'canopy' && t.long - gap < BACKS.most) return { want: -Math.min(BACKS.fast, 0.4 + Math.sqrt(4.4 * (t.long - gap))), off: t.long - gap < 9 ? off : 0, there, what }
  return { want: there ? 0 : Math.min(me.on ? 7 : HASTE, 0.4 + Math.sqrt(4.4 * gap)), off: gap < 15 || gap > t.long - 9 ? off : 0, there, what }
}

// ---- what is new here

const room = (f: Frame, half: V3): Room => ({ f, half })
/** A tree at the side of the road, and in it a deck of planks, a hut that leans, and nobody. */
function treeHouse(s: Sink): void {
  const bark = hex(0x7a4636), leaf = hex(0x6f8f3e), pale = hex(0x9bb04c)
  const { x, z, top: y } = TREE
  const trunk: V3[] = [[x - 0.7, HIGH - 0.5, z - 0.6], [x - 0.9, HIGH + 2.4, z - 0.3], [x - 0.6, HIGH + 5, z - 0.8], [x - 1.7, y + 1.6, z - 2.6], [x - 2.3, y + 3.8, z - 3.4]]
  tube(s, along(trunk, (u) => 0.95 - 0.5 * u), { c: bark, segs: 9 })
  for (const [a, b] of [[[x - 0.6, HIGH + 4.2, z - 0.6], [x + 1.6, y - 0.2, z + 2.2]], [[x - 0.7, HIGH + 4, z - 0.4], [x - 1.8, y - 0.2, z + 3.2]], [[x - 0.6, HIGH + 4.6, z - 0.8], [x + 1.8, y - 0.2, z - 3]]] as const) rod(s, WORLD, a as V3, b as V3, 0.24, bark, 7)
  for (const [dx, dy, dz, r, c] of [[-2.6, 5.2, -4, 2.5, leaf], [-3.6, 3.9, -2, 1.9, leaf], [-1.4, 6.4, -4.6, 1.9, pale], [-3.4, 6.3, -2.9, 1.8, pale], [-2.2, 4.2, -5.9, 1.7, leaf]] as const)
    puff(s, turned([x + dx, y + dy, z + dz], dx), [r, r * 0.82, r], c, 10, STUFF.leaves)
  // The deck: planks across it, none of them as long as the next.
  const n = 13
  for (let i = 0; i < n; i++) {
    const w = TREE.half[2] / n
    box(s, at(deck, [0.09 * Math.sin(i * 5), -0.08, -TREE.half[2] + (2 * i + 1) * w], 0.012 * Math.sin(i * 3)), [TREE.half[0], 0.08, w - 0.025], mix3(honeyed, wheat, (i * 5) % 7 / 7), STUFF.wood)
  }
  for (const k of sides) box(s, at(deck, [1.6 * k, -0.27, 0]), [0.14, 0.12, TREE.half[2] - 0.2], oak, STUFF.wood)
  // A rail on the storm's side.
  for (const dz of [-1.2, 1, 3.2, 4.4]) box(s, at(deck, [-2.55, 0.55, dz], 0, 0, 0.05 * Math.sin(dz * 9)), [0.09, 0.55, 0.09], oak, STUFF.wood)
  box(s, at(deck, [-2.5, 1.06, 1.6], 0, 0.02), [0.07, 0.09, 3], honeyed, STUFF.wood)
  // The hut, three walls and a hat of tin.
  const hut = at(deck, [-1.75, 0, -3.1], 0.06, 0, 0.03)
  for (const [o, r] of [[[-0.8, 1, 0], [0.07, 1, 1.25]], [[0, 1, -1.2], [0.85, 1, 0.07]], [[0, 1, 1.2], [0.85, 1, 0.07]]] as const) box(s, at(hut, o as unknown as V3), r as unknown as V3, hex(0xe8b06a), STUFF.wood)
  box(s, at(hut, [0, 2.12, 0], 0, 0.02, -0.16), [1.15, 0.07, 1.5], teal, STUFF.metal)
  // The rope ladder nobody small on a cheese can use.
  for (const k of sides) rod(s, deck, [2.72, 0, 3.4 + 0.42 * k], [2.8, -6.4, 3.4 + 0.42 * k], 0.035, wheat, 4)
  for (let i = 0; i < 9; i++) rod(s, deck, [2.76, -0.6 - i * 0.68, 2.98], [2.76, -0.6 - i * 0.68, 3.82], 0.05, oak, 5)
}
const honeyed = hex(0xd98b4a), teal = hex(0x2f9aa0)
function treeSolid(s: Sink): void {
  box(s, at(deck, [0, -0.14, 0]), TREE.half, honeyed)
  box(s, at(deck, [-2.62, 0.6, 1.4]), [0.1, 0.6, 3.2], oak)
  box(s, at(deck, [-1.75, 1.05, -3.1]), [0.95, 1.05, 1.3], oak)
  box(s, turned([TREE.x - 0.8, HIGH + 3, TREE.z - 0.5], 0), [0.7, 3.4, 0.7], oak)
}

/** On the ridge: brackets, the plank, the deck, and what somebody has carried up there to sit in and look at the storm. */
function roof(s: Sink): void {
  const plank = (RIDGE.to - RIDGE.from) / 2
  for (let i = 0; i < 3; i++) box(s, at(ridge, [(i - 1) * 0.02, -0.07, (i - 1) * (plank * 2 / 3)], 0.008 * (i - 1)), [RIDGE.wide, 0.07, plank / 3 - 0.02], [honeyed, wheat, honeyed][i]!, STUFF.wood)
  for (const z of [-3.9, -1.3, 1.3, 3.9]) {
    box(s, at(ridge, [0, -0.2, z]), [RIDGE.wide + 0.08, 0.07, 0.1], oak, STUFF.wood)
    for (const k of sides) rod(s, ridge, [0.55 * k, -0.2, z], [0.62 * k + (k > 0 ? 0.25 : 0), -0.75 - (k > 0 ? 0.35 : 0), z], 0.07, oak, 5)
  }
  for (let i = 0; i < 7; i++) box(s, at(top, [0, -0.08, -TOP.half[2] + (2 * i + 1) * (TOP.half[2] / 7)], 0.01 * Math.sin(i * 4)), [TOP.half[0], 0.08, TOP.half[2] / 7 - 0.02], i % 2 ? wheat : honeyed, STUFF.wood)
  for (const [x, z] of [[2, -2], [2, 2], [0.6, 2], [0.6, -2]] as const) rod(s, top, [x, -0.1, z], [x, -1.1 - x * 0.75, z], 0.11, oak, 6)
  // The arm for the wire at the gable, and a white knob on it.
  rod(s, WORLD, atIn(houseFrame, [RIDGE.x, 6.9, RIDGE.from + 0.2]), [ARM[0], ARM[1] - 0.15, ARM[2]], 0.09, violet, 6)
  rod(s, WORLD, atIn(houseFrame, [RIDGE.x, RIDGE.y - 0.25, RIDGE.from + 0.2]), [ARM[0], ARM[1] - 0.12, ARM[2]], 0.08, violet, 6)
  puff(s, { ...WORLD, o: [ARM[0], ARM[1] - 0.1, ARM[2]] }, [0.16, 0.12, 0.16], white, 8, 1)
}
function roofSolid(s: Sink): void {
  box(s, at(ridge, [0, -0.1, 0]), [RIDGE.wide, 0.1, (RIDGE.to - RIDGE.from) / 2 + 0.1], honeyed)
  box(s, at(top, [0, -0.1, 0]), TOP.half, honeyed)
}

/** What belongs to a small person in a garden: he who rolls onto it is thrown up into the tree. */
interface SpringMe { hit: number; go: readonly [x: number, z: number] | null }
const spring: Actor<SpringMe> = {
  id: 'exit.spring', at: SPRING.at, wakes: 60, seen: 200,
  begin: () => ({ hit: 0, go: null }),
  step(me, s) {
    const r = s.ride, [x, y, z] = SPRING.at
    if (me.go) {
      // On his way up he turns the way he flies, so that he comes down on it with his face to the wire.
      if (s.fall || !r.air || s.tick - me.hit > 200) return void (me.go = null)
      const [gx, gz] = me.go
      const off = Math.atan2(-gz, gx) - r.yaw
      r.yaw += clamp(Math.atan2(Math.sin(off), Math.cos(off)), -0.12, 0.12)
      const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
      Object.assign(r, { v: gx * c - gz * n, side: gx * n + gz * c })
      return
    }
    if (s.fall || s.held || Math.hypot(r.at[0] - x, r.at[2] - z) > SPRING.r - 0.5 || r.at[1] > y + SPRING.high + 0.25 || r.at[1] < y + 0.1) return
    const [to, up] = [SPRING.to, SPRING.to[1] + SPRING.over - r.at[1]]
    const time = Math.sqrt((2 * up) / G) + Math.sqrt((2 * SPRING.over) / G)
    const go = [(to[0] - r.at[0]) / time, (to[2] - r.at[2]) / time] as const
    throwHim(s, [go[0], Math.sqrt(2 * G * up), go[1]], true)
    Object.assign(me, { hit: s.tick, go })
    say(s, 'boing', 3, r.at, 0.9)
  },
  body: () => [{ shape: 'post', f: turned([SPRING.at[0], HIGH + SPRING.high - 0.2, SPRING.at[2]], 0), half: [SPRING.r, 0.2, SPRING.r], floor: 'cloth' }],
  draw(me, s, st) {
    const f = turned([SPRING.at[0], HIGH, SPRING.at[2]], 0.3)
    const u = (st.tick - me.hit) / 60
    const dip = me.hit && u < 1.2 ? Math.sin(u * 22) * 0.3 * Math.exp(-u * 4) : 0
    const { r, high } = SPRING
    lathe(s, at(f, [0, high - 0.06, 0]), [[0, r + 0.12], [0.08, r + 0.16], [0.13, r - 0.02], [0.05, r - 0.16]], blue, 20, 1, 'none')
    // The skin of it, that gives way.
    const ring = (q: number, i: number): V3 => atIn(f, [Math.cos((i / 20) * 6.2832) * q * r, high - 0.02 - dip * (1 - q * q), Math.sin((i / 20) * 6.2832) * q * r])
    for (const [q0, q1] of [[0, 0.3], [0.3, 0.62], [0.62, 0.95]] as const) for (let i = 0; i < 20; i++) s.quad(ring(q0, i), ring(q0, i + 1), ring(q1, i + 1), ring(q1, i), [0, 1, 0], q0 === 0.3 ? white : ink, 0)
    for (let i = 0; i < 6; i++) rod(s, f, [Math.cos(i * 1.047) * (r + 0.05), 0, Math.sin(i * 1.047) * (r + 0.05)], [Math.cos(i * 1.047) * (r + 0.05), high, Math.sin(i * 1.047) * (r + 0.05)], 0.06, metal, 5)
  },
}

// ---- the light he puts on

/** Bulbs on a string along the wire he came on, over the ridge and round the deck: one after the other from the roof back to the tree. */
const STRING: readonly V3[] = (() => {
  const out: V3[] = []
  const run = (a: V3, b: V3, sag: number, n: number) => { for (let i = 0; i < n; i++) out.push(hang(a, b, sag, n)[i]!) }
  const corner = (x: number, z: number): V3 => atIn(top, [x, 2.5, z])
  run(corner(-2.1, 2.1), corner(2.1, 2.1), 0.45, 5)
  run(corner(2.1, 2.1), corner(2.1, -2.1), 0.45, 5)
  run(corner(2.1, -2.1), corner(-2.1, -2.1), 0.45, 5)
  const low = (p: V3): V3 => [p[0], p[1] - 0.5, p[2]]
  run(corner(-2.1, -2.1), low(ARM), 0.7, 9)
  run(low(ARM), low(POLE), 0.8, 10)
  run(low(POLE), low(FROM), 1, 13)
  return out
})()
const POSTS: readonly V3[] = [[-2.1, 0, 2.1], [2.1, 0, 2.1], [2.1, 0, -2.1], [-2.1, 0, -2.1]]
const LAMPS: readonly RGB[] = [[1.5, 0.95, 0.35], [1.4, 0.42, 0.3], [0.6, 1.25, 0.7], [0.5, 0.95, 1.5], [1.5, 0.6, 1.1]]
const DARK = hex(0x5d5470)
function bulbs(s: Sink, t: number, dark = false): void {
  STRING.forEach((p, i) => {
    const on = !dark && t * 22 > i
    const swing = Math.sin((t * 1.7 + i * 0.8) % 6.2832) * 0.03
    puff(s, { ...WORLD, o: [p[0] + swing, p[1] - 0.16, p[2]] }, on ? [0.17, 0.21, 0.17] : [0.12, 0.16, 0.12], on ? LAMPS[i % 5]! : DARK, 6, on ? STUFF.glow : 1, 4)
  })
}
/** The string they hang from is there from the beginning, and all of them are out. */
function cord(s: Sink): void {
  for (const p of POSTS) rod(s, top, p, [p[0], 2.6, p[2]], 0.06, violet, 5)
  for (let i = 1; i < STRING.length; i++) rod(s, WORLD, STRING[i - 1]!, STRING[i]!, 0.022, ink, 3)
}

// ---- all of it

/** The strip lies along what he goes along. */
const WIRE_RIND = (from: number, to: number) => (): readonly V3[] => lineOn(from, to)
function lineOn(from: number, to: number): V3[] {
  const out: V3[] = []
  const l = lineOf3()
  for (let d = from; d <= to; d += 1) out.push(add(onLine(l, d).at, [0, 0.03, 0]))
  return out
}
const RAILING: Rail = { id: RAIL, kind: 'wire', points: WIRE, reach: 1.5, keen: 0.55, both: true, speed: 0.3 }
const lineOf3 = () => railLine(RAILING)

/** How hard the breath of the storm leans on whoever is on the wire: out, and in. */
const BLOWS = { out: 1.9, in: 0.9 }

export function theLine(site: Site): void {
  site.draw(treeHouse, { seen: 300 })
  site.draw(treeSolid, { solid: 'only', floor: 'wood' })
  site.draw((s) => {
    pole(s, poleFrame, POLE[1] - HIGH)
    wire(s, [...WIRE], 0.07)
  }, { seen: 400 })
  site.draw((s) => poleSolid(s, poleFrame, POLE[1] - HIGH), { solid: 'only', floor: 'wood', airy: true })
  site.draw(roof, { seen: 400 })
  site.draw(roofSolid, { solid: 'only', floor: 'wood' })
  site.draw(cord, { seen: 200 })
  site.actor(spring)
  site.rail(RAILING)
  // W alone goes along the plank.
  site.way({ id: 'exit.ridge', pull: 1.6, points: [INTO, atIn(ridge, [0, 0, 0]), atIn(top, [-0.4, 0, -1.2]), atIn(top, [-0.2, 0, 1])] })
  site.air({ id: 'exit.ridge', at: ridge.o, half: [9, 5, 9], blow: (t) => {
    const { flow } = breathAt(t)
    const k = flow > 0 ? 7 * flow : 3 * flow
    return [AWAY[0] * k, 0, AWAY[2] * k]
  } })
  sign(site, 'NO GROWN-UPS', 'card', ...xz(atIn(deck, [-0.7, 0, -3.1])), { yaw: 0, y: TREE.top + 1.55, abs: true, high: 0.2, wide: 1.5, post: 0 })
  const canopy = canopyFrame
  line(site, {
    id: 'exit', voice: 'exit', at: [-203, HIGH, -132], reach: 62,
    pieces: [
      { rooms: [room(at(board, [BILLBOARD.long / 2, 0.4, 0]), [BILLBOARD.long / 2 + 0.3, 1, BILLBOARD.wide / 2 + 0.3])], wide: 0.42, rind: () => onTop(board, [[0.35, 0.9], [5, 1.05], [10, 0.8], [14.5, 0.95], [18.6, 0.9]], 0.02),
        on: () => atIn(canopy, [0, 7, -2]) },
      { rooms: [room(at(canopy, [0, 7.5, 0]), [9.3, 0.9, 6.3])], wide: 0.42, rind: () => onTop(canopy, [[-8.2, 1], [-5, 0.6], [-1.8, -1], [-0.6, -3.2], [-0.4, -5.8]], 7.03), on: (s) => mattress(s) ?? atIn(canopy, [0, 7, -8]) },
      { who: 'family', of: (i) => i < 4 || i === 5, wide: 0.3, rind: (s) => soft(s), on: (s) => (near(s) ? atIn(deck, [0, 0, 0]) : null) },
      { rooms: [room(at(deck, [0, 0.6, 0]), [3, 0.9, 5])], wide: 0.42, rind: () => onTop(deck, [[2.5, -0.6], [1.4, -0.2], [0.55, 1.2], [0.4, 4.5]], 0.02), on: (s) => add(FROM, [0, 0, Math.hypot(s.ride.at[0] - FROM[0], s.ride.at[2] - FROM[2]) > 1.3 ? 0 : 3]) },
      { rail: { id: RAIL, to: HALF }, wide: 0.12, rind: WIRE_RIND(0.4, HALF - 0.6) },
      { rail: { id: RAIL, from: HALF }, wide: 0.12, rind: WIRE_RIND(HALF + 0.6, HALF + 13) },
      { rooms: [room(at(ridge, [0, 0.6, -0.4]), [RIDGE.wide + 0.4, 0.9, (RIDGE.to - RIDGE.from) / 2])], wide: 0.24, rind: () => onTop(ridge, [[0, -4.2], [0, 0], [0, 4.2]], 0.01), on: () => atIn(top, [-0.4, 0, 0]) },
      { rooms: [room(at(top, [0, 0.6, 0.4]), [TOP.half[0] + 0.3, 0.9, TOP.half[2] - 0.1])], wide: 0.42, rind: () => onTop(top, [[-0.4, -2.2], [-0.3, -0.4], [0.2, 0.6]], 0.01) },
    ],
    step(s) {
      const r = s.ride
      if (s.rail?.id !== RAIL || r.kind !== 'wheel') return
      const { flow } = breathAt(s.tick * DT)
      // To his right is where the storm lies on the way to the house, to his left on the way back.
      r.leanV -= (flow > 0 ? BLOWS.out : BLOWS.in) * flow * DT * (s.rail.back ? -1 : 1)
    },
    won,
    after: (s, st, t) => bulbs(s, t),
  })
}
const xz = (p: V3): [number, number] => [p[0], p[2]]
const them = (s: State): FamilyMe | undefined => s.cast.family as FamilyMe | undefined
const mattress = (s: State): V3 | null => {
  const f = them(s)
  return f && f.v < 0.6 ? atIn(frameOf(f), [MATTRESS.x, MATTRESS.top, MATTRESS.z]) : null
}
const soft = (s: State): V3[] | null => {
  const f = them(s)
  return f ? onTop(frameOf(f), [[MATTRESS.x - 1.7, -0.5], [MATTRESS.x - 0.4, -0.15], [MATTRESS.x + 1.5, -0.3]], MATTRESS.top + 0.02) : null
}
/** They are at the tree house, or nearly. */
const near = (s: State): boolean => {
  const f = them(s)
  return !!f && Math.hypot(f.at[0] - STOPS.tree[0], f.at[2] - STOPS.tree[1]) < 6
}

/** Everybody turns to him, and he bows. */
function won(s: State, _w: World, t: number): void {
  if (t === 26) s.act = { kind: 'bow', tick: s.tick }
  if (t === 110 && s.act?.kind === 'bow') s.act = null
  // The storm opens an eye.
  const storm = s.cast.storm as { heard: number } | undefined
  if (t === 20 && storm) storm.heard = s.tick
  const f = them(s)
  if (f && (t === 4 || t === 22 || t === 34)) say(s, 'toots', 2, f.at)
}
