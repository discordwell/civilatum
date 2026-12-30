import { add, along, atIn, box, clamp, dot, hex, len, mix3, mul, sub, tube, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, ink, lathe, line as rod, metal, oak, puff, sides, violet, wheat, white } from '../../../roll/props/kit'
import { line, lineOf, onTop, playing, type LineMe, type Room } from '../../isle/lines'
import { groove } from '../../isle/lines/soft'
import { spring } from '../../isle/lines/spring'
import { say } from '../../ride'
import { sign } from '../../signs'
import { things } from '../../things'
import { wrap } from '../../ride/tuning'
import { STUFF, type Actor, type Beam, type Body, type Eye, type Rail, type Site, type State, type World } from '../../types'
import { lineOf as railLine, onLine as onRail } from '../../ride/rails'
import { BILLBOARD, beside, canopyFrame } from './desert'
import type { FamilyMe } from './family'
import { by, HIGH } from './ground'
import type { Track } from './loop'
import { CANOPY } from './station'
import { hang, pole, poleSolid, wire } from './wires'
import { tell } from './speak'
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
/** The seventh of its pieces. */
const RIDGE_PIECE = 6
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

/** Where they wait for him: beside the canopy, beside the tree house, before the house, where he sees all of them from its roof; and how much nearer they come to what he has to get over to. */
export const STOPS = { canopy: by(49, 5.45), tree: [-230.2, TREE.z - 0.5] as const, house: [-223, -121.4] as const }
const HASTE = 15, WITH_HIM = 8.5, BACKS = { most: 70, fast: 10 }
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
/** He is on the canopy or in the tree, right beside them, and not on their roof. */
export const offThem = (s: State): boolean => [1, 3].includes(lineOf(s, 'exit')?.on ?? -1)
/** He is on the last piece, and everybody looks up at him. */
export const triumphs = (s: State): boolean => !!lineOf(s, 'exit')?.won
/** One hears the tune then, and not them. */
export const onLine = (s: State): boolean => {
  const l = lineOf(s, 'exit')
  return !!l?.got && !l.off
}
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
  return { want: there ? 0 : Math.min(me.on ? WITH_HIM : HASTE, 0.4 + Math.sqrt(4.4 * gap)), off: gap < (me.on ? 24 : 15) || gap > t.long - 9 ? off : 0, there, what }
}

// ---- the roof of the filling station

/** The strip on it ends at its edge, right where they are going to stand. Until they do the rest of it lies there rolled up, higher than the middle of his cheese, and stops whoever comes with W
 * held; then it rolls out, over the gap and onto the mattress. */
const ROLL = { x: -1.3, z: -4.9, rest: 9, half: [1.15, 0.6, 0.55] as V3 }
/** The gravel up there lets nobody go faster; and so much of it he is led round to the strip with W alone. */
const GRAVEL = { most: 4.2, takes: 12, leads: 0.07 }
const ROOF_PIECE = 1
/** They stand beside it and wait. */
const waits = (s: State): boolean => {
  const f = them(s)
  return !!f && Math.abs(f.v) < 0.5 && Math.hypot(f.at[0] - STOPS.canopy[0], f.at[2] - STOPS.canopy[1]) < 2.2
}
interface RollMe { out: number; lies: boolean }
const roll: Actor<RollMe> = {
  id: 'exit.roll', at: canopyFrame.o, wakes: 90,
  begin: () => ({ out: 0, lies: false }),
  step(me, s) {
    const l = lineOf(s, 'exit')
    me.out = clamp(me.out + (waits(s) ? 1 / 40 : -1 / 20))
    me.lies = playing(l) && l!.on <= ROOF_PIECE && l!.got === ROOF_PIECE + 1 && me.out < 0.5
  },
  body: (me) => (me.lies ? [{ shape: 'box', f: at(canopyFrame, [ROLL.x, CANOPY.top + ROLL.half[1], ROLL.z]), half: ROLL.half, floor: 'cloth', gives: true }] : []),
  draw() {},
}
const rolled = (s: State): number => (s.cast['exit.roll'] as RollMe | undefined)?.out ?? 0
/** The strip: over the roof, and as far over to them as it has rolled out. */
function overRoof(s: State): V3[] {
  const y = CANOPY.top + 0.03, out = rolled(s), f = them(s)
  const lies = onTop(canopyFrame, [[-8.2, 0.9], [-5.4, 0.6], [-3, -0.6], [-1.7, -2.4], [ROLL.x, ROLL.z + 0.2]], y)
  if (out < 0.02 || !f) return lies
  const edge = atIn(canopyFrame, [ROLL.x, y, -CANOPY.wide / 2 + 0.06]), over = atIn(frameOf(f), [MATTRESS.x + 0.2, MATTRESS.top + 0.02, MATTRESS.z + 1.3])
  return out < 0.5 ? [...lies, mix3(lies.at(-1)!, edge, out * 2)] : [...lies, edge, mix3(edge, over, out * 2 - 1)]
}
/** With W alone he goes along it: whoever steers goes where he likes. */
function leads(s: State): void {
  const r = s.ride
  if (r.air || s.fall || s.rail) return
  if (r.v > GRAVEL.most) r.v = Math.max(GRAVEL.most, r.v - GRAVEL.takes * DT)
  if (s.input.drive <= 0 || s.input.lean) return
  const z = dot(sub(r.at, canopyFrame.o), canopyFrame.z)
  if (z < ROLL.z - 0.4) return
  const to = atIn(canopyFrame, [ROLL.x, 0, z > -2.2 ? -3.4 : -9])
  r.yaw = wrap(r.yaw + clamp(wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw), -1, 1) * GRAVEL.leads)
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

/** A washing line round the deck, open where he comes over from the car and where the wire begins: whoever runs into it is thrown back. */
const ROPES: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = [[2.66, -4.5, 2.66, -2.5], [2.66, 1.5, 2.66, 4.5], [1.5, 4.55, 2.66, 4.55], [-2.66, 4.55, -0.7, 4.55], [-0.6, -4.55, 2.66, -4.55]]
const ropes: readonly Body[] = ROPES.map(([x0, z0, x1, z1]) => ({
  shape: 'box', floor: 'wood', gives: true, f: at(deck, [(x0 + x1) / 2, 0.85, (z0 + z1) / 2], Math.atan2(z0 - z1, x1 - x0)), half: [Math.hypot(x1 - x0, z1 - z0) / 2 + 0.05, 0.55, 0.07],
}))
function washing(s: Sink): void {
  for (const [x0, z0, x1, z1] of ROPES) {
    for (const [x, z] of [[x0, z0], [x1, z1]] as const) rod(s, deck, [x, -0.1, z], [x, 1.3, z], 0.07, oak, 6)
    for (const y of [0.55, 1.1]) for (let i = 0; i < 4; i++) {
      const p = (u: number): V3 => [x0 + (x1 - x0) * u, y - 0.3 * u * (1 - u), z0 + (z1 - z0) * u]
      rod(s, deck, p(i / 4), p((i + 1) / 4), 0.035, wheat, 4)
    }
  }
}

/** What belongs to a small person in a garden: he who rolls onto it is thrown up into the tree. */
const trampoline = spring({
  id: 'exit.spring', at: SPRING.at, r: SPRING.r, high: SPRING.high, to: SPRING.to, over: SPRING.over, face: -Math.PI / 2, bodies: ropes,
  draw(s, dip) {
    const f = turned(SPRING.at, 0.3), { r, high } = SPRING
    lathe(s, at(f, [0, high - 0.06, 0]), [[0, r + 0.12], [0.08, r + 0.16], [0.13, r - 0.02], [0.05, r - 0.16]], blue, 20, 1, 'none')
    // The skin of it, that gives way.
    const ring = (q: number, i: number): V3 => atIn(f, [Math.cos((i / 20) * 6.2832) * q * r, high - 0.02 - 0.3 * dip * (1 - q * q), Math.sin((i / 20) * 6.2832) * q * r])
    for (const [q0, q1] of [[0, 0.3], [0.3, 0.62], [0.62, 0.95]] as const) for (let i = 0; i < 20; i++) s.quad(ring(q0, i), ring(q0, i + 1), ring(q1, i + 1), ring(q1, i), [0, 1, 0], q0 === 0.3 ? white : ink, 0)
    for (let i = 0; i < 6; i++) rod(s, f, [Math.cos(i * 1.047) * (r + 0.05), 0, Math.sin(i * 1.047) * (r + 0.05)], [Math.cos(i * 1.047) * (r + 0.05), high, Math.sin(i * 1.047) * (r + 0.05)], 0.06, metal, 5)
  },
})

// ---- the light he puts on

/** Bulbs on a string round three sides of the deck, open towards whoever looks, and high enough at the back to ride in under them; and on along the wire he came on: one after the other from
 * the roof back to the tree. */
const POSTS: readonly (readonly [x: number, high: number, z: number])[] = [[-2.1, 2.9, 2.1], [-2.1, 5.3, -2.1], [2.1, 5.3, -2.1], [2.1, 2.9, 2.1]]
const DECK_BULBS = 18
const STRING: readonly V3[] = (() => {
  const out: V3[] = []
  const run = (a: V3, b: V3, sag: number, n: number) => { for (let i = 0; i < n; i++) out.push(hang(a, b, sag, n)[i]!) }
  const corners = POSTS.map(([x, high, z]) => atIn(top, [x, high - 0.1, z])) as [V3, V3, V3, V3]
  for (const i of [0, 1, 2] as const) run(corners[i], corners[i + 1]!, i === 1 ? 0.55 : 0.75, DECK_BULBS / 3)
  const low = (p: V3): V3 => [p[0], p[1] - 0.5, p[2]]
  run(corners[1], low(ARM), 0.5, 9)
  run(low(ARM), low(POLE), 0.8, 10)
  run(low(POLE), low(FROM), 1, 13)
  return out
})()
/** Where one string ends and the next begins somewhere else. */
const BREAK = DECK_BULBS
const LAMPS: readonly RGB[] = [[1, 0.55, 0.1], [1, 0.13, 0.08], [0.2, 0.85, 0.24], [0.14, 0.42, 1], [1, 0.2, 0.62]]
const DARK = hex(0x5d5470)
/** Its glass from the foot to the cap: how deep it hangs, how thick it is, how bright it is there, and how white. The light sits low in it. */
const GLASS: readonly (readonly [y: number, r: number, k: number, white: number])[] = [[-0.56, 0.008, 1.05, 0.2], [-0.545, 0.06, 1.15, 0.3], [-0.51, 0.115, 1.4, 0.5], [-0.455, 0.16, 1.6, 0.66], [-0.39, 0.187, 1.45, 0.5], [-0.32, 0.187, 1.15, 0.2],
  [-0.25, 0.163, 0.92, 0], [-0.17, 0.115, 0.7, 0], [-0.09, 0.07, 0.4, 0]]
/** A bulb of coloured glass that hangs from its cap; `on` 0 to 1. */
function bulb(s: Sink, [x, y, z]: V3, c: RGB, on: number, segs: number): void {
  lathe(s, { ...WORLD, o: [x, y, z] }, [[-0.1, 0.075], [0.02, 0.06]], ink, 7, 1, 'both')
  const lit = on > 0.02, rows = segs > 8 ? GLASS : GLASS.filter((_, i) => i % 2 === 0)
  const tint = rows.map(([, , k, white_]): RGB => (lit ? mul(mix3(c, [1, 0.95, 0.82], white_), k * on) : DARK))
  s.room((rows.length - 1) * segs * 6)
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < segs; k++) for (const [j, a] of [[i - 1, k], [i - 1, k + 1], [i, k + 1], [i - 1, k], [i, k + 1], [i, k]] as const) {
    const [high, r] = rows[j]!, w = (a / segs) * 6.2832, [cos, sin] = [Math.cos(w), Math.sin(w)]
    s.corner(x + cos * r, y + high, z + sin * r, cos * 0.8, (high + 0.38) * 3, sin * 0.8, tint[j]!, lit ? STUFF.glow : STUFF.gloss)
  }
}
function bulbs(s: Sink, t: number): void {
  STRING.forEach((p, i) => {
    const since = t * 22 - i, own = LAMPS[i % 5]!
    // It comes on with a flash; and then each of them is a little brighter or darker than the next, as such ones are.
    const on = since < 0 ? 0 : (0.86 + 0.14 * Math.sin(t * 2.3 + i * 2.1)) * (1 + 0.7 * Math.max(0, 1 - since / 9))
    bulb(s, [p[0] + Math.sin(t * 1.7 + i * 0.8) * 0.03, p[1], p[2]], own, on, i < DECK_BULBS + 9 ? 12 : 7)
  })
}
/** What they throw on the planks: from under the deck, so that it is a warm floor he stands on and not a lamp in his face. */
const SHINE: readonly Beam[] = [[-3.4, -2.6, 0.6], [3.2, -3, 2.2]].map(([x, z, way]) => {
  const o = atIn(top, [x!, -1.5, z!]), to = atIn(top, [x! + Math.cos(way!), -1.5, z! + Math.sin(way!)])
  return { at: o, way: [to[0] - o[0], to[2] - o[2]], reach: 8 }
})
/** The string they hang from is there from the beginning, and all of them are out. */
function cord(s: Sink): void {
  for (const [x, high, z] of POSTS) {
    rod(s, top, [x, 0, z], [x, high, z], 0.06, violet, 7)
    puff(s, at(top, [x, high + 0.04, z]), [0.1, 0.1, 0.1], white, 8, 1)
  }
  for (let i = 1; i < STRING.length; i++) if (i !== BREAK) rod(s, WORLD, STRING[i - 1]!, STRING[i]!, 0.022, ink, 3)
  const [x, high, z] = POSTS[3]!
  rod(s, WORLD, STRING[DECK_BULBS - 1]!, atIn(top, [x, high - 0.1, z]), 0.022, ink, 3)
}

// ---- where one looks from

/** From so far beside him, at a point beside him, both in the axes of the map: he goes away from whoever looks, and one sees where to. */
const from = (off: V3, aim: V3, wide = 0.9) => (s: State): Eye => {
  const o = s.ride.at
  return { at: add(o, off), aim: add(o, aim), up: [0, 1, 0], wide, on: add(o, [0, 1.8, 0]) }
}
/** In the axes of the canopy: along the road, away from it, and up. */
const across = (x: number, z: number, y: number): V3 => sub(atIn(canopyFrame, [x, y, z]), canopyFrame.o)
/** From before the house: all of it behind him; and where all of them are who look up at him then. */
const FRONT = atIn(houseFrame, [3.6, 12.1, 13.2]), CROWD = atIn(houseFrame, [15, 9, -34])
const EYES = {
  /** Over the filling station's roof to the road, on which they come. */
  canopy: from(across(-6.4, 8.6, 4.9), across(2.6, -4, 0.9)),
  /** They stand beside the tree, and he goes over onto the deck and away along the wire: one eye for all of it, between the tree and the tower of their luggage, so that neither comes before him. */
  tree: (s: State): Eye => {
    const [x, y, z] = s.ride.at
    return { at: [TREE.x + 1.8, y + 4.8, z - 8.8], aim: [x - 0.8, y + 0.7, z + 4], up: [0, 1, 0], wide: 0.9, on: [x, y + 1.8, z] }
  },
  wire: from([5.4, 3.1, -8.4], [-0.9, 0.9, 6.4]),
  ridge: from([4.6, 4.2, -8.4], [0.6, 0.6, 5]),
  /** All of it behind him: the lights, the tree, the storm that looks. */
  top: (s: State): Eye => ({ at: FRONT, aim: atIn(houseFrame, [4.7, 11.1, 0.6]), up: [0, 1, 0], wide: 0.86, on: add(s.ride.at, [0, 1.8, 0]) }),
}

// ---- all of it

/** The strip lies along what he goes along. */
const WIRE_RIND = (from: number, to: number) => (): readonly V3[] => lineOn(from, to)
function lineOn(from: number, to: number): V3[] {
  const out: V3[] = []
  const l = lineOf3()
  for (let d = from; d <= to; d += 1) out.push(add(onRail(l, d).at, [0, 0.03, 0]))
  return out
}
const RAILING: Rail = { id: RAIL, kind: 'wire', points: WIRE, reach: 1.5, keen: 0.56, both: true, speed: 0.3 }
const lineOf3 = () => railLine(RAILING)

/** How hard the breath of the storm leans on whoever is on the wire: out, and in; and how much of it there is beyond the pole. */
const BLOWS = { out: 2.4, in: 1.25, far: 0.85 }

export function theLine(site: Site): void {
  site.draw(treeHouse, { seen: 300 })
  site.draw(washing, { seen: 160 })
  site.draw(treeSolid, { solid: 'only', floor: 'wood' })
  site.draw((s) => {
    pole(s, poleFrame, POLE[1] - HIGH)
    wire(s, [...WIRE], 0.07)
  }, { seen: 400 })
  site.draw((s) => poleSolid(s, poleFrame, POLE[1] - HIGH), { solid: 'only', floor: 'wood', airy: true })
  site.draw(roof, { seen: 400 })
  site.draw(roofSolid, { solid: 'only', floor: 'wood' })
  site.draw(cord, { seen: 200 })
  // Somebody has carried it up here to look at the storm.
  const chair = atIn(top, [1.35, 0, -1.2])
  site.put({ ...things.armchair, id: 'chair on the roof', solid: undefined }, chair[0], chair[2], { y: chair[1], abs: true, yaw: Math.atan2(chair[2] + 148, -260 - chair[0]) })
  site.actor(trampoline)
  site.actor(roll)
  site.rail(RAILING)
  // W alone goes along the plank.
  site.way({ id: 'exit.ridge', pull: 2, points: [INTO, atIn(ridge, [0, 0, 0]), atIn(top, [-0.4, 0, -1.2]), atIn(top, [-0.2, 0, 1])] })
  site.air({ id: 'exit.ridge', at: ridge.o, half: [9, 5, 9], blow: (t) => {
    const { flow } = breathAt(t)
    const k = flow > 0 ? 5 * flow : 2.5 * flow
    return [AWAY[0] * k, 0, AWAY[2] * k]
  } })
  sign(site, 'NO GROWN-UPS', 'card', ...xz(atIn(deck, [-0.7, 0, -3.1])), { yaw: 0, y: TREE.top + 1.55, abs: true, high: 0.2, wide: 1.5, post: 0 })
  const canopy = canopyFrame
  line(site, {
    id: 'exit', voice: 'exit', at: [-203, HIGH, -132], reach: 62, crowd: CROWD, faces: FRONT,
    pieces: [
      { rooms: [room(at(board, [BILLBOARD.long / 2, 0.4, 0]), [BILLBOARD.long / 2 + 0.3, 1, BILLBOARD.wide / 2 + 0.3])], wide: 0.42, rind: () => onTop(board, [[0.35, 0.9], [5, 1.05], [10, 0.8], [14.5, 0.95], [18.6, 0.9]], 0.02),
        on: () => atIn(canopy, [0, 7, -2]) },
      { rooms: [room(at(canopy, [0, 7.5, 0]), [9.3, 0.9, 6.3])], wide: 0.42, rind: overRoof, roll: (s) => ROLL.rest * (1 - rolled(s)), on: (s) => mattress(s) ?? atIn(canopy, [ROLL.x, 7, -8]), eye: (s) => (s.rail || s.ride.at[1] < HIGH + 6 ? null : EYES.canopy(s)) },
      { who: 'family', of: (i) => i < 4 || i === 5, wide: 0.3, rind: (s) => soft(s), on: (s) => (near(s) ? atIn(deck, [0, 0, 0]) : null), eye: (s) => (near(s) ? EYES.tree(s) : null) },
      { rooms: [room(at(deck, [0, 0.6, 0]), [3, 0.9, 5])], wide: 0.42, rind: () => onTop(deck, [[2.5, -0.6], [1.4, -0.2], [0.55, 1.2], [0.4, 4.5]], 0.02), on: (s) => add(FROM, [0, 0, Math.hypot(s.ride.at[0] - FROM[0], s.ride.at[2] - FROM[2]) > 1.3 ? 0 : 3]), eye: EYES.tree },
      { rail: { id: RAIL, to: HALF }, wide: 0.12, rind: WIRE_RIND(0.4, HALF - 0.6), eye: EYES.wire },
      { rail: { id: RAIL, from: HALF }, wide: 0.12, rind: WIRE_RIND(HALF + 0.6, HALF + 13), eye: EYES.wire },
      { rooms: [room(at(ridge, [0, 0.6, -0.4]), [RIDGE.wide + 0.4, 0.9, (RIDGE.to - RIDGE.from) / 2])], wide: 0.24, rind: () => onTop(ridge, [[0, -4.2], [0, 0], [0, 4.2]], 0.01), on: () => atIn(top, [-0.4, 0, 0]), eye: EYES.ridge },
      { rooms: [room(at(top, [0, 0.6, 0.4]), [TOP.half[0] + 0.3, 0.9, TOP.half[2] - 0.1])], wide: 0.42, rind: () => onTop(top, [[-0.4, -2.2], [-0.3, -0.4], [0.2, 0.6]], 0.01), eye: EYES.top },
    ],
    step(s, _w, me) {
      const r = s.ride
      // Somebody has carried a chair along the plank, and has worn a groove into it.
      if (me.on === ROOF_PIECE) leads(s)
      if (me.on === RIDGE_PIECE && !r.air && !s.fall && s.input.drive) groove(s, ridge.x, (r.at[0] - ridge.o[0]) * ridge.x[0] + (r.at[2] - ridge.o[2]) * ridge.x[2], 0.6)
      if (s.rail?.id !== RAIL || r.kind !== 'wheel') return
      const { flow } = breathAt(s.tick * DT)
      // To his right is where the storm lies on the way to the house, to his left on the way back.
      const far = s.rail.along > HALF ? BLOWS.far : 1
      r.leanV -= (flow > 0 ? BLOWS.out : BLOWS.in) * far * flow * DT * (s.rail.back ? -1 : 1)
    },
    draw: (sink, s) => breath(sink, s),
    won,
    after: (s, _st, t) => bulbs(s, t),
    shines: () => SHINE,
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

/** What the storm breathes over the wire: scraps of the paper everything stands on, and one sees them come a moment before it pushes. */
const SCRAPS = 26, SOON = 0.3
function breath(s: Sink, st: State): void {
  const on = st.rail?.id === RAIL ? st.ride.at : null
  if (!on && (lineOf(st, 'exit')?.on ?? -1) !== 6) return
  const o = st.ride.at, t = st.tick * DT
  const { flow } = breathAt(t + SOON)
  const much = Math.abs(flow)
  if (much < 0.06) return
  const way = Math.sign(flow)
  for (let i = 0; i < SCRAPS; i++) {
    // Each has its own height and its own place along the wire, and goes across it.
    const a = ((i * 0.618) % 1), b = ((i * 0.377) % 1), u = (((t * (0.85 + 0.4 * b) + a * 7) % 1) + 1) % 1
    const across = (u - 0.5) * 15 * way, along = (b - 0.42) * 17, up = -0.8 + 4.4 * a + 0.5 * Math.sin(u * 6 + i)
    const p = add(o, [across, up, along])
    const big = Math.min(1, u * 6, (1 - u) * 6) * much
    if (i % 3 === 0) box(s, turned(p, 0.12 * Math.sin(i), 0, 0.06 * way), [0.85 * big, 0.012, 0.012], white, STUFF.flat)
    else box(s, turned(p, t * 5 + i, t * 7 + i * 2, t * 4), [0.17 * big, 0.008, 0.13 * big], i % 2 ? white : hex(0xe3ddf0), STUFF.paper)
  }
}
/** Everybody turns to him: the family that has driven all this way beside him, and the storm its whole face (sleeper.ts). */
function won(s: State, _w: World, t: number): void {
  const f = them(s)
  if (t === 14) say(s, 'storm-looks', 3, atIn(houseFrame, [14, 14, -40]), 1)
  if (!f) return
  if (t === 4 || t === 22 || t === 34) say(s, 'toots', 2, f.at)
  if (t === 60) f.kid = tell('kid', null, s, f.at, 'AGAIN.', true)
}
