import { stamp, turned, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { say } from '../../ride/moments'
import { board } from '../../signs'
import type { Actor, Site, State } from '../../types'
import { free } from './floor'
import { edge, F, PIPE, RAMP } from './plan'
import { canvas } from './canvas'
import { seesaws } from './toys'

// Whatever he does in the air here is a trick. He does not know that, and never did (a stranger, 2026-12-31: "So one can do tricks? HOW? Nothing tells me."). So the first thing that happens to him
// up there is one, by whatever chance: it has a name, and it is counted. A sheet of cardboard snaps up from the floor before him, as in a shooting gallery, and lies down again when he has read it.

interface Air { since: number; high: number; by: string; twirls: number; back: boolean }
export interface TricksState {
  /** How often he has done each. */
  had: Record<string, number>
  air: Air | null
  /** Throws of the canvas, one after another without the floor between them. */
  boings: number
  pop: { text: string; under: string; at: V3; yaw: number; tick: number; till: number } | null
}
/** Ticks in the air from which on it is one, or so many metres down; how long the sheet stands, how fast it comes up, and how near he may come to it. */
const LEAST = { ticks: 24, metres: 1.3 }, STAYS = 120, RISES = 9, ROOM = 6.5
const FALLS = 13

/** What it is called: the rarest thing about it. */
function nameOf(a: Air, me: TricksState, s: State, metres: number): string {
  const spins = (s.ride.kind === 'wheel' ? s.ride.twirls ?? 0 : 0) - a.twirls
  if (s.moments.some((m) => m.kind === 'roof' && s.tick - m.tick < 6)) return 'PARKED'
  if (s.fall) return metres > 9 ? 'FACE FIRST, FROM VERY HIGH' : 'WITHOUT THE CHEESE'
  if (spins > 0) return `${['', '', 'DOUBLE ', 'TRIPLE '][Math.min(spins, 3)]}CHEESE SPIN`
  if (a.by === 'canvas') return Array(clamp(me.boings, 1, 3)).fill('BOING').join(' ')
  if (a.by === 'seesaw') return 'CATAPULT'
  if (a.by === 'ramp') return 'OFF THE RAMP'
  if (a.by === 'pipe') return 'HALF A PIPE'
  if (a.by === 'rim') return 'HELLO SEA'
  if (a.back) return 'BACKWARDS'
  return s.tick - a.since > 62 || metres > 4 ? 'BIG NOTHING' : 'SMALL NOTHING'
}
/** What has sent him up. */
function byWhat(s: State): string {
  const [x, , z] = s.ride.at, just = (kind: string, what: string): boolean => s.moments.some((m) => m.kind === kind && m.what === what && s.tick - m.tick < 6)
  if (just('boing', canvas.id)) return 'canvas'
  if (just('boing', seesaws.id)) return 'seesaw'
  if (x > RAMP.x0 && x < RAMP.x1 + 3 && Math.abs(z - RAMP.z) < RAMP.half + 1) return 'ramp'
  if (x > PIPE.x0 && x < PIPE.x1 && Math.abs(z - PIPE.z) < 14) return 'pipe'
  return edge(x, z) > -3 ? 'rim' : ''
}

export const tricks: Actor<TricksState> = {
  id: 'flips.tricks', at: [194, F, -152], wakes: 90, seen: 160, sudden: true,
  begin: () => ({ had: {}, air: null, boings: 0, pop: null }),
  step(me, s) {
    const r = s.ride, up = s.fall ? s.fall.him.at[1] : r.at[1], pop = me.pop
    // It makes way for whoever rolls at it.
    if (pop && pop.till > s.tick && s.tick - pop.tick > 20 && Math.hypot(pop.at[0] - r.at[0], pop.at[2] - r.at[2]) < ROOM) pop.till = s.tick
    if (r.kind !== 'wheel' || s.held === 'flips.cannon' || edge(r.at[0], r.at[2]) > 6) return void Object.assign(me, { air: null, boings: 0 })
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'off' && m.what === 'flips.loop')) counts(me, s, 'UPSIDE DOWN')
    const off = r.air > 2 || (!!s.fall && !!me.air)
    if (off && !me.air) {
      me.air = { since: s.tick, high: up, by: byWhat(s), twirls: r.twirls ?? 0, back: r.v < -2 }
      if (me.air.by === 'canvas') me.boings++
    }
    if (!me.air) return void (r.air === 0 && !s.held && (me.boings = 0))
    me.air.high = Math.max(me.air.high, up)
    // Down again, on the wheel or beside it; the canvas throws him on, and that counts as one more of the same.
    const down = s.fall ? s.tick >= s.fall.still : r.air === 0 || s.held === canvas.id
    if (!down || s.rail) return void (s.rail && (me.air = null))
    const a = me.air, metres = a.high - up
    me.air = null
    if (s.tick - a.since >= LEAST.ticks || metres > LEAST.metres) counts(me, s, nameOf(a, me, s, metres))
  },
  draw(me, sink, s) {
    if (!me.pop) return
    const { text, under, at, yaw, tick, till } = me.pop, t = s.tick - tick, left = till - s.tick
    if (left < -FALLS) return
    // Up with a snap, a little too far and back; and down on its face, away from him.
    const u = clamp(t / RISES), lean = left > 0 ? (Math.PI / 2) * (1 - u) + 0.16 * Math.sin(Math.max(0, t - RISES) * 0.55) * Math.exp(-Math.max(0, t - RISES) / 9) : (-Math.PI / 2) * clamp(-left / FALLS) ** 2
    if (lean < -1.55) return
    stamp(sink, sheet(text, under), turned(at, yaw, 0, -lean))
  },
}

function counts(me: TricksState, s: State, text: string): void {
  const n = (me.had[text] = (me.had[text] ?? 0) + 1), all = Object.keys(me.had).length
  const r = s.ride, [c, k] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  // Before him, beside his way; or wherever before him there is room for it.
  const spot = ([[13, 3], [15, -3.5], [11, 6], [18, 0], [10, -7], [21, 4], [25, 2], [20, -8], [13, 12], [13, -13], [29, 0]] as const).map(([far, side]): V3 => [r.at[0] + c * far + k * side, F, r.at[2] - k * far + c * side]).find(([x, , z]) => free(x, z, 1.2) && edge(x, z) < -2)
  say(s, 'trick', n > 1 ? 2 : 3, r.at, clamp(all / 8), text)
  if (!spot) return
  me.pop = { text, under: n > 1 ? `no. ${n}` : `trick ${all}`, at: spot, yaw: Math.atan2(spot[2] - r.at[2], r.at[0] - spot[0]), tick: s.tick, till: s.tick + STAYS }
}
const sheets = new Map<string, Sink>()
function sheet(text: string, under: string): Sink {
  const id = `${text}|${under}`
  let s = sheets.get(id)
  if (!s) {
    sheets.set(id, (s = new Sink()))
    board(text, 'card', { high: 0.95, wide: 8.5, post: 1.5, under }).draw(s)
  }
  return s
}
export function setTricks(site: Site): void {
  site.actor(tricks)
}
