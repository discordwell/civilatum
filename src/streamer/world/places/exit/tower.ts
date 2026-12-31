import { atIn, dot, FLOATS, stamp, sub, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, line } from '../../../roll/props/kit'
import { say } from '../../ride'
import type { State } from '../../types'
import { THINGS, thing, type ThingId } from './luggage'

// What the family's wagon has on its roof, and how it leans. In the wagon's frame: x ahead, z to the right; heights over the road.

/** What of the wagon it is about: how far the tower leans to its right, the tick at which he landed on the mattress, and those at which a suitcase began to slide. */
export interface Leans { lean: number; landed: number; lost?: readonly number[] }

export const frameOf = (me: { at: V3; yaw: number; pitch: number; roll: number }): Frame => turned(me.at, me.yaw, me.roll, me.pitch)
/** Where a point is in it. */
export function inCar(me: { at: V3; yaw: number }, p: V3): V3 {
  const [x, y, z] = [p[0] - me.at[0], p[1] - me.at[1], p[2] - me.at[2]]
  const [cy, sy] = [Math.cos(me.yaw), Math.sin(me.yaw)]
  return [x * cy - z * sy, y, x * sy + z * cy]
}

/** And where it is for what lies up there: in a bend the whole wagon leans, and the mattress is a metre and a half farther out than its wheels say. */
export function onTop({ o, x, y, z }: Frame, p: V3): V3 {
  const d = sub(p, o)
  return [dot(d, x), dot(d, y), dot(d, z)]
}

/** The mattress lies on the rack; the rest are three steps up and round, each a jump of 1.1 m. */
const RACK = 6.28
export const MATTRESS = { x: -1.55, z: -0.15, top: RACK + 1.02 }
/** A thing in a pile: `flat` lies on its back. */
type Laid = readonly [id: ThingId, yaw: number, dx: number, dz: number, flat?: true]
export interface Pile {
  x: number
  z: number
  from: number
  /** Layer on layer from the bottom; in one layer they stand side by side. */
  things: readonly (readonly Laid[])[]
  /** Half of the board its top makes, and how high that is. */
  half: readonly [number, number]
  top: number
}
/** So thick is a suitcase that lies. */
const FLAT = 0.73
const highOf = (layer: readonly Laid[]): number => Math.max(...layer.map(([id, , , , flat]) => (flat ? FLAT : THINGS[id].size[1])))
const topped = (p: Omit<Pile, 'top'>): Pile => ({ ...p, top: p.from + p.things.reduce((sum, layer) => sum + highOf(layer), 0) })
const TURN = Math.PI / 2
export const PILES: readonly Pile[] = [
  topped({ x: 1.55, z: -0.2, from: RACK - 0.1, half: [1.05, 1.2], things: [[['dogcrate', TURN + 0.03, 0, 0]], [['suitcase', 0.04, 0, -0.56, true], ['suitcase', Math.PI - 0.05, 0.05, 0.56, true]]] }),
  topped({ x: -0.75, z: -2, from: RACK - 0.1, half: [1.15, 0.72], things: [[['water', 0, 0, 0]], [['tv', 0.03, 0, 0]], [['suitcase', -0.06, 0, 0, true]]] }),
  topped({ x: -3.35, z: -1.05, from: RACK, half: [1.05, 0.72], things: [[['dogcrate', 0.08, 0, 0]], [['snacks', -0.05, 0, 0]], [['water', 0.1, 0.05, 0]], [['suitcase', 0.03, 0, 0, true]]] }),
]
export const TOP = PILES[2]!
/** The two suitcases on the dog's crate come loose while they drive with him, one after the other: over the mattress, off at the back and onto the road. So long is one on the mattress, in ticks; and there it
 * is in the wagon's frame `t` ticks after it began, or gone. */
const SLIDE = { long: 58, z: 0.4, from: 1.35, to: -4.1, lies: 150 }
export function slidAt(k: number, t: number): { at: V3; turn: number; tips: number } | null {
  if (t < 0 || t > SLIDE.lies) return null
  const u = Math.min(1, t / SLIDE.long), high = PILES[0]!.top - FLAT
  const x = SLIDE.from + (SLIDE.to - SLIDE.from) * u ** 1.6, z = (k ? -0.56 : 0.56) + (SLIDE.z - (k ? -0.56 : 0.56)) * Math.min(1, u * 3)
  if (u < 1) return { at: [x, x > 0.6 ? high : Math.max(MATTRESS.top, high - (0.6 - x) * 0.9), z], turn: 0.5 * u * (k ? -1 : 1), tips: 0 }
  // Off it goes, comes down on the road and tumbles after them for a while.
  const s = (t - SLIDE.long) / 60, falls = 0.98, y = s < falls ? MATTRESS.top + 0.4 * s - 7.8 * s * s : 0.9 * Math.abs(Math.sin((s - falls) * 9)) * Math.exp(-(s - falls) * 4)
  return { at: [x - 8.5 * s, Math.max(0.1, y), z + (k ? -0.8 : 0.8) * s], turn: 0.5 * (k ? -1 : 1) + s, tips: 5.4 * Math.min(s, 1.25) }
}
/** So high over the mattress one has to be when it comes. */
export const SLIDES_HIGH = 0.5
/** Where the glasses on their suitcase lie, in the frame of the wagon's first body, which is the highest of the three. */
export const GLASSES: V3 = [0, (TOP.top - TOP.from) / 2, 0]

/** A thing on the roof leans with the tower: round the rack, and the higher the more. */
export function leant(f: Frame, me: Leans, x: number, y: number, z: number, yaw = 0): Frame {
  const high = Math.max(0, y - RACK)
  const bend = me.lean * (0.35 + high * 0.13)
  return tilted(f, [x, y, z + Math.sin(bend) * high * 0.75], yaw, bend)
}
/** Turned about the car's long axis by `bend`, its top to the right. */
export function tilted(f: Frame, o: V3, yaw: number, bend: number): Frame {
  const g = at(f, o, 0, bend)
  return yaw ? at(g, [0, 0, 0], yaw) : g
}

export function load(s: Sink, f: Frame, me: Leans, st: State): void {
  const squash = Math.max(0, 1 - (st.tick - me.landed) / 26) * (me.landed ? 1 : 0)
  stampThing(s, 'mattress', tilted(f, [MATTRESS.x, RACK - 0.04, MATTRESS.z], 0, me.lean * 0.35), 0.9 * squash * Math.abs(Math.cos((st.tick - me.landed) * 0.28)))
  me.lost?.forEach((tick, k) => {
    const it = slidAt(k, st.tick - tick)
    if (it) stampThing(s, 'suitcase', at(at(at(f, it.at, it.turn), [0, FLAT / 2, 0], 0, 0, it.tips), [0, 0, 0.56], 0, -Math.PI / 2))
  })
  for (const p of PILES) {
    let y = p.from
    for (const [i, layer] of p.things.entries()) {
      for (const [k, [id, yaw, dx, dz, flat]] of layer.entries()) {
        // The nearer of the two goes first.
        if (p === PILES[0] && i === 1 && me.lost?.[1 - k] !== undefined) continue
        const g = leant(f, me, p.x + dx, y, p.z + dz, yaw)
        stampThing(s, id, flat ? at(g, [0, FLAT / 2, 0.56], 0, -Math.PI / 2) : g)
      }
      y += highOf(layer)
    }
  }
  // Straps over all of it, drawn tight by nobody.
  for (const [x, z, y] of [[1.75, -1.1, 8.4], [-3.4, -1.9, 10.2]] as const) {
    const top = leant(f, me, x, y, z).o
    line(s, turned([0, 0, 0], 0), atIn(f, [x, 5.9, -1.95]), top, 0.035, ink, 4)
  }
}
const stampThing = (s: Sink, id: ThingId, f: Frame, on?: number): void => {
  const from = s.n
  stamp(s, thing(id, on), f)
  if (id !== 'suitcase') return
  // Old leather up there, and not the red of a fire engine: five of them on one roof were louder than he is (2026-12-31).
  for (let i = from; i < s.n; i += FLOATS) if (s.data[i + 6]! > 0.7 && s.data[i + 7]! < 0.45) s.data.set([s.data[i + 6]! * 0.62, s.data[i + 7]! * 0.9 + 0.04, s.data[i + 8]! * 0.7], i + 6)
}

/** Whoever has got in among the suitcases of a pile (they lean, they brake) is thrown out at the top, towards the mattress: nothing there pushes him to a side. */
export function unpacked(me: Parameters<typeof frameOf>[0], s: State): void {
  const [x, y, z] = inCar(me, s.ride.at)
  const p = !s.fall && PILES.find(({ x: a, z: b, from, top, half }) => Math.abs(x - a) < half[0] - 0.3 && Math.abs(z - b) < half[1] - 0.25 && y > from - 0.4 && y < top - 0.6)
  if (!p) return
  const r = s.ride, f = frameOf(me)
  const to = (MATTRESS.x - p.x) > 0 ? 1 : -1, [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  Object.assign(r, { at: atIn(f, [p.x, p.top + 0.2, p.z]), vy: 5.5, air: 1, v: (f.x[0] * c - f.x[2] * n) * to * 2.4, side: (f.x[0] * n + f.x[2] * c) * to * 2.4 })
  say(s, 'pop', 2, r.at)
}
