import { dice } from '../../../deadwatch/ending/mesh'
import { atIn, block, box, hex, mul, turned, within, type Frame, type RGB, type Sink, type V3 } from '../../cast/paint'
import { flake } from '../../isle/pocket/smoke'
import { clamp } from '../../land/noise'
import { write } from '../../signs'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { LINE } from './gate'
import { trackAt } from './line'
import { HE, type Race } from './race'
import { WHO, type Who } from './racerdraw'
import { frameOf, racersOf } from './racers'

// Behind the line, where whoever comes over it looks: a board that jumps up as the first one is home, with his face on it as large as a door, and under it all the others in the order in which they came in, he
// with a yellow ring round him. And whoever has won stands in a fountain of paper, so that one sees for whom it is.

const INK: RGB = [0.19, 0.125, 0.21], PAPER: RGB = [1, 0.965, 0.87], GOLD: RGB = [1, 0.72, 0.08], WOOD: RGB = [0.72, 0.5, 0.3]
const FEATHERS = hex(0xffcc19), BILL = hex(0xff7a1c), FUR = hex(0xc98a52), CREAM = hex(0xffe6bd), EAR = hex(0xf39a92), SHELL = hex(0xffc21a), RED = hex(0xe0322f)
/** Half as wide and as high as it is, and how high its middle; ticks in which it gets up, and for which it stays after he is home. */
const [WIDE, HIGH, UP] = [2.75, 2.35, 3.3], RISES = 26
const PAPERS: readonly RGB[] = [GOLD, hex(0xfff5d7), hex(0xff5d86), hex(0x35a9f0), hex(0x2fcf7a)]

/** Round, flat on the board: so far to the right and up on it, and over it. */
function disc(s: Sink, f: Frame, x: number, y: number, r: number, c: RGB, over: number, tall = 1, from = 0, to = 1): void {
  const n = r > 0.3 ? 18 : 10, o = atIn(f, [x, y, over])
  const p = (i: number): V3 => { const a = (from + ((to - from) * i) / n) * 2 * Math.PI; return atIn(f, [x + Math.cos(a) * r, y + Math.sin(a) * r * tall, over]) }
  for (let i = 0; i < n; i += 2) s.quad(o, p(i), p(i + 1), p(Math.min(n, i + 2)), f.z, c, STUFF.flat)
}
/** Whose face it is one sees from afar by what he has on his head. */
function face(s: Sink, f: Frame, who: Who | 'mouse', x: number, y: number, r: number, over: number): void {
  const at = (dx: number, dy: number, k: number, c: RGB, up: number, tall = 1, from = 0, to = 1): void => disc(s, f, x + dx * r, y + dy * r, k * r, c, over + up * 0.012, tall, from, to)
  if (who === 'mouse') {
    for (const k of [-1, 1]) { at(k * 0.86, 0.5, 0.52, FUR, 0); at(k * 0.86, 0.5, 0.34, EAR, 1) }
    at(0, -0.05, 0.88, FUR, 2)
    at(0, -0.42, 0.52, CREAM, 3, 0.8)
    at(0, 0.16, 0.92, SHELL, 4, 0.92, 0, 0.5)
    at(0, 0.6, 0.2, RED, 5)
    for (const k of [-1, 1]) { at(k * 0.34, -0.1, 0.19, INK, 5, 1.15); at(k * 0.34 + 0.06, -0.02, 0.07, PAPER, 6) }
    at(0, -0.3, 0.13, INK, 5, 0.75)
    return at(0, -0.5, 0.24, RED, 4, 0.7, 0.5, 1)
  }
  at(0, 0, 0.92, FEATHERS, 0)
  at(0, -0.36, 0.52, BILL, 3, 0.46)
  for (const k of [-1, 1]) { at(k * 0.36, 0.14, 0.17, INK, 3, 1.1); at(k * 0.36 + 0.05, 0.21, 0.06, PAPER, 4) }
  if (who === 'one') { at(0, 0.3, 0.95, hex(0x18b39b), 4, 0.8, 0, 0.5); at(0, 0.34, 0.95, hex(0xfff5d7), 5, 0.1) }
  else if (who === 'tub') for (const [dx, dy, k] of [[-0.45, 0.82, 0.32], [0.05, 1, 0.4], [0.5, 0.8, 0.3]] as const) at(dx, dy, k, hex(0xf4fdff), 4)
  else if (who === 'shoe') { at(0, 0.34, 0.9, RED, 4, 0.75, 0, 0.5); at(0.42, 0.36, 0.7, hex(0xb5201f), 5, 0.2) }
  else if (who === 'trolley') { for (const k of [-1, 1]) at(k * 0.38, 0.14, 0.32, INK, 5, 0.75); at(0, 0.2, 0.6, INK, 5, 0.1) }
  else for (const k of [-1, 1]) { at(k * 0.38, 0.14, 0.34, INK, 4); at(k * 0.38, 0.14, 0.25, hex(0xdff1f5), 5); at(k * 0.38, 0.14, 0.12, INK, 6) }
}
const named = (i: number): Who | 'mouse' => (i === HE ? 'mouse' : WHO[i]!)

/** All six in their order: who is home, and behind them the others as they come. */
function rowOf(race: Race, gone: readonly number[]): number[] {
  const home = race.home ?? [], far = (i: number): number => (i === HE ? race.gone : gone[i]! - race.from[i]!)
  return [...home, ...[HE, ...gone.keys()].filter((i) => !home.includes(i)).sort((a, b) => far(b) - far(a))]
}

function sheet(s: Sink, f: Frame, row: readonly number[], t: number): void {
  block(s, f, [WIDE, HIGH, 0.07], PAPER, 0.05, STUFF.card)
  const on = within(f, turned([0, 0, 0.085], 0))
  // Rays behind whoever is first, and they turn.
  const [x, y] = [-0.85, 0.62]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI + t * 0.25, b = a + 0.26, r = 1.62, p = (q: number, l: number): V3 => atIn(on, [x + Math.cos(q) * l, y + Math.sin(q) * l, 0.002])
    s.quad(p(a, 0.2), p(a, r), p(b, r), p(b, 0.2), on.z, i % 2 ? hex(0x9adcf5) : hex(0x4fb2e8), STUFF.flat)
  }
  const hop = Math.abs(Math.sin(t * 5)) * 0.08
  face(s, on, named(row[0]!), x, y + hop, 1.08, 0.02)
  write(s, within(on, turned([1.5, 0.62, 0.02], 0)), '1', { high: 1.9, fat: 1.25, colour: INK, seed: 1, middle: true, stuff: STUFF.flat })
  for (const [k, i] of row.slice(1).entries()) {
    const at = (k - 2) * 1.02, his = i === HE
    if (his) disc(s, on, at, -1.34, 0.62, SHELL, 0.004)
    face(s, on, named(i), at, -1.3, his ? 0.42 : 0.34, 0.02)
    write(s, within(on, turned([at, -2.04, 0.02], 0)), String(k + 2), { high: 0.36, fat: 1.1, colour: his ? RED : INK, seed: k, middle: true, stuff: STUFF.flat })
  }
}

/** Ticks for which paper flies up round whoever has won. */
const FOUNTAIN = 230
function fountain(s: State, race: Race): void {
  if (race.is !== 'after') return
  const duck = race.first >= 0 ? racersOf(s)!.all[race.first] : null, him = s.fall?.him.at ?? s.ride.at
  if (duck) flies(frameOf(duck).o, s.tick - race.since, 90)
  // Whoever is home has some of it too, whatever he came in as.
  if (race.came) flies(him, s.tick - race.came, race.won ? 90 : 36)
}
function flies(o: V3, t: number, many: number): void {
  if (t > FOUNTAIN + 100) return
  for (let i = 0; i < many; i++) {
    const life = 100, born = Math.floor((dice(i * 3.1) * FOUNTAIN) / 1), age = t - born
    if (age < 0 || age > life) continue
    const u = age / 60, a = dice(i * 7.7) * 6.283, out = 0.7 + 2.2 * dice(i * 1.9), v = 6.4 + 3 * dice(i * 5.3), y = 1.6 + v * u - 5.2 * u * u
    if (y < 0.1) continue
    const p: V3 = [o[0] + Math.cos(a) * out * u, o[1] + y, o[2] + Math.sin(a) * out * u], f = turned([0, 0, 0], i + u * 6, u * 7 + i, i)
    flake(p, mul(f.x, 0.17), 0.12, u * 3 + i, PAPERS[i % PAPERS.length]!, clamp((life - age) / 20))
  }
}

interface Board { up: number }
export function raceboard(site: Site): void {
  const { at: [x, , z], yaw } = trackAt(LINE + 17, 9.6), foot: V3 = [x, site.land(x, z), z]
  // On the right, where he does not stand before it; its face to whoever comes over the line, and a little towards the road.
  const stand = turned(foot, yaw - Math.PI / 2 + 0.3)
  site.actor({
    id: 'rally.board', at: foot, wakes: 330, seen: 200,
    begin: () => ({ up: 0 }),
    step(me, s) {
      const race = racersOf(s)?.race, on = race?.is === 'after'
      me.up = clamp(me.up + (on ? 1 / RISES : -1 / 40))
    },
    draw(me, sink, s) {
      const all = racersOf(s)
      if (!all) return
      fountain(s, all.race)
      if (!me.up) return
      // It lies on its back in the grass, jumps up, and swings a little.
      const u = me.up, a = -(Math.PI / 2 - 0.1) * (1 - u) ** 2 + 0.16 * Math.sin(u * 9) * (1 - u), f = within(stand, turned([0, 0.1, 0], 0, a))
      for (const k of [-1, 1]) box(sink, within(f, turned([k * (WIDE - 0.5), UP * 0.5, -0.12], 0)), [0.09, UP * 0.5 + 0.4, 0.07], WOOD, STUFF.wood)
      sheet(sink, within(f, turned([0, UP, 0], 0)), rowOf(all.race, all.all.map((r) => r.gone)), s.tick / 60)
    },
  } satisfies Actor<Board>)
}
