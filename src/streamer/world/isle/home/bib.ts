import { box, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, line, white } from '../../../roll/props/kit'
import { write } from '../../signs'
import { kraft } from '../../things/packing'
import { STUFF, type State } from '../../types'

// His number in the race (race.ts), and who has it for him. By itself, for he wears it wherever he goes: whoever draws him need not have the race as well.

export const YOUNG = 'rally.young'
/** `on`: they are with him and not behind their mother; `worn`: the tick at which he got the number, 0 without one; `path`: where he went, a point every so often. */
export interface Young { on: boolean; all: { at: [number, number, number]; yaw: number; step: number }[]; worn: number; path: [number, number, number][] }
export const youngOf = (s: State): Young | undefined => s.cast[YOUNG] as Young | undefined

/** A piece of a box with a 2 on it, in marker: the frame's z to whoever reads. */
export function number(s: Sink, f: Frame, k: number): void {
  block(s, f, [k, k * 0.92, 0.03], kraft, 0.02, STUFF.card)
  box(s, at(f, [0, 0, 0.032]), [k * 0.88, k * 0.8, 0.004], white, STUFF.paper)
  write(s, at(f, [0, 0, 0.042]), '2', { high: k * 1.25, fat: 0.95, seed: 2 })
}
/** On his back, on two strings: `body` is his chest, looking along +x. */
export function bib(s: Sink, st: State, body: Frame): void {
  const worn = youngOf(st)?.worn
  if (!worn) return
  const k = Math.min(1, (st.tick - worn) / 12), pops = k * (1 + 0.35 * Math.sin(k * Math.PI))
  const g = at(body, [-0.5, 0.1, 0], -Math.PI / 2, -0.12 + 0.05 * Math.sin(st.tick * 0.2))
  number(s, { ...g, x: scaled(g.x, pops), y: scaled(g.y, pops), z: scaled(g.z, pops) }, 0.46)
  for (const z of [-0.28, 0.28]) line(s, body, [-0.44, 0.42, z], [0.1, 0.5, z * 0.8], 0.022, white, 4)
}
const scaled = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
