import { atIn, box, clamp, hex, mix3, smooth, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, honey, ink, lathe, line as rod, oak, puff, sides, white } from '../../../roll/props/kit'
import { lineOf } from '../../isle/lines'
import { type Prop, STUFF, type Actor, type Rail } from '../../types'
import { at } from './bake'
import { HATS, peg } from './pegs'
import { canvas } from './town'
import { words } from './words'

// The water tower at the end of the line of this place (line.ts): a lift for one up its side, and on its lid a wind wheel that has stood still for years.

const DT = 1 / 60
/** It stands with its feet in the river, between the town and the bridge of the ring road. In its own frame x is the way he comes. */
export const TOWER = { at: [-181.9, 0, 57.4] as V3, yaw: 0.04, deck: 0.62, top: 11.2, tank: 3.1 }
export const towerFrame: Frame = turned(TOWER.at, TOWER.yaw)
/** So far from its middle that he and his cheese go up beside the tank, and not through it. */
const LIFT_X = -4.5
/** The number of its lid among the pieces of the line. */
const LAST = 8
/** Up its near side goes a bucket for one. */
export const LIFT: Rail = { id: 'trail.lift', kind: 'lift', points: [[LIFT_X, TOWER.deck, 0], [LIFT_X, TOWER.deck + 3, 0], [LIFT_X, TOWER.top - 1.5, 0], [LIFT_X + 0.5, TOWER.top - 0.1, 0], [LIFT_X + 1.6, TOWER.top + 0.12, 0]].map((p) => atIn(towerFrame, p as unknown as V3)), reach: 1.6, push: 4.4, speed: 0.2 }
const PAD = { x: LIFT_X - 0.3, half: [1.7, 0.12, 1.9] as V3 }
export const pad = at(towerFrame, [PAD.x, TOWER.deck, 0])
/** Boards behind the bucket: whoever comes too fast does not roll on under the tank and into the river. */
const STOP = { x: PAD.half[0] + 0.02, high: 1.25 }
export const rim = at(towerFrame, [0, TOWER.top, 0])
export const RIM = 3.1

/** What it stands on: a thing of its own, that goes thin before him. Whoever lay in the river among these struts was not to be seen for four seconds (a stranger, 2026-12-31). */
export const struts: Prop = {
  id: 'trail.struts', seen: 600,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    const legs: readonly V3[] = [[-2.3, 0, -2.3], [2.3, 0, -2.3], [2.3, 0, 2.3], [-2.3, 0, 2.3]]
    for (const [x, , z] of legs) rod(s, f, [x * 1.35, -3.4, z * 1.35], [x * 0.9, 7.2, z * 0.9], 0.2, oak, 7)
    for (let i = 0; i < 4; i++) for (const [y0, y1] of [[1.2, 4], [4.2, 6.9]] as const) {
      const [a, b] = [legs[i]!, legs[(i + 1) % 4]!]
      const k = (y: number) => 1.35 - (0.45 * (y + 3.4)) / 10.6
      rod(s, f, [a[0] * k(y0), y0, a[2] * k(y0)], [b[0] * k(y1), y1, b[2] * k(y1)], 0.08, oak, 5)
      rod(s, f, [b[0] * k(y0), y0, b[2] * k(y0)], [a[0] * k(y1), y1, a[2] * k(y1)], 0.08, oak, 5)
    }
  },
}
export function waterTower(s: Sink): void {
  const f = towerFrame, tin = hex(0xc9a37a)
  for (const z of [-1.7, -0.6, 0.6, 1.7]) box(s, at(f, [0, 7.2, z]), [2.7, 0.16, 0.16], oak, STUFF.wood)
  // The tank: staves and three hoops, and a lid of boards one can stand on.
  const staves = 22
  for (let i = 0; i < staves; i++) {
    const g = at(f, [0, 0, 0], (i / staves) * 6.2832)
    box(s, at(g, [TOWER.tank - 0.18, 9.15, 0]), [0.1, 1.85, 0.43], mix3(tin, i % 2 ? oak : honey, i % 3 ? 0.18 : 0.34), STUFF.matt)
  }
  for (const y of [7.8, 9.2, 10.6]) lathe(s, at(f, [0, y, 0]), [[0, TOWER.tank], [0.16, TOWER.tank]], hex(0x4a5570), 22, 1, 'none')
  for (let i = 0; i < 7; i++) {
    const z = -RIM + ((i + 0.5) * 2 * RIM) / 7
    box(s, at(f, [0, TOWER.top - 0.09, z]), [Math.sqrt(Math.max(0.6, RIM * RIM - z * z)) + 0.25, 0.09, RIM / 7 - 0.02], mix3(honey, canvas, (i * 3) % 5 / 9), STUFF.wood)
  }
  // The deck he comes to, and the arm the bucket hangs from.
  for (let i = 0; i < 5; i++) box(s, at(pad, [-PAD.half[0] + ((i + 0.5) * 2 * PAD.half[0]) / 5, -0.09, 0]), [PAD.half[0] / 5 - 0.02, 0.09, PAD.half[2]], i % 2 ? honey : mix3(honey, canvas, 0.3), STUFF.wood)
  for (const z of sides) rod(s, pad, [-1.3, -0.1, 1.5 * z], [-1.3, -3.6, 1.6 * z], 0.14, oak, 6)
  for (const z of [-1, 0, 1]) rod(s, pad, [STOP.x + 0.12, -0.2, 1.7 * z], [STOP.x + 0.12, STOP.high + 0.12, 1.7 * z], 0.09, oak, 6)
  for (const [y, tilt] of [[0.4, 0.02], [1.02, -0.025]] as const) box(s, at(pad, [STOP.x, y, 0], 0, tilt), [0.06, 0.2, PAD.half[2]], mix3(honey, canvas, y * 0.3), STUFF.wood)
  rod(s, f, [-1.2, TOWER.top, 2.5], [-1.2, TOWER.top + 4.4, 2.5], 0.12, oak, 6)
  rod(s, f, [-1.2, TOWER.top + 4.2, 2.5], [LIFT_X, TOWER.top + 4.5, 0.9], 0.1, oak, 6)
  // Its name, where one reads it from the hill and from the street.
  for (const a of [-2.4, 0.2, -1.2]) {
    const g = at(f, [0, 9.2, 0], a)
    box(s, at(g, [TOWER.tank + 0.03, 0, 0]), [0.06, 0.62, 1.75], canvas, STUFF.matt)
    words(s, at(at(g, [TOWER.tank + 0.11, 0, 0]), [0, 0, 0], Math.PI / 2), 'WATER', { high: 0.95, colour: ink, wide: 3.1 })
  }
  // The mast of the wheel.
  const m = at(f, [1.9, TOWER.top, -1.5])
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0, 0.6]] as const) rod(s, m, [x, 0, z], [0, 4.6, 0], 0.07, oak, 5)
}
export function towerSolid(s: Sink): void {
  box(s, at(towerFrame, [0, TOWER.top - 0.1, 0]), [RIM, 0.1, 2.5], white)
  box(s, at(towerFrame, [0, TOWER.top - 0.1, 0]), [2.4, 0.1, RIM], white)
  box(s, at(towerFrame, [0, 9.1, 0]), [2.3, 1.7, 2.3], white)
  box(s, at(pad, [0, -0.12, 0]), PAD.half, white)
  box(s, at(pad, [STOP.x, STOP.high / 2, 0]), [0.08, STOP.high / 2, PAD.half[2]], white)
}
/** The wind wheel with its vane; it has stood still for as long as anybody can remember. */
function vane(s: Sink, turn: number, flag: number, t: number): void {
  const m = at(towerFrame, [1.9, TOWER.top + 4.6, -1.5], 0.9)
  rod(s, m, [-1.9, 0, 0], [0.7, 0, 0], 0.08, oak, 5)
  box(s, at(m, [-2.2, 0.05, 0]), [0.55, 0.42, 0.03], hex(0xb5432f), 0)
  const hub = at(m, [0.72, 0, 0], 0, turn)
  puff(s, hub, [0.2, 0.2, 0.2], gold, 8, 1)
  const n = 12
  for (let i = 0; i < n; i++) {
    const g = at(hub, [0, 0, 0], 0, (i / n) * 6.2832)
    const p = (y: number, z: number, x: number): V3 => atIn(g, [x, y, z])
    s.quad(p(0.35, -0.08, 0), p(0.35, 0.1, 0.06), p(1.75, 0.36, 0.16), p(1.75, -0.2, -0.02), g.x, i % 3 ? canvas : hex(0xd8302a), 0)
    s.quad(p(0.35, 0.1, 0.055), p(0.35, -0.08, -0.005), p(1.75, -0.2, -0.025), p(1.75, 0.36, 0.155), [-g.x[0], -g.x[1], -g.x[2]], i % 3 ? canvas : hex(0xd8302a), 0)
  }
  if (flag < 0.02) return
  // A long red rag on the mast, as long as the street is wide.
  const wave = (u: number): V3 => atIn(m, [-0.1 - u * 5.4 * flag, 1.5 - 0.5 * u * u + 0.24 * u * Math.sin(u * 7 - t * 5), 0.4 * u * Math.sin(u * 5 - t * 4)])
  rod(s, m, [0, 0, 0], [0, 2.1, 0], 0.05, oak, 5)
  for (let i = 0; i < 9; i++) {
    const [a, b] = [wave(i / 9), wave((i + 1) / 9)]
    const w = (k: number): number => 0.55 * (1 - 0.75 * (k / 9))
    const up = (p: V3, k: number): V3 => [p[0], p[1] + k, p[2]]
    const c: RGB = i % 2 ? hex(0xd8302a) : hex(0xf2c14a)
    const nrm = unit([-(b[2] - a[2]), 0, b[0] - a[0]])
    s.quad(up(a, -w(i)), up(b, -w(i + 1)), up(b, w(i + 1)), up(a, w(i)), nrm, c, STUFF.cloth)
    s.quad(up(a, w(i)), up(b, w(i + 1)), up(b, -w(i + 1)), up(a, -w(i)), [-nrm[0], 0, -nrm[2]], c, STUFF.cloth)
  }
}
/** What stands on the tower and moves: the wheel; the bucket on its rope, that is where he is. */
export const works: Actor<{ turn: number; v: number; high: number }> = {
  id: 'trail.vane', at: TOWER.at, wakes: 170, seen: 420,
  begin: () => ({ turn: 0.3, v: 0, high: 0 }),
  step(me, s) {
    const l = lineOf(s, 'trail')
    me.v += ((l?.done ? 2.6 + 0.8 * Math.sin(s.tick * 0.007) : 0) - me.v) * 0.008
    me.turn += me.v * DT
    const to = s.rail?.id === LIFT.id ? s.ride.at[1] - TOWER.deck : !!l && l.on === LAST && !l.won ? TOWER.top - TOWER.deck : 0
    me.high += clamp(to - me.high, -0.05, 0.12)
  },
  draw(me, s, st) {
    const l = lineOf(st, 'trail')
    // It unrolls as he turns round.
    vane(s, me.turn, l?.done ? smooth((st.tick - l.done - 135) / 90) : 0, st.tick / 60)
    const b = at(towerFrame, [LIFT_X, TOWER.deck + Math.min(me.high, TOWER.top - TOWER.deck - 0.35), 0])
    box(s, at(b, [0, -0.05, 0]), [0.85, 0.06, 0.8], hex(0xb5432f), STUFF.wood)
    for (const x of sides) for (const z of sides) rod(s, b, [0.75 * x, 0, 0.7 * z], [0.1 * x, 4.4, 0.1 * z + 0.5], 0.03, canvas, 4)
    rod(s, WORLD, atIn(b, [0, 4.4, 0.5]), atIn(towerFrame, [LIFT_X, TOWER.top + 4.5, 0.9]), 0.035, canvas, 4)
    // Two who live up there now, and play.
    if (l?.done) for (const [i, x, z] of [[2, 0.6, 2.2], [5, 1.9, 1.3]] as const) {
      const hop = Math.abs(Math.sin(st.tick * 0.11 + i)) * 0.25
      peg(s, turned(atIn(towerFrame, [x, TOWER.top + hop, z]), TOWER.yaw + 2.6 + 0.4 * Math.sin(st.tick * 0.03 + i)), { colour: i, hat: HATS[i]!, squash: hop < 0.04 ? 0.1 : -0.06 })
    }
  },
}
