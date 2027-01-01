import { add, box, FLOATS, hex, rod, turned, WORLD, type Sink } from '../../../../deadwatch/ending/mesh'
import { model, put, toy } from '../../../../roll/heap/fit'
import { say } from '../../../ride'
import { STUFF, type Actor, type Site, type State, type V3 } from '../../../types'
import { ACTS, hard, pace, rampHalf, refereeOf, shove } from './acts'
import { locate, ROUTE, yawOf } from './route'
import { onTrack } from '../ball'
import { gateOf } from '../gate'

// The ramp: a plank without an edge, two places where a piece of it is missing, and the whole island under him. The wind comes from one side and then from the
// other; the scraps of paper that fly over the plank say from where, a moment before. There is no music out there: each board he has rolled over jumps and rings, one higher than
// the last, all the way up to the ring.

const K = ACTS.findIndex((a) => a.id === 'ramp')
const FROM = 260.5, STEP = 0.45
/** Metres along the way at which a piece is missing. */
export const HOLES = [[277.6, 278.5], [282.6, 283.5]] as const
const planks = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex), post = hex(0x8f4a34)

const BOARDS = Array.from({ length: Math.ceil((ROUTE.long - FROM) / STEP) }, (_, i) => FROM + (i + 0.5) * STEP)
// Build the grain in the board's frame. For the moving buffer the first two channels hold metres along
// and across the grain, the third holds the stain, plus one on sawn ends.
const cutBoards = BOARDS.map((mid, i) => {
  if (HOLES.some(([a, b]) => mid > a && mid < b)) return null
  const { at, go } = onTrack(ROUTE, mid)
  const o: V3 = [at[0], at[1] - 0.03, at[2]]
  const yaw = yawOf(go), angle = Math.asin(go[1])
  const width = rampHalf(mid) + ((i % 3) - 1) * 0.05
  const plank = model(s => {
    const bevel = s.bevel
    s.bevel = 0.024
    box(s, WORLD, [STEP / 2 - 0.004, 0.12, width], planks[i % 3]!, STUFF.wood)
    const d = s.data
    for (let j = 0; j < s.n; j += FLOATS) {
      const first = j - j % (3 * FLOATS)
      const end = Math.abs(d[first + 5]! + d[first + FLOATS + 5]! + d[first + 2 * FLOATS + 5]!) > 2.9
      d[j + 6] = d[j + (end ? 0 : 2)]! + (i * 1.38) % 4
      d[j + 7] = d[j + (end || Math.abs(d[first + 3]!) > 0.95 ? 1 : 0)]! + (i * 0.73) % 4
      d[j + 8] = -(0.79 + (i % 3) * 0.058 + +end)
    }
    for (const k of [-1, 1]) {
      const z = k * (width - 0.17)
      rod(s, [0, 0.118, z], [0, 0.127, z], 0.033, hex(0x665453), STUFF.metal, 5)
    }
    s.bevel = bevel
  })
  const rest = model(s => toy(s, plank, turned(o, yaw, 0, angle)))
  return { plank, rest, o, yaw, angle }
})

/** Its boards, one every 45 cm, to roll on; and what they stand on. */
export const boards = (s: Sink): void => BOARDS.forEach((mid, i) => {
  if (HOLES.some(([a, b]) => mid > a && mid < b)) return
  const { at, go } = onTrack(ROUTE, mid)
  box(s, turned([at[0], at[1] - 0.03, at[2]], yawOf(go), 0, Math.asin(go[1])),
    [STEP / 2 + 0.05, 0.12, rampHalf(mid) + ((i % 3) - 1) * 0.05], planks[i % 3]!, STUFF.wood)
})
export function posts(site: Site): void {
  BOARDS.forEach((mid, i) => {
    const { at } = onTrack(ROUTE, mid)
    if (i % 9 !== 3 || at[1] <= 41.5 || Math.hypot(at[0], at[2]) <= 27.5) return
    const log = (s: Sink) => rod(s, [0, 0, 0], [0, at[1] - 39.7, 0], 0.26, post, STUFF.wood, 6)
    site.put({
      id: `heap-stilt-${i}`, seen: 500, plain: 21, floor: 'wood', solid: log, far: log,
      draw: s => rod(s, [0, 0, 0], [0, at[1] - 39.7, 0], 0.26, post, STUFF.wood, 28),
    }, at[0], at[2], { abs: true, y: 39.5 })
  })
}

/** Two boards a note, from here to where the ring stands, in broken thirds up the scale. */
const RINGS = { from: 262, to: 291, low: 60, lasts: 0.62, high: 1 }
const SCALE = [0, 2, 4, 5, 7, 9, 11]
const noteOf = (n: number): number => {
  const step = Math.floor(n / 2) + (n % 2) * 2
  return RINGS.low + 12 * Math.floor(step / 7) + SCALE[step % 7]!
}
interface Keys { /** The board he is on, and those that have jumped, each with its tick. */ on: number; rang: [i: number, tick: number][] }
const keys: Actor<Keys> = {
  id: 'heap.way.boards', at: [-29, 43, -4], wakes: 50, seen: 320, begin: () => ({ on: -1, rang: [] }),
  step(me, s) {
    const r = s.ride
    const here = r.kind === 'wheel' && !r.air && !s.fall && !s.held ? locate(r.at, 5) : null
    const on = here && Math.abs(r.at[1] - here.at[1]) < 0.6 && Math.abs(here.aside) < rampHalf(here.d) + 0.4 ? Math.floor((here.d - FROM) / STEP) : -1
    if (on !== me.on && on >= 0 && me.on >= 0) {
      me.rang.push([me.on, s.tick])
      const n = Math.floor((BOARDS[on]! - RINGS.from) / (2 * STEP))
      if (on % 2 && BOARDS[on]! > RINGS.from && BOARDS[on]! < RINGS.to) say(s, 'note', 1, r.at, 0.8, `bar:${noteOf(n)}`)
    }
    me.on = on
    if (me.rang.length) me.rang = me.rang.filter(([, tick]) => s.tick - tick < RINGS.lasts * 60)
  },
  draw(me, sink, s) {
    cutBoards.forEach((board, i) => {
      if (!board) return
      const { plank, rest, o, yaw, angle } = board
      const rang = me.rang.find(([k]) => k === i)
      if (!rang) return put(sink, rest)
      const u = Math.min(1, (s.tick - rang[1]) / 60 / RINGS.lasts)
      // As long as he is still over it, slow before the gate, it would come up through his wheel.
      const off = ease((Math.hypot(s.ride.at[0] - o[0], s.ride.at[2] - o[2]) - 0.9) / 0.7)
      const up = off * RINGS.high * Math.abs(Math.sin(u * 2 * Math.PI)) * (1 - u) ** 1.4
      toy(sink, plank, turned([o[0], o[1] + up, o[2]], yaw, 0, angle + off * 1.1 * Math.sin(u * 9) * (1 - u)))
    })
  },
}

export const T = { every: 1.6, warns: 0.5, blows: 0.85, most: 1 }
const WAYS = [1, -1, -1, 1, -1, 1, 1, -1]
interface Breeze { side: number; blows: number; scraps: number; t: number }
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
export function breezeOf(s: State): Breeze {
  const me = refereeOf(s)
  if (me?.act !== K || me.off) return { side: 1, blows: 0, scraps: 0, t: 0 }
  const age = (s.tick - me.since) / 60 - 0.3
  const every = T.warns + T.blows + (T.every - T.warns - T.blows) / pace(s) ** 2
  const n = Math.max(0, Math.floor(age / every)), t = age - n * every
  const end = T.warns + T.blows
  return { side: WAYS[n % WAYS.length]!, t, scraps: ease(t / 0.2) * (1 - ease((t - end + 0.2) / 0.3)), blows: ease((t - T.warns) / 0.35) * (1 - ease((t - end) / 0.4)) }
}
/** He is out there. */
export function aloft(s: State): boolean {
  const me = refereeOf(s)
  return me?.act === K && !gateOf(s)?.climb && s.ride.at[1] > 39 && Math.hypot(s.ride.at[0] + 31, s.ride.at[2] + 2) < 16
}
const breeze: Actor<object> = {
  id: 'heap.way.breeze', at: [-29, 43, -4], wakes: 50, seen: 90, begin: () => ({}),
  step(_, s) {
    const r = s.ride
    const here = r.kind === 'wheel' ? locate(r.at) : null
    if (r.kind !== 'wheel' || !here || here.d < ACTS[K]!.from || here.d > ACTS[K]!.to || Math.abs(here.aside) > 4.4) return
    // One that has shrunk (games/bigCheese/odd.ts) would fall through where a board is missing, every time.
    if (r.radius < 0.7 && r.air && r.vy <= 0 && !s.fall && !s.held && Math.abs(here.aside) < rampHalf(here.d) && HOLES.some(([a, b]) => here.d > a - 0.3 && here.d < b + 0.3))
      Object.assign(r, { at: [r.at[0], Math.max(r.at[1], here.at[1] + 0.09), r.at[2]], vy: 0 })
    const { side, blows } = breezeOf(s)
    shove(s, r, side * Math.sign(Math.cos(r.yaw - here.yaw) || 1), blows * T.most * hard(s, K), { keeps: 0.85, slides: 0.5, tips: 0.6 })
  },
  draw(_, sink, s) {
    const g = breezeOf(s)
    if (!g.scraps) return
    const { at, yaw } = s.ride
    const right: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
    for (let i = 0; i < 9; i++) {
      const u = ((i * 0.618 + g.t * 1.1) % 1) * 2 - 1
      const p = add(add(add(at, ahead, ((i * 5.3) % 13) + 1), right, u * 8 * g.side), [0, 0.6 + ((i * 1.7) % 3) + Math.sin(g.t * 5 + i) * 0.4, 0])
      box(sink, turned(p, g.t * 6 + i, g.t * 8 + i, g.t * 5), [0.22, 0.01, 0.16], hex(0xfffdf2), STUFF.paper)
    }
  },
}
export function breezy(site: Site): void {
  site.actor(breeze)
  site.actor(keys)
}
