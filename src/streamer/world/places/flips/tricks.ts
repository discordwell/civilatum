import { stamp, turned, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { at, block } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { measure, write } from '../../signs'
import { STUFF, type Actor, type Site, type State, type World } from '../../types'
import { free } from './floor'
import { edge, F, PIPE, RAMP } from './plan'
import { canvas } from './canvas'
import { BIGPIN, seesaws } from './toys'
import { C } from './shapes'

// Whatever he does in the air here is a trick. He does not know that, and never did (a stranger, 2026-12-31: "So one can do tricks? HOW? Nothing tells me."). So the first thing that happens to him
// up there is one, by whatever chance: it has a name, and it is counted. A sheet of cardboard snaps up from the floor before him, as in a shooting gallery, and lies down again when he has read it.

interface Air { since: number; high: number; by: string; twirls: number; back: boolean }
export interface TricksState {
  /** How often he has done each. */
  had: Record<string, number>
  air: Air | null
  /** Throws of the canvas, one after another without the floor between them. */
  boings: number
  pop: { text: string; under: string; at: V3; yaw: number; tick: number; till: number; /** How high its lower edge is. */ legs?: number } | null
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
  step(me, s, w) {
    const r = s.ride, up = s.fall ? s.fall.him.at[1] : r.at[1], pop = me.pop
    // It makes way for whoever rolls at it.
    if (pop && pop.till > s.tick && s.tick - pop.tick > 20 && Math.hypot(pop.at[0] - r.at[0], pop.at[2] - r.at[2]) < ROOM) pop.till = s.tick
    if (r.kind !== 'wheel' || s.held === 'flips.cannon' || edge(r.at[0], r.at[2]) > 6) return void Object.assign(me, { air: null, boings: 0 })
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'off' && m.what === 'flips.loop')) counts(me, s, w, 'UPSIDE DOWN')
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
    if (s.tick - a.since >= LEAST.ticks || metres > LEAST.metres) counts(me, s, w, nameOf(a, me, s, metres))
  },
  draw(me, sink, s) {
    if (!me.pop) return
    const { text, under, at: foot, yaw, tick, till, legs = 1.5 } = me.pop, t = s.tick - tick, left = till - s.tick
    if (left < -FALLS) return
    // Up with a snap, a little too far and back; and down on its face, away from him.
    const u = clamp(t / RISES), lean = left > 0 ? (Math.PI / 2) * (1 - u) + 0.16 * Math.sin(Math.max(0, t - RISES) * 0.55) * Math.exp(-Math.max(0, t - RISES) / 9) : (-Math.PI / 2) * clamp(-left / FALLS) ** 2
    if (lean < -1.55) return
    stamp(sink, sheet(text, under, legs), turned(foot, yaw, 0, -lean))
  },
}

function counts(me: TricksState, s: State, w: World, text: string): void {
  const n = (me.had[text] = (me.had[text] ?? 0) + 1), all = Object.keys(me.had).length
  const r = s.ride, [c, k] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  say(s, 'trick', n > 1 ? 2 : 3, r.at, clamp(all / 8), text)
  // The same once more while it still stands there: it counts on.
  if (me.pop?.text === text && me.pop.till > s.tick) return void Object.assign(me.pop, { under: `no. ${n}`, till: s.tick + STAYS })
  // Before him, beside his way, where nothing stands before it for whoever looks after him; and if there is no such place, up on longer legs.
  const on = (far: number, side: number, up: number): V3 => [r.at[0] + c * far + k * side, F + up, r.at[2] - k * far + c * side], eye = on(-13, 2, r.at[1] - F + 6)
  const clear = (p: V3): boolean => free(p[0], p[2], 1.2) && edge(p[0], p[2]) < -2 && !w.solid.ray(eye, [p[0], p[1] + 3.4, p[2]], false, true) && !pinsBefore(w, r.at, p)
  const low = ([[12, 3.5], [14, -4], [11, 6], [17, 0], [10, -7], [21, 4], [25, 2], [20, -8], [13, 12], [13, -13], [29, 0]] as const).map(([far, side]) => on(far, side, 0)).find(clear)
  const foot = low ?? on(14, 3.5, 0)
  me.pop = { text, under: n > 1 ? `no. ${n}` : `trick ${all}`, at: foot, yaw: Math.atan2(foot[2] - r.at[2], r.at[0] - foot[0]), tick: s.tick, till: s.tick + STAYS, legs: low ? 1.5 : 5 }
}
/** Does one of the great pins stand on the line from him to there, or on that very spot? */
function pinsBefore(w: World, [x, , z]: V3, p: V3): boolean {
  const [dx, dz] = [p[0] - x, p[2] - z], l = dx * dx + dz * dz || 1
  return w.loose.some(({ kind, at }) => {
    if (kind !== BIGPIN) return false
    const u = clamp(((at[0] - x) * dx + (at[2] - z) * dz) / l)
    return Math.hypot(at[0] - x - dx * u, at[2] - z - dz * u) < 2.4
  })
}
const sheets = new Map<string, Sink>()
/** White, and as bright as a screen: the sun is behind it here, and the first ones of cardboard had been black before it (a stranger could not read them, 2026-12-31). */
function sheet(text: string, under: string, legs: number): Sink {
  const id = `${text}|${under}|${legs}`
  let s = sheets.get(id)
  if (!s) {
    sheets.set(id, (s = new Sink()))
    const hand = { high: 1.15, wide: 8.6, lines: 2, middle: true, fat: 0.85, seed: text.length } as const, { w, h } = measure(text, hand)
    const [half, high] = [Math.max(w, 2.6) / 2 + 0.55, h / 2 + 0.75], g = turned([0, legs + high, 0], Math.PI / 2)
    for (const x of [-half + 0.5, half - 0.5]) block(s, at(turned([0, 0, 0], Math.PI / 2), [x, (legs + 0.3) / 2, -0.12]), [0.1, (legs + 0.3) / 2, 0.08], C.orange, 0.03, STUFF.wood)
    block(s, at(g, [0, 0, -0.06]), [half + 0.13, high + 0.13, 0.04], C.orange, 0.05, STUFF.screen)
    block(s, g, [half, high, 0.04], C.white, 0.03, STUFF.screen)
    write(s, at(g, [0, 0.32, 0.07]), text, { ...hand, stuff: STUFF.screen })
    write(s, at(g, [0, -high + 0.42, 0.07]), under, { high: 0.46, middle: true, colour: C.red, stuff: STUFF.screen })
  }
  return s
}

export function setTricks(site: Site): void {
  site.actor(tricks)
}
