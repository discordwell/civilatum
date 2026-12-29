import { box, clamp, dice, hex, Sink, stamp, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { laid } from '../../places/plate/bricks'
import { slab, TOP } from '../../places/plate/ground'
import { gone, marked } from '../../places/plate/pointer'
import type { Actor, Body, State } from '../../types'
import { follow, sendTo, tk } from './arrow'
import { framed } from '../../places/plate/framed'
import { coloured } from './colour'
import { over } from './first'
import { MID } from './plan'
import type { Round } from './round'
import type { Rules } from './rules'
import { shy, stepShy, type Shy } from './shy'
import { movingWindow, popped } from './window'

// Round three, Select: a way three tiles wide and eleven long, over nothing. The arrow pulls a frame over one of them, over two, over
// three. A moment later they are not there. One way is always free.

const LONG = 11, WIDE = 3, SIDE = 8
const X0 = -44, Z0 = MID - (WIDE * SIDE) / 2
const pale: RGB = hex(0xc9cfd8)
const TILES = 'mouse.tiles'
/** Seconds from the frame to the tk, and until they are back. */
const T = { frame: 1.4, away: 4, every: 1.15 }

export const middle = (col: number, row: number): V3 => [X0 + (col + 0.5) * SIDE, TOP, Z0 + (row + 0.5) * SIDE]
const no = (col: number, row: number): number => col * WIDE + row

interface Tiles { back: number[] }
/** The tiles, as one actor: `back` is the tick at which one comes back, 0 while it is there. */
export const tilesActor: Actor<Tiles> = {
  id: TILES, at: [0, TOP, MID], wakes: 400,
  begin: () => ({ back: Array.from({ length: LONG * WIDE }, () => 0) }),
  step(me, s) { me.back = me.back.map((t) => (t && s.tick >= t ? 0 : t)) },
  body(me): readonly Body[] {
    const out: Body[] = []
    for (let c = 0; c < LONG; c++) for (let r = 0; r < WIDE; r++) if (!me.back[no(c, r)]) {
      const m = middle(c, r)
      out.push({ shape: 'box', floor: 'plate', f: turned([m[0], TOP - 0.5, m[2]], 0), half: [SIDE / 2, 0.5, SIDE / 2] })
    }
    return out
  },
  draw(me, sink, s) {
    if (!tile) laid(tile = new Sink(), [-SIDE / 2 + 0.06, -1, -SIDE / 2 + 0.06], [SIDE / 2 - 0.06, 0, SIDE / 2 - 0.06], pale, 4)
    for (let c = 0; c < LONG; c++) for (let r = 0; r < WIDE; r++) {
      const t = me.back[no(c, r)]
      const m = middle(c, r)
      if (!t) stamp(sink, tile, turned(m, 0))
      else gone(sink, turned([m[0], TOP - 0.5, m[2]], 0), [SIDE / 2, 0.5, SIDE / 2], clamp(1 - (t - s.tick) / (T.away * 60)) * 0.8)
    }
  },
}
let tile: Sink | null = null

/** Ticks it flies from one end to the other, and how long one looks on from the side; so high; and so often he has to get there. */
const LEAP = { long: 100, shown: 146, high: 46 }, TIMES = 3
/** Ticks since it leapt to the other end, or null once that has been seen. */
function leapt(g: Shy, s: State): number | null {
  const t = s.tick - g.left
  return g.ways.length < TIMES - 1 && t <= LEAP.shown ? t : null
}

interface Picking {
  /** The tiles in the frame now, and since when. */
  picked: number[]
  since: number
  next: number
  /** The row that is free in each column. */
  free: number[]
  n: number
  /** How often he has gone down with one. */
  falls?: number
  down?: boolean
}
/** From the third time on he has longer to get off, and nobody says so: "about ten falls, each followed by the same way back" (a stranger, 2026-12-29). */
const patience = (m: Picking): number => 1 + 0.2 * clamp(((m.falls ?? 0) - 2) / 3) * 3
const mine = (r: Rules): Picking => r.more as Picking

export const select: Round = {
  news: 'select',
  start: { at: [-72, TOP, MID - 3], yaw: 0 },
  lay(site) {
    // Wider than the way: the title has to stand on it.
    slab(site, { x0: X0 - 32, x1: X0, z0: Z0, z1: Z0 + WIDE * SIDE + 5 }, TOP, pale)
    slab(site, { x0: X0 + LONG * SIDE, x1: X0 + LONG * SIDE + 24, z0: Z0, z1: Z0 + WIDE * SIDE }, TOP, pale)
    site.actor(tilesActor)
    site.draw((s) => box(s, turned([X0 + LONG * SIDE + 8, TOP + 0.06, MID], 0), [3.4, 0.06, 3.4], hex(0x1dc471), 10), {})
  },
  begin(r) {
    r.need = 1
    // It is afraid: he has all but got it when it leaps over his head to the other end. Three times across, and there is no way left.
    const [here, there]: V3[] = [[X0 + LONG * SIDE + 8, TOP + 0.12, MID], [X0 - 9, TOP, MID + 6]]
    r.greens = [shy(here, [there, here])]
    // A way through: from one column to the next it goes at most one to the side.
    const free = [1]
    for (let c = 1; c < LONG; c++) free.push(clamp(free[c - 1] + Math.round((dice(r.level * 31 + c * 7) - 0.5) * 2.4), 0, WIDE - 1))
    r.more = { picked: [], since: 0, next: 0, free, n: 0 } satisfies Picking
  },
  step(r, s) {
    const m = mine(r)
    const { at } = s.ride
    if (s.fall && !m.down) m.falls = (m.falls ?? 0) + 1
    m.down = !!s.fall
    const col = clamp(Math.floor((at[0] - X0) / SIDE), -1, LONG)
    const g = r.greens[0]
    const was = g.left
    if (stepShy(g, s, 7.5)) r.won = s.tick
    // All the way over there: that is a leap.
    if (g.left !== was && g.left === s.tick) Object.assign(g, { long: LEAP.long, high: LEAP.high })
    const back = g.to[0] < 0 && g.left > 0
    // Whoever has gone down with one comes down again where there is one.
    if (col < 0) s.safe = { at: [X0 - 5, TOP, MID], yaw: 0, sure: true }
    else if (col < LONG) s.safe = { at: middle(col, m.free[Math.min(col, LONG - 1)]), yaw: back ? Math.PI : 0, sure: true }
    else s.safe = { at: [X0 + LONG * SIDE + 3, TOP, MID], yaw: back ? Math.PI : 0, sure: true }
    // One sees where it goes; and when one is back with him he stands turned that way. A stranger thought the cube was broken (2026-12-29).
    if (leapt(g, s) !== null && !s.fall) {
      s.ride.v *= 0.9
      const off = (back ? Math.PI : 0) - s.ride.yaw
      s.ride.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * 0.07
      Object.assign(m, { picked: [], next: s.tick + 45 })
      return
    }
    if (r.won || !r.began || at[0] < X0 - 22) return
    const a = r.arrow
    if (!a.shown) {
      a.tip = [X0 + 30, TOP + 24, MID - 30]
      sendTo(a, s, 0.7)
      m.next = s.tick + 40
    }
    if (m.picked.length) return drags(r, m, s)
    const way = back ? -1 : 1
    const rest = middle(clamp(col + 2 * way, 0, LONG - 1), 2)
    follow(a, s, [rest[0], TOP + 5, rest[2] + 3])
    if (s.tick < m.next || (back ? col <= 0 : col >= LONG - 1)) return
    m.picked = pick(m, s, col, way, 1 + (2 - g.ways.length))
    m.since = s.tick
    m.n++
    if (m.picked.length) sendTo(a, s, 0.22)
    else m.next = s.tick + 20
  },
  shows: (r, s) => leapt(r.greens[0], s) !== null,
  goal: (r) => ({ have: TIMES - 1 - r.greens[0].ways.length + (r.won ? 1 : 0), need: TIMES, unit: 'green things' }),
  eye(r, s, own, shape) {
    const t = leapt(r.greens[0], s)
    if (t === null) return null
    // From the side: both ends of the way, and it flies over the window from one to the other.
    return over(own, framed({ at: [15, TOP + 27, MID + 118], aim: [15, TOP + 17, MID], up: [0, 1, 0], wide: 0.71 }, shape), Math.min(t / 14, (LEAP.shown - t) / 24))
  },
  draw(r, sink, s) {
    const m = mine(r)
    const t = leapt(r.greens[0], s)
    if (t !== null) movingWindow(sink, turned([0, TOP + 21, MID - 14], 0), 'Moving itself...', `${TIMES - 1 - r.greens[0].ways.length} of ${TIMES}`, t / LEAP.long, popped(t / 60), 6.4)
    if (!m.picked.length) return
    const u = clamp((s.tick - m.since) / 22 - 0.35)
    if (u <= 0) return
    const [low, high] = [corner(m.picked, Math.min), corner(m.picked, Math.max)]
    const from = sink.n
    // It grows from one corner, as such a frame does.
    const [w, d] = [(high[0] - low[0]) * u, (high[2] - low[2]) * u]
    marked(sink, turned([low[0] + w / 2, TOP + 0.25, low[2] + d / 2], 0), [w / 2, 0.35, d / 2], s.tick / 60, undefined, 0.13)
    coloured(sink, from)
  },
  bot(r, s) {
    const m = mine(r)
    const col = Math.floor((s.ride.at[0] - X0) / SIDE)
    const goal = r.greens[0].to
    const way = goal[0] < s.ride.at[0] ? -1 : 1
    const next = col + way
    if (next < 0 || next >= LONG) return { to: goal }
    return { to: middle(next, m.free[next]) }
  },
}
const corner = (picked: readonly number[], f: (a: number, b: number) => number): V3 => {
  const way = f === Math.min ? -1 : 1
  return [0, 1, 2].map((k) => (k === 1 ? TOP : picked.map((n) => middle(Math.floor(n / WIDE), n % WIDE)[k] + (way * SIDE) / 2).reduce((a, b) => f(a, b)))) as unknown as V3
}

/** The frame is pulled over them, stays there while one can still get off, and tk. */
function drags(r: Rules, m: Picking, s: State): void {
  const t = (s.tick - m.since) / 60
  const a = r.arrow
  const [low, high] = [corner(m.picked, Math.min), corner(m.picked, Math.max)]
  if (t < 0.22) follow(a, s, [low[0], TOP + 0.9, low[2]])
  else {
    const u = clamp((t - 0.13) / 0.36)
    a.tip = [low[0] + (high[0] - low[0]) * u, TOP + 0.9, low[2] + (high[2] - low[2]) * u]
  }
  if (t < (T.frame / r.pace) * patience(m)) return
  tk(a, s, 'tiles')
  const tiles = s.cast[TILES] as Tiles | undefined
  if (tiles) for (const n of m.picked) tiles.back[n] = s.tick + Math.round(T.away * 60)
  m.picked = []
  m.next = s.tick + Math.round((T.every * 60 * 0.45) / r.pace)
  sendTo(a, s, 0.4)
}
/** One where he is going to, later two or three; never one of the way that stays free. */
function pick(m: Picking, s: State, col: number, way: 1 | -1, most: number): number[] {
  const { at, v } = s.ride
  const next = Math.floor((at[0] + Math.max(6, v * 1.5) * way - X0) / SIDE)
  const ahead = way > 0 ? clamp(next, Math.max(0, col), LONG - 1) : clamp(next, 0, Math.min(LONG - 1, Math.max(0, col)))
  const row = clamp(Math.floor((at[2] - Z0) / SIDE), 0, WIDE - 1)
  const tiles = s.cast[TILES] as Tiles | undefined
  const may = (c: number, q: number): boolean => c >= 0 && c < LONG && q >= 0 && q < WIDE && q !== m.free[c] && q !== m.free[c - way] && !tiles?.back[no(c, q)]
  // One at first; each time across it dares one more.
  const many = most
  for (const c of [ahead, ahead + way, ahead - way]) for (const q of [row, row + 1, row - 1, row + 2, row - 2]) {
    if (!may(c, q)) continue
    const out = [no(c, q)]
    // The rest lies beside it, in one frame.
    for (const [x, y] of [[c + way, q], [c + 2 * way, q]] as const) if (out.length < many && may(x, y)) out.push(no(x, y))
      else break
    return out
  }
  return []
}
