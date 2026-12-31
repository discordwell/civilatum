import { add, atIn, dirIn, hex, stamp, turned, within, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { spin } from '../../../roll/cheese'
import { block, line, partOf, tri, white } from '../../../roll/props/kit'
import { duck, type Bird } from '../../cast'
import { lives, wobble } from '../../cast/craft/alive'
import { blank } from '../../cast/figures/cone'
import { sized } from '../../cast/paint'
import { drawWheel } from '../../hero/wheel'
import { clamp, mix, rise } from '../../land/noise'
import { INK, write } from '../../signs'
import { STUFF, type Shot, type State } from '../../types'
import { smalls } from '../../things/small'
import { footAt, T, timeOf, type Pit } from './plan'

// The six of the pit, and what each does when. Their helmets were not ready, so each has a cone on.

interface Hand {
  /** Where he waits and where he works, ahead of the middle of the box and to its right; and from when to when he is there. */
  waits: readonly [x: number, z: number]
  works: readonly [x: number, z: number]
  from: number
  till: number
}
/** The one with the lolly; who takes the old wheel away; who brings the new one; at the crane; with the cotton wool; with the drink. */
export const CREW: readonly Hand[] = [
  { waits: [6.9, 4.1], works: [6.9, 4.1], from: 0, till: 0 },
  { waits: [2.9, -4.6], works: [1.95, -1.45], from: 5, till: T.back },
  { waits: [-1.2, 6.3], works: [-0.4, 2.0], from: 28, till: T.back + 2 },
  { waits: [-5.6, 4.6], works: [-5.6, 4.6], from: 0, till: 0 },
  { waits: [1.6, 5], works: [1.7, 1.9], from: 8, till: T.back + 3 },
  { waits: [-5, -4.2], works: [-3.3, 0.5], from: 10, till: T.back - 3 },
]
/** Metres. */
const ASIDE = 4.2
/** Where the used one comes to lie, and where the new one stands and waits. */
const USED: V3 = [8.7, 0.5, -4.4], FRESH: readonly [number, number] = [-1.1, 4.9]
/** The tip of the crane: a ruler over the box, so high that somebody on top of his hats still has room under it. */
export const JIB: V3 = [-0.1, 9.7, 0.1]

const LOLLY = hex(0xe9c58c), STOP = hex(0xef273a), GO = hex(0x1dc471), STRING = hex(0xf4ead2), STEEL = hex(0xb9c4d2), WOOL = hex(0xfffdf6), STRAW = hex(0xff6882)
const sign = (text: string, c: typeof STOP) => partOf((s) => {
  // An ice lolly's stick, and what somebody has cut out of a lid.
  block(s, turned([0, 1.55, 0], 0), [0.045, 1.6, 0.13], LOLLY, 0.03, STUFF.wood)
  for (const k of [1, -1]) {
    const n = 26, f = turned([k * 0.06, 3.55, 0], k > 0 ? 0 : Math.PI)
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832], p = (t: number, r: number): V3 => atIn(f, [0, Math.sin(t) * r, Math.cos(t) * r])
      tri(s, p(0, 0), p(a, 0.98), p(b, 0.98), f.x, c, STUFF.gloss)
      s.quad(p(a, 0.98), p(b, 0.98), p(b, 1.12), p(a, 1.12), f.x, white, STUFF.gloss)
    }
    write(s, { o: atIn(f, [0.02, -0.03, 0]), x: [-f.z[0], 0, -f.z[2]], y: f.y, z: f.x }, text, { high: text.length > 2 ? 0.66 : 1, colour: white, fat: 0.66, wobble: 0.5, seed: 3 })
  }
})
const signs: { stop?: Sink; go?: Sink } = {}
const boards = new Map<string, Sink>()

/** Out of the last bound a hop. */
const hop = (a: readonly [number, number], b: readonly [number, number], u: number, high: number): V3 => {
  const k = u * u * (3 - 2 * u)
  return [mix(a[0], b[0], k), Math.abs(Math.sin(u * Math.PI * 2)) * high * (u > 0 && u < 1 ? 1 : 0), mix(a[1], b[1], k)]
}

export function drawCrew(sink: Sink, f: Frame, me: Pit, s: State, shot: Shot): void {
  const far = Math.hypot(shot.at[0] - f.o[0], shot.at[2] - f.o[2])
  const t = me.does === 'stop' ? s.tick - me.since : me.n ? T.off + s.tick - me.left : 1e6
  const now = s.tick / 60, does = t < T.off, glad = rise(T.back + 4, T.back + 12, t) * (1 - rise(T.off + 70, T.off + 95, t))
  // As he shoots off those on his right jump out of the way of whoever looks after him: a yellow back as large as the picture had been all one saw of it.
  const aside = rise(T.off - 12, T.off + 4, t) * (1 - rise(T.off + 90, T.off + 115, t))
  const his: V3 = [0, does && t > T.hooked ? footAt(t) : 1.96, 0]
  for (const [i, { waits, works, from, till }] of CREW.entries()) {
    // From afar three of them are six.
    if (far > 48 && i % 2) continue
    const there = rise(from, from + 14, t) * (1 - rise(till, till + 13, t)), u = t < till ? there : 1 - there
    let [x, y, z] = t < till ? hop(waits, works, u, 0.5) : hop(works, waits, u, 0.7)
    // The one with the old wheel runs off with it and comes back; the one with the new one runs behind it.
    if (i === 1 && t > T.out && t < T.sits) { const v = rise(T.out, T.gone - 4, t) * (1 - rise(T.gone + 2, T.sits, t)); [x, z] = [mix(x, 4.6, v), mix(z, -4.3, v)] }
    if (i === 2 && t < T.there && t > T.comes) z = Math.max(z, wheelAt(t, true)[2] + 1.35)
    if (z > 0) [z, y] = [z + ASIDE * aside, y + 4.4 * aside * (1 - aside)]
    const eyes = Math.atan2(z, -x), turn = i === 3 ? 0.5 : eyes
    const p: Bird & { flap: number } = { style: 0, flap: 0, live: lives(s, me, i + 20), squash: 0.1 * me.ready * (does ? 0 : 1) * (0.6 + 0.4 * Math.sin(now * 9 + i)) + wobble((s.tick - me.hurt) / 60) * (me.who === i ? 1 : 0) }
    if (i === 1 || i === 2) {
      const nuts = t > T.nuts[0] && t < T.nuts[1]
      Object.assign(p, { nod: nuts ? 0.35 + 0.12 * Math.sin(t * 1.9) : 0.1 * there, flap: 0.35 * there * Math.abs(Math.sin(t * 0.7)) })
      if (nuts && far < 40) sparks(sink, atIn(f, [0, 1, i === 1 ? -0.55 : 0.55]), t + i * 7, dirIn(f, [0, 0.3, i === 1 ? -1 : 1]))
    }
    if (i === 3) p.nod = t > T.hooked && t < T.sits ? 0.3 * Math.sin(t * 0.55) : 0
    if (glad) Object.assign(p, { flap: glad, quack: glad * (0.5 + 0.5 * Math.sin(now * 14 + i)), nod: -0.2 * glad })
    y += glad * Math.abs(Math.sin(now * 8 + i * 0.8)) * 0.35
    const g = within(f, turned([x, y, z], turn))
    const { crown, bill } = duck(sink, g, p)
    if (far < 70) blank(sink, sized(turnedDown(crown), 0.4))
    if (i === 4 && far < 60) mop(sink, bill, does && there > 0.9 ? atIn(f, add(his, [0.12 + 0.16 * Math.sin(t * 0.8), 1.36 + 0.05 * Math.cos(t * 1.6), 0.3])) : null)
    if (i === 5 && far < 60) drink(sink, f, g, does && there > 0.9 && t < T.back - 6 ? atIn(f, add(his, [0.42, 0.86, -0.08])) : null)
  }
  wheels(sink, f, me, s, t, far)
  crane(sink, f, t, does, now)
  // The lolly: STOP across the lane; up with it, GO, and it swings back.
  const go = t >= T.go && t < T.off + 60, up = rise(T.go + 2, T.go + 9, t) * (1 - rise(T.off + 60, T.off + 90, t))
  const held = within(f, turned([6.65, 0.35 + up * 1.5, 3.4 + ASIDE * aside], 0, mix(1.02 - 0.25 * (1 - me.ready) * (does ? 0 : 1), -0.12, up) + (does ? 0.03 * Math.sin(t * 0.4) : 0.05 * Math.sin(now * 5) * me.ready)))
  stamp(sink, go ? (signs.go ??= sign('GO', GO)) : (signs.stop ??= sign('STOP', STOP)), held)
  // On the topmost of a pad of notes somebody writes along while they work; and then what it came to, and what they think of it.
  if (far > 60 || (!me.n && !does)) return
  const text = does ? (Math.floor(t / 6) / 10).toFixed(1) : timeOf(me.n), says = does ? '' : me.n < 2 ? 'too slow' : me.n < 3 ? 'still slow' : me.n < 5 ? 'we can do better' : 'nobody claps'
  if (!boards.has(text)) boards.set(text, partOf((k) => {
    // The point as somebody makes it who means it.
    const [whole, rest] = text.split('.') as [string, string], look = { high: 1.05, fat: 0.6, seed: 4, wobble: 0.6 }, right = rest.length > 1 ? -0.4 : 0
    write(k, { o: [0, 0.12, 0.92], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, whole, look)
    write(k, { o: [0, 0.12, right], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, rest, look)
    block(k, turned([0.012, -0.34, 0.48], 0, 0.3), [0.014, 0.115, 0.115], INK, 0.01, STUFF.flat)
    if (says) write(k, { o: [0, -0.72, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, says, { high: 0.3, seed: 5, colour: STOP })
  }))
  stamp(sink, boards.get(text)!, within(f, NOTE))
}
/** The pad of notes on its stand (garage.ts): the face of the topmost one. */
export const NOTE: Frame = turned([-2.6, 2.75, 7.5], 1.72, 0, 0.12)

const turnedDown = (g: Frame): Frame => ({ ...g, o: add(g.o, g.y, -0.1) })

/** Where the old wheel is (or with `fresh` the new one), ahead, up, right. */
function wheelAt(t: number, fresh: boolean): V3 {
  if (fresh) { const u = rise(T.comes, T.there, t); return [mix(FRESH[0], 0, u), 1, mix(FRESH[1], 0, u)] }
  const u = clamp((t - T.out) / (T.gone - T.out))
  return [mix(0, USED[0], u ** 1.3), 1 + Math.sin(Math.min(1, u * 1.3) * Math.PI) * 0.15, mix(0, USED[2], u)]
}
function wheels(sink: Sink, f: Frame, me: Pit, s: State, t: number, far: number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const put = (p: V3, yaw: number, turn: number, lean = 0) => drawWheel(sink, s, within(within(f, turned(p, yaw, lean)), spin(turn)), 1)
  if (t < T.off) {
    // While he stands on it, it is his own (hero/).
    if (t >= T.hooked && t < T.out) put([0, 1, 0], 0, r.turn)
    else if (t >= T.out && t < T.gone) { const u = (t - T.out) / (T.gone - T.out); put(wheelAt(t, false), 0.75 * rise(0, 0.4, u), u * 8, 0) }
    if (t >= T.out && t < T.sits) { const u = rise(T.comes, T.there, t); put(wheelAt(t, true), mix(-1.35, 0, rise(0.45, 1, u)), (1 - u) * -5.2) }
  }
  // The next one stands ready again as soon as he has gone.
  if (t >= T.off + 70 && far < 60) put([FRESH[0], 1, FRESH[1]], -1.35, 5.2)
  // The used one falls over and lies there, until somebody takes it away.
  if (far < 60 && (t >= T.gone && t < T.off + 60 * 30) || (me.n && t < T.gone && t < T.off)) {
    const u = clamp((t - T.gone) / 22), lies = t < T.gone ? 1 : u * u * (3 - 2 * u)
    put([USED[0], mix(1, 0.49, lies), USED[2]], 0.75, 8, 1.571 * lies)
  }
}
/** The crane: a string over the end of a ruler, and a paper clip that somebody has bent into a hook. */
function crane(s: Sink, f: Frame, t: number, does: boolean, now: number): void {
  const down = does ? rise(1, T.hooked - 1, t) * (1 - rise(T.sits, T.sits + 14, t)) : 0
  const hook: V3 = down > 0 && t >= T.hooked && t < T.sits ? [-0.33, footAt(t) + 0.92, 0] : [mix(JIB[0], -0.33, down) + 0.05 * Math.sin(now * 1.3), mix(5.1, 2.9, down), 0.04 * Math.sin(now * 1.7)]
  line(s, f, JIB, [hook[0], hook[1] + 0.42, hook[2]], 0.028, STRING, 5, STUFF.cloth)
  const h = (x: number, y: number): V3 => [hook[0] + x, hook[1] + y, hook[2]]
  for (const [a, b] of [[h(0, 0.44), h(0.1, 0.34)], [h(0.1, 0.34), h(0.1, -0.05)], [h(0.1, -0.05), h(0.02, -0.13)], [h(0.02, -0.13), h(-0.07, -0.06)], [h(-0.07, -0.06), h(-0.07, 0.1)]] as const) line(s, f, a, b, 0.034, STEEL, 5, STUFF.metal)
}
/** Cotton wool on a stick, for his helmet. */
function mop(s: Sink, bill: Frame, to: V3 | null): void {
  const from = bill.o, end = to ?? atIn(bill, [0.5, 1.9, 0])
  const d: V3 = [end[0] - from[0], end[1] - from[1], end[2] - from[2]], w = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as Frame
  line(s, w, [from[0] - d[0] * 0.35, from[1] - d[1] * 0.35, from[2] - d[2] * 0.35], end, 0.05, STRAW, 6)
  for (const k of [0, 0.35, 0.7]) line(s, w, [end[0] - d[0] * 0.13 * (1 - k), end[1] - d[1] * 0.13 * (1 - k), end[2] - d[2] * 0.13 * (1 - k)], [end[0] + d[0] * 0.02, end[1] + d[1] * 0.02, end[2] + d[2] * 0.02], 0.2 - k * 0.09, WOOL, 8, STUFF.cloth)
}
let can: Sink | null = null
/** A can, and a straw with a bend in it: down it goes. */
function drink(s: Sink, f: Frame, g: Frame, mouth: V3 | null): void {
  can ??= partOf((k) => smalls.can!.draw(k))
  const foot = atIn(g, [0.95, 0, 0.55]), c = within({ ...f, o: foot }, turned([0, 0, 0], 2.2))
  stamp(s, can, sized(c, 0.72))
  const top: V3 = add(foot, [0, 1, 0], 1.45), w = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as Frame
  const end = mouth ?? add(add(top, [0, 1, 0], 1), f.x, 0.55), knee: V3 = [mix(top[0], end[0], 0.32), Math.max(top[1], end[1]) + 0.1, mix(top[2], end[2], 0.32)]
  for (const [a, b] of [[add(top, [0, 1, 0], -0.3), knee], [knee, end]] as const) line(s, w, a, b, 0.055, STRAW, 6, STUFF.gloss)
}
/** What flies off a nut. */
function sparks(s: Sink, at: V3, t: number, out: V3): void {
  const w = { o: at, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as Frame
  for (let i = 0; i < 7; i++) {
    const age = ((t * 0.09 + i * 0.31) % 1), a = i * 2.4 + Math.floor(t * 0.09 + i * 0.31) * 1.7
    const go = (u: number): V3 => [(out[0] * 0.9 + Math.cos(a) * 1.1) * u * 1.3, (0.5 + Math.sin(a) * 0.9 + out[1]) * u * 1.3 - u * u * 0.9, (out[2] * 0.9 + Math.cos(a * 1.7) * 1.1) * u * 1.3]
    line(s, w, go(age), go(Math.min(1.15, age + 0.16)), 0.028 * (1 - age), i % 2 ? hex(0xffd23a) : hex(0xffa040), 3, STUFF.glow)
  }
}
