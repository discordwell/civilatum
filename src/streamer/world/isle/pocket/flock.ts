import { Sink, stamp, turned, WORLD } from '../../../deadwatch/ending/mesh'
import { duckling, ox } from '../../cast'
import { diceOf } from '../../ride/dice'
import { say } from '../../ride/moments'
import { waterAt } from '../../ride/water'
import { DT, clamp, wrap } from '../../ride/tuning'
import type { Flock, Shot, State, Wheel, World } from '../../types'
import { ways } from './kind'
import { giftsOf } from './rules'

// They have heard a duck, and come. On both sides of him and behind him they go exactly where he went, over everything and off every edge, a moment later:
// each has his own place, so far behind him and so far to the right, and where it is narrow they all come into the middle.

type Row = readonly (readonly [behind: number, aside: number])[]
const DUCKS: Row = [[1, -2], [1.2, 2.1], [2.5, -3.2], [2.7, 3.3], [3, -1.2], [3.4, 1.3], [4.3, -2.6], [4.5, 2.7], [5.2, 0.1], [5.8, -1.7], [6.1, 1.8], [7, 0.3]]
const OXEN: Row = [[0.2, 4.4], [0.9, -4.6], [1.6, 9], [2.2, -9.2], [0.6, 13.4]]
/** The ducklings and the oxen: who is called by a duck, and who by a cowboy. */
export type Kin = 'flock' | 'herd'
const ROWS: Record<Kin, Row> = { flock: DUCKS, herd: OXEN }
/** A point of his way every so many metres. */
const POINT = 0.4
const LONG = Math.ceil(28 / POINT)
/** Metres behind him to the first in single file, and to each next one. */
const FILE: Record<Kin, readonly [number, number]> = { flock: [3, 1.4], herd: [5, 4.6] }
/** They talk while they walk, one after the other: ticks until one of them says something again, and until somebody answers him, and the most who do. An ox takes two
 * seconds over a moo. When each of them had said his own by the clock, three were always at it, and that was a hum without an end. */
const TALK: Record<Kin, { rests: readonly [number, number]; answers: readonly [number, number]; most: number }> = {
  flock: { rests: [170, 430], answers: [9, 24], most: 3 }, herd: { rests: [420, 900], answers: [150, 210], most: 1 },
}
/** Ticks one is there for once nobody quacks any more. */
const LEAVES = 330

type Me = Flock['all'][number]

/** One more, from beside the road a little ahead of him. */
export function call(s: State, r: Wheel, kin: Kin = 'flock'): void {
  const g = giftsOf(s)
  const f = (g[kin] ??= { path: [], all: [] })
  for (const d of f.all) d.leaves = 0
  if (f.all.length >= ROWS[kin].length) return
  const d = diceOf(s.seed + s.tick, kin)
  const { ahead, right } = ways(r)
  // He himself says that he is there; the others hold their tongues for a while.
  f.says = { tick: s.tick + TALK[kin].rests[0], who: 0, answers: 0, last: f.all.length, since: s.tick }
  // On the side on which its place is.
  const side = Math.sign(ROWS[kin][f.all.length]![1]) || 1
  const [a, b] = [7 + 5 * d() + Math.abs(r.v) * 0.5, side * (kin === 'herd' ? 7 + 4 * d() : 3.6 + 2.6 * d())]
  say(s, kin === 'herd' ? 'moo' : 'peep', 2, r.at, 0.8, kin === 'herd' ? 'ox' : 'duckling')
  f.all.push({ at: [r.at[0] + ahead[0] * a + right[0] * b, r.at[1], r.at[2] + ahead[2] * a + right[2] * b], yaw: r.yaw + side * 1.6, v: 0, hop: 0, vy: 6, tick: s.tick, leaves: 0 })
}

/** Where he belongs now: null as long as he who leads them has not gone that far. */
function placeOf(f: Flock, i: number, w: World, row: Row, tick: number): number[] | null {
  const [behind, aside] = row[i]!
  const k = Math.max(1, f.path.length - 1 - Math.round(behind / POINT))
  const [a, b] = [f.path[k - 1], f.path[k]]
  if (!a || !b) return null
  const l = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!) || 1
  const flies = b[1]! - (w.solid.under(b[0]!, b[1]! + 0.5, b[2]!)?.y ?? -Infinity) > 0.5
  // He came by here in the air. Where he has long been down again, or lies somewhere, nobody hangs up there and waits for him.
  if (flies && tick - b[3]! > 100) return [b[0]!, w.solid.under(b[0]!, b[1]!, b[2]!)?.y ?? b[1]!, b[2]!]
  if (flies) return [b[0]! - ((b[2]! - a[2]!) / l) * aside, b[1]!, b[2]! + ((b[0]! - a[0]!) / l) * aside]
  // Beside the road or a plank there may be nothing, or a wall: then nearer to the middle.
  for (const u of [1, 0.55]) {
    const x = b[0]! - ((b[2]! - a[2]!) / l) * aside * u, z = b[2]! + ((b[0]! - a[0]!) / l) * aside * u
    const y = w.solid.under(x, b[1]! + 1.6, z)?.y
    if (y !== undefined && Math.abs(y - b[1]!) < 1.1) return [x, y, z]
  }
  // No room beside him: in single file, and none of them between him and whoever looks.
  const [first, next] = FILE[row === OXEN ? 'herd' : 'flock']
  return f.path[Math.max(0, f.path.length - 1 - Math.round((first + i * next) / POINT))]!
}

export function stepFlock(s: State, w: World, kin: Kin = 'flock'): void {
  const g = s.gifts!, f = g[kin]
  // A red light stops them too.
  if (!f || (s.halt ?? 0) > s.tick) return
  const him = s.fall?.him.at ?? s.ride.at
  const last = f.path.at(-1)
  const y = him[1]
  if (!s.fall && (!last || Math.hypot(last[0]! - him[0], last[1]! - y, last[2]! - him[2]) > POINT)) {
    // Put somewhere else, they have lost him.
    if (last && Math.hypot(last[0]! - him[0], last[2]! - him[2]) > 12) f.path = []
    f.path.push([...[him[0], y, him[2]].map((v) => Math.round(v * 100) / 100), s.tick])
    if (f.path.length > LONG) f.path.shift()
  }
  const calls = kin === 'herd' ? s.top?.id === 'cowboy' : g.in?.kind === 'duck'
  f.all.forEach((d, i) => {
    if (!calls && !d.leaves) d.leaves = s.tick + LEAVES + i * 9
    const age = s.tick - d.tick
    // He has fallen: they stand where they are, and look.
    const to = s.fall || d.leaves || age < 26 ? null : placeOf(f, i, w, ROWS[kin], s.tick)
    const [x, , z] = d.at
    if (to) {
      const [dx, dz] = [to[0]! - x, to[2]! - z], far = Math.hypot(dx, dz)
      // However fast he is, they are no more than a step behind their place.
      const fast = Math.min(far * 9, 9 + far * 5, 36) * DT
      if (far > 0.05) {
        const u = Math.min(1, fast / far)
        d.v = (far * u) / DT
        d.at = [x + dx * u, d.at[1], z + dz * u]
        if (far > 0.15) d.yaw = wrap(d.yaw + wrap(Math.atan2(-dz, dx) - d.yaw) * 0.25)
        d.hop += Math.min(fast, far) * (kin === 'herd' ? 0.19 : 0.42)
      }
      // In the air where he was in the air.
      const ground = w.solid.under(d.at[0], Math.max(to[1]!, d.at[1]) + 1.2, d.at[2])?.y ?? -Infinity
      if (to[1]! > ground + 0.5 && far < 5) {
        d.vy = clamp((to[1]! - d.at[1]) / DT, -14, 14)
        d.at = [d.at[0], d.at[1] + (to[1]! - d.at[1]) * 0.5, d.at[2]]
        return
      }
    } else if (s.fall) [d.v, d.yaw] = [0, wrap(d.yaw + wrap(Math.atan2(z - him[2], him[0] - x) - d.yaw) * 0.1)]
    else if ((d.v = 0) || d.leaves) d.yaw = wrap(d.yaw + Math.sin(s.tick / 14 + i * 2) * 0.045)
    // On his own feet, or paddling.
    d.vy = Math.max(-16, d.vy - 20 * DT)
    let ny = d.at[1] + d.vy * DT
    const ground = w.solid.under(d.at[0], d.at[1] + 1.2, d.at[2])?.y ?? -Infinity
    const water = waterAt(w, d.at[0], d.at[2])
    const floor = Math.max(ground, water === null ? -Infinity : water - 0.12)
    if (ny <= floor) [ny, d.vy] = [floor, 0]
    d.at = [d.at[0], ny, d.at[2]]
  })
  if (calls && !s.fall) talks(s, f, kin)
  f.all = f.all.filter((d) => (!d.leaves || s.tick < d.leaves) && d.at[1] > -60)
  if (!f.all.length && !calls) g[kin] = null
}

function talks(s: State, f: Flock, kin: Kin): void {
  const { rests, answers, most } = TALK[kin]
  const dice = diceOf(s.seed + s.tick, 'talk')
  const between = ([a, b]: readonly [number, number]): number => Math.round(a + (b - a) * dice())
  const now = (f.says ??= { tick: s.tick + between(rests), who: 0, answers: 0, last: 0, since: -1e6 })
  if (s.tick < now.tick || !f.all.length) return
  const last = now.who % f.all.length, d = f.all[last]!
  say(s, kin === 'herd' ? 'moo' : 'peep', 1, d.at, 0.35 + 0.25 * dice(), kin === 'herd' ? 'ox' : 'duckling')
  // While he stands about there is less to say.
  const slow = Math.abs(s.ride.v) < 0.5 ? 1.7 : 1
  f.says = { who: last + 1 + Math.floor(dice() * 3), last, since: s.tick, ...(now.answers ? { tick: s.tick + between(answers), answers: now.answers - 1 }
    : { tick: s.tick + Math.round(between(rests) * slow), answers: dice() < 0.55 ? 1 + Math.floor(dice() * most) : 0 }) }
}

/** Each of them in every pose he is ever seen in, made once: a dozen drawn anew took 2.4 ms of a picture, stamped they take 0.5. */
const poses = new Map<string, Sink>()
const STEPS = 10, LOOKS = 0.55
function posed(kin: Kin, step: number, flies: boolean, calls: boolean, look: number, far: number): Sink {
  const [p, l] = [((Math.floor(step * STEPS) % STEPS) + STEPS) % STEPS, kin === 'herd' ? 0 : Math.max(-2, Math.min(2, Math.round(look / LOOKS)))]
  const name = [kin, p, flies, calls, l, far].join()
  let it = poses.get(name)
  if (!it) {
    it = new Sink()
    const [u, up] = [p / STEPS, flies ? 0.75 : 0]
    if (kin === 'herd') ox(it, WORLD, { step: u, run: 1, leap: up, ears: up, toss: calls ? 0.4 : 0, far })
    else duckling(it, WORLD, { step: u, jump: up * (p % 2 ? 1 : 0.55), call: Number(calls), look: l * LOOKS, far })
    it.data = it.data.slice(0, it.n)
    poses.set(name, it)
  }
  return it
}

export function drawFlock(sink: Sink, s: State, shot: Shot): void {
  const him = s.fall?.him.at ?? s.ride.at
  for (const kin of ['flock', 'herd'] as const) s.gifts?.[kin]?.all.forEach((d: Me, i) => {
    const far = Math.hypot(d.at[0] - shot.at[0], d.at[1] - shot.at[1], d.at[2] - shot.at[2])
    if (far > 130) return
    const age = s.tick - d.tick, left = d.leaves ? d.leaves - s.tick : 1e9
    const size = (kin === 'herd' ? 0.92 : 1.28) * Math.min(1, age / 12, left / 14) * (age < 24 ? 1 + 0.35 * Math.sin((age / 24) * Math.PI) : 1)
    if (size <= 0.02) return
    const flies = Math.abs(d.vy) > 1.5
    const says = s.gifts![kin]!.says
    // Whoever has just spoken has his mouth open; ducklings also when nobody hears them.
    const calls = (says?.last === i && s.tick - says.since < (kin === 'herd' ? 100 : 16)) || (kin === 'flock' && (d.leaves > 0 || Math.sin(s.tick / 9 + i * 1.7) > 0.72))
    // His eyes are on him who has the duck.
    const look = wrap(Math.atan2(d.at[2] - him[2], him[0] - d.at[0]) - d.yaw)
    stamp(sink, posed(kin, flies ? s.tick / 16 + i * 0.3 : d.hop, flies, calls, look, far > (kin === 'herd' ? 45 : 32) ? 1 : 0), turned(d.at, d.yaw), size)
  })
}
