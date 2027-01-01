import type { V3, Wheel, World } from '../types'
import { heightAt } from '../solid'
import type { Near } from './bodies'
import { groundAt, touching } from './ground'
import { wrap } from './tuning'
import { waterAt } from './water'

// The way past whatever stands in his way, for onward.ts: a net of steps before him and to both sides, laid along the way he was going, and the shortest line through it that never leads back. Where there is none he is in a corner.

/** Metres from one step to the next; so many of them ahead, and to either side. */
const STEP = 0.8, AHEAD = 11, ASIDE = 13
/** A wall may slant back a little: along it he may come so many steps behind where he began, each dear; but where he goes now is never farther round than that, in radians. */
const BEHIND = 4, DEAR = 3.5
export const ROUND = 1.78
const WIDE = 2 * ASIDE + 1, FIRST = BEHIND * WIDE + ASIDE
/** To get round to a side costs so many steps more than to get past. In a bay with no way past at all he goes along it, if it is that many steps wide at least: it may lead out again at its side. */
const OUT = 7, BAY = 6
/** So near to where he has not got through he does not try again. */
const SHUT = 0.75
/** What is no ground for him: so much higher or lower from one step to the next, near the rim so much lower; and from so much lower on he would rather not. */
const UP = 0.52, DOWN = 2.4, RIM = 1.1, RATHER = 0.8
/** So far he lets himself down where there is nothing else: off a shed, into the grass. */
export const DARES = 6.5
/** Where he may roll along: what lies so much lower is nothing but cliff and clouds, and beyond the rim so much is enough; farther in than that there is no gap in the land either; and so far from the edge he keeps. */
const DEEP = 9, LIP = 1.5, INLAND = 30
export const KEEPS = 3.2

/** Whoever is there is over the edge, unless something reaches out over it: a stone, a plank. */
export function gone(w: World, near: readonly Near[], x: number, y: number, z: number): boolean {
  const e = w.map.edge?.(x, z) ?? INLAND, h = e < INLAND ? heightAt(w.land, x, z) : y
  if (e >= INLAND || (e > 0 && h > y - DEEP)) return false
  const g = groundAt(w, near, x, y + 1.5, z)
  return !g || g.y < y - (e > 0 ? DEEP : LIP)
}
/** Near the edge he keeps off it. */
const over = (w: World, near: readonly Near[], x: number, y: number, z: number, keeps: number): boolean =>
  w.map.edge!(x, z) < INLAND && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => gone(w, near, x + a! * keeps, y, z + b! * keeps))

/** His wheel and he on top of it, as walls.ts pushes them out of things, and a hand wider; and how high a kerb he rolls up. */
const BALLS = [[0.94, 0.62], [1.57, 0.48], [2.75, 0.45]] as const, KERB = 0.4
/** Can he be there, coming from a step beside it at that height: the height he has then, or null. `mid`: half way there. */
export function stands(w: World, near: readonly Near[], x: number, from: number, z: number, keeps: number, swims: boolean, mid?: readonly [x: number, z: number], down = DOWN): number | null {
  const g = groundAt(w, near, x, from + 1.2, z)
  // The end of a plank is no slope, however low it is.
  const half = g && mid ? groundAt(w, near, mid[0], from + 1.2, mid[1])?.y ?? from : null
  if (g && half !== null && (g.y - half > KERB - 0.01 || half - from > KERB - 0.01)) return null
  if (!g || g.y > from + UP || g.y < from - (keeps && w.map.edge && w.map.edge(x, z) < INLAND ? RIM : down) || g.n[1] < 0.72) return null
  if (!swims) { const water = waterAt(w, x, z); if (water !== null && water > g.y + 1.1) return null }
  // He comes there at the height he has now, and only then goes down.
  for (const foot of g.y < from - 0.35 ? [from, g.y] : [g.y]) for (const [up, size] of BALLS) for (const c of touching(w, near, [x, foot + up, z], size)) {
    if ((c.wall ? c.wall.high : c.at[1]) < foot + KERB || (!c.wall && !c.who && c.n[1] > 0) || (c.wall?.back && c.wall.low > foot + 1.2)) continue
    return null
  }
  return keeps && over(w, near, x, g.y, z, keeps) ? null : g.y
}

const half = ([a, b]: readonly [number, number], x: number, z: number): readonly [number, number] => [(a + x) / 2, (b + z) / 2]
/** Straight there, with nothing in between. */
export function straight(w: World, near: readonly Near[], a: V3, b: V3, keeps: number, swims: boolean, down = DOWN): boolean {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(d / (STEP * 0.8))
  let y = a[1]
  for (let i = 1; i <= n; i++) {
    const on = (k: number): [number, number] => [a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n], [x, z] = on(i)
    const at = stands(w, near, x, y, z, keeps, swims, on(i - 0.5), down)
    if (at === null) return false
    y = at
  }
  return true
}

export interface Past { /** All of the way, step by step. */ line: V3[]; /** It leads past nothing, only along it, as far to a side as it goes. */ bay?: true; /** Where he goes first, and there is nothing in between. */ to: V3; /** Which side of his way that lies on: 1 left, -1 right, 0 straight on. */ side: 1 | -1 | 0; /** All of it is straight on. */ clear: boolean }
/** From `o` on, `way` is the way he was going. `side`: round by that side he is already, and turns back to the other for no more than two steps. `shut`: there he has tried it, and does not get through, whatever it looks like. */
export function past(w: World, near: readonly Near[], r: Wheel, from: V3, way: number, side: 1 | -1 | 0, keeps: number, shut: readonly V3[] = [], down = DOWN): Past | null {
  const swims = r.wet > 0.2, c = Math.cos(way), n = -Math.sin(way)
  // On a steep bank he hangs over the ground that is under him.
  const o: V3 = [from[0], Math.min(from[1], groundAt(w, near, from[0], from[1] + 0.3, from[2])?.y ?? from[1]), from[2]]
  const place = (i: number): readonly [number, number] => { const f = (Math.floor(i / WIDE) - BEHIND) * STEP, l = ((i % WIDE) - ASIDE) * STEP; return [o[0] + c * f + n * l, o[2] + n * f - c * l] }
  const ys = new Float32Array(WIDE * (AHEAD + BEHIND + 1)).fill(NaN), cost = new Float32Array(ys.length).fill(Infinity), prev = new Int16Array(ys.length).fill(-1), done = new Uint8Array(ys.length)
  const open: number[] = [FIRST]
  ys[FIRST] = o[1]
  cost[FIRST] = 0
  /** As far along it as he sees. */
  const leads = (i: number): Past | null => {
    const line: number[] = []
    for (let j = i; j >= 0; j = prev[j]!) line.push(j)
    line.reverse()
    const at = (j: number): V3 => { const [x, z] = place(j); return [x, ys[j]!, z] }
    let to = line[1] ?? i
    for (let j = line.length - 1; j > 1; j -= Math.max(1, Math.floor(j / 6))) if (straight(w, near, o, at(line[j]!), keeps, swims, down)) { to = line[j]!; break }
    const [x, , z] = at(to), turn = Math.abs(wrap(Math.atan2(o[2] - z, x - o[0]) - way))
    return turn > ROUND ? null : { line: line.slice(1).map(at), to: at(to), side: Math.sign((to % WIDE) - ASIDE) as 1 | -1 | 0, clear: line.every((j) => (j % WIDE) === ASIDE) }
  }
  let widest = FIRST
  const guess = (i: number): number => { const f = AHEAD + BEHIND - Math.floor(i / WIDE), l = ASIDE - Math.abs((i % WIDE) - ASIDE); return Math.min(f, l + OUT) }
  while (open.length) {
    let k = 0
    for (let j = 1; j < open.length; j++) if (cost[open[j]!]! + guess(open[j]!) < cost[open[k]!]! + guess(open[k]!)) k = j
    const i = open[k]!
    open[k] = open.at(-1)!
    open.pop()
    if (done[i]) continue
    done[i] = 1
    const f = Math.floor(i / WIDE) - BEHIND, l = (i % WIDE) - ASIDE
    if (f === AHEAD || Math.abs(l) === ASIDE) {
      return leads(i)
    }
    if (Math.abs(l) > Math.abs((widest % WIDE) - ASIDE)) widest = i
    for (const [df, dl, costs] of [[1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, DEAR], [-1, -1, DEAR]] as const) {
      const nl = l + dl
      if ((side && nl * side < -2) || f + df < -BEHIND) continue
      const j = (f + df + BEHIND) * WIDE + nl + ASIDE
      if (done[j]) continue
      if (Number.isNaN(ys[j]!)) {
        const [x, z] = place(j)
        if (shut.some((q) => Math.hypot(q[0] - x, q[2] - z) < SHUT)) { ys[j] = Infinity; continue }
        // He stands nearer to a wall or to the edge than he would go: his first step may lead out of there.
        ys[j] = stands(w, near, x, ys[i]!, z, i === FIRST ? Math.min(keeps, 1.2) : keeps, swims, half(place(i), x, z), down) ?? Infinity
      }
      if (ys[j] === Infinity) continue
      const sum = cost[i]! + costs + Math.max(0, ys[i]! - ys[j]! - RATHER) * 3
      if (sum < cost[j]!) { cost[j] = sum; prev[j] = i; open.push(j) }
    }
  }
  const bay = Math.abs((widest % WIDE) - ASIDE) >= BAY ? leads(widest) : null
  return bay && { ...bay, bay: true }
}

/** Down from a roof, where there is no other way: he rolls so far to its brink, and flies so far beyond it; so deep he leaps, and so far from the edge of the alp. */
const LEAP = { rolls: 7, flies: [1.6, 2.6, 3.6], deep: 14, rim: 14 } as const
/** Which way he leaps down from here: where it is not deep, not far, and not far round from the way he was going; and never farther than a right angle; null: nowhere. `not`: that way he has tried it. */
export function leaps(w: World, near: readonly Near[], r: Wheel, way: number, not: readonly number[] = []): number | null {
  const o = r.at, free = (x: number, y: number, z: number): boolean => !BALLS.some(([up, size]) => touching(w, near, [x, y + up, z], size).some((c) => (c.wall ? c.wall.high : c.at[1]) > y + KERB))
  let [best, least]: [number | null, number] = [null, Infinity]
  for (let k = -6; k <= 6; k++) {
    const a = wrap(way + (k * Math.PI) / 12), c = Math.cos(a), n = -Math.sin(a)
    if (not.some((b) => Math.abs(wrap(b - a)) < 0.2)) continue
    let y = o[1], brushes = 0
    for (let d = 0.5; d <= LEAP.rolls; d += 0.5) {
      const x = o[0] + c * d, z = o[2] + n * d, g = groundAt(w, near, x, y + 0.6, z)
      if (g && g.y > y + KERB) break
      // What he leans against already he may brush past, but rather not.
      if (!free(x, y, z)) { if (d > 1.5) break; brushes = 8 }
      if (g && g.y > y - DOWN) { y = g.y; continue }
      const lands = LEAP.flies.map((f) => { const [u, v] = [x + c * f, z + n * f], b = groundAt(w, near, u, y + 0.6, v); return b && b.n[1] > 0.72 && free(u, y, v) && (w.map.edge?.(u, v) ?? INLAND) > LEAP.rim && waterAt(w, u, v) === null ? y - b.y : Infinity }), falls = lands.filter(Number.isFinite), deep = falls.length > 1 ? Math.max(...falls) : Infinity
      if (deep <= LEAP.deep && deep + d * 0.3 + Math.abs(k) * 0.3 + brushes < least) [best, least] = [a, deep + d * 0.3 + Math.abs(k) * 0.3 + brushes]
      break
    }
  }
  return best
}

/** Out of a dead end: a net of such steps, so far all round; and how many of its points he goes to one after the other at a time. */
const EXIT = { step: 1.6, far: 27, each: 2 } as const
/** The shortest way to so far from here, point by point, never farther round than a right angle from `way`; null: there is none, he is shut in, or up on something. It is looked for once, while he stands. */
export function wayOut(w: World, near: readonly Near[], r: Wheel, way: number): V3[] | null {
  const n = Math.ceil(EXIT.far / EXIT.step), side = 2 * n + 1, mid = n * side + n, o = r.at, ys = new Float32Array(side * side).fill(NaN), from = new Int16Array(side * side).fill(-1)
  const place = (i: number): readonly [number, number] => [o[0] + ((i % side) - n) * EXIT.step, o[2] + (Math.floor(i / side) - n) * EXIT.step]
  ys[mid] = o[1]
  for (let all = [mid], at = 0; at < all.length; at++) {
    const i = all[at]!, here = place(i)
    if (Math.hypot(here[0] - o[0], here[1] - o[2]) > EXIT.far - EXIT.step) {
      const line: V3[] = []
      for (let j = i; j !== mid && j >= 0; j = from[j]!) { const [x, z] = place(j); line.push([x, ys[j]!, z]) }
      return line.reverse().filter((_, k, l) => k % EXIT.each === EXIT.each - 1 || k === l.length - 1)
    }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const [u, v] = [(i % side) + a, Math.floor(i / side) + b], j = v * side + u
      if (u < 0 || v < 0 || u >= side || v >= side || !Number.isNaN(ys[j]!) || Math.abs(wrap(Math.atan2(-b, a) - way)) > ROUND) continue
      const [x, z] = place(j), y = stands(w, near, x, ys[i]!, z, i === mid ? 0.45 : 1.2, false, half(here, x, z))
      // From another side it may still be open.
      if (y === null) continue
      ys[j] = y
      from[j] = i
      all.push(j)
    }
  }
  return null
}
