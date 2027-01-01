import { add, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { duckling, ox } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { sized } from '../../cast/paint'
import { uncut } from '../../draw/kept'
import { diceOf } from '../../ride/dice'
import { say } from '../../ride/moments'
import { DT, clamp, wrap } from '../../ride/tuning'
import { folderOf } from '../cursor/state'
import type { Flock, Frame, Shot, State, V3, Wheel, World } from '../../types'
import { SKY } from '../sky'
import { hop } from './hop'
import { ways } from './kind'
import { GATE, giftsOf } from './rules'
import { afloat, ashore, eyes, jumps, stays } from './shore'
import { smoke } from './smoke'

// They have heard a duck, and come. On both sides of him and behind him they go exactly where he went, over everything and off every edge, a moment later:
// each has his own place, so far behind him and so far to the right, and where it is narrow they all come into the middle.

type Row = readonly (readonly [behind: number, aside: number])[]
/** Before him, beside him and a little behind, and none close before whoever looks on. */
const DUCKS: Row = [[0.4, -2], [0.6, 2.1], [1.4, -3.2], [1.6, 3.3], [-1.9, -3], [-1.7, 3.1], [-3.4, -2], [-3.1, 2.2], [2.2, -4.5], [2.4, 4.6], [-4.4, -3.7], [-4.1, 3.9]]
/** The oxen run before him, on both sides of the road and one in the middle of it, far ahead: behind him they would run through whoever looks on. */
const OXEN: Row = [[-2.6, 4.7], [-1.9, -4.8], [-8.4, 5.7], [-7.6, -5.9], [-13, 1.7]]
/** High up in the air they come closer, over each other, so that one sees all five: ahead of him, to his right, and up. */
const ALOFT = [[2.6, 5, 0.3], [2, -4.4, -1.4], [7, 6, 3.2], [6.4, -4.8, 3.5], [3.6, 1.6, -4.4]] as const
/** The ducklings and the oxen: who is called by a duck, and who by a cowboy. */
export type Kin = 'flock' | 'herd'
const ROWS: Record<Kin, Row> = { flock: DUCKS, herd: OXEN }
/** A point of his way every so many metres. */
const POINT = 0.4
const LONG = Math.ceil(28 / POINT)
/** Metres behind him to the first in single file, and to each next one. */
const FILE: Record<Kin, readonly [number, number]> = { flock: [3, 1.4], herd: [10, 4.4] }
/** They talk while they walk, one after the other: ticks until one of them says something again, and until somebody answers him, and the most who do. An ox takes two
 * seconds over a moo. When each of them had said his own by the clock, three were always at it, and that was a hum without an end. */
const TALK: Record<Kin, { rests: readonly [number, number]; answers: readonly [number, number]; most: number }> = {
  flock: { rests: [170, 430], answers: [9, 24], most: 3 }, herd: { rests: [420, 900], answers: [150, 210], most: 1 },
}
/** Of how far to the side of him, and how far ahead, he tries it one after the other. */
const BESIDE = [[1, 0], [0.55, 0]] as const, TRIES = [[1, 1], [1, 0.4], [0.55, 0.4], [1, 0], [0.55, 0]] as const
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

/** Where he belongs now: null as long as he who leads them has not gone that far. `alone`: on this side of him only, 1 his right, and those who have their place on the other one behind them. */
function placeOf(f: Flock, i: number, w: World, row: Row, tick: number, alone = 0): number[] | null {
  const [behind, own] = row[i]!, aside = !alone || Math.sign(own) === alone ? own : -own * 1.9, before = Math.max(0, -behind)
  const k = Math.max(1, f.path.length - 1 - Math.round((behind + before) / POINT))
  const [a, b] = [f.path[k - 1], f.path[k]]
  if (!a || !b) return null
  const l = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!) || 1, [on, off] = [((b[0]! - a[0]!) / l) * before, ((b[2]! - a[2]!) / l) * before]
  const flies = b[1]! - (w.solid.under(b[0]!, b[1]! + 0.5, b[2]!)?.y ?? -Infinity) > 0.5
  // He came by here in the air. Where he has long been down again, or lies somewhere, nobody hangs up there and waits for him.
  if (flies && tick - b[3]! > 100) return [b[0]!, w.solid.under(b[0]!, b[1]!, b[2]!)?.y ?? b[1]!, b[2]!]
  if (flies) {
    // On the sea they go on it, and past its end; not at all heights over what lies at the bottom.
    const under = Math.max(w.solid.under(b[0]!, b[1]!, b[2]!)?.y ?? b[1]! - 20, afloat(w, b[0]!, b[2]!, row === OXEN))
    const u = row === OXEN ? clamp((b[1]! - under - 3) / 5) : 0, [fore, to, up] = ALOFT[i % ALOFT.length]!
    const side = aside + (to - aside) * u, far = before + (fore - before) * u, [x, z] = [(b[0]! - a[0]!) / l, (b[2]! - a[2]!) / l]
    return [b[0]! + x * far - z * side, b[1]! + up * u, b[2]! + z * far + x * side]
  }
  // Beside the road or a plank there may be nothing, or a wall: then nearer to the middle.
  for (const [u, v] of before ? TRIES : BESIDE) {
    const x = b[0]! + on * v - ((b[2]! - a[2]!) / l) * aside * u, z = b[2]! + off * v + ((b[0]! - a[0]!) / l) * aside * u
    const y = w.solid.under(x, b[1]! + 1.6 + before * v * 0.35, z)?.y
    if (y !== undefined && Math.abs(y - b[1]!) < 1.1 + before * v * 0.3) return [x, y, z]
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
  // One looks at him from beside the road, and at what has just come after him through the flap (isle/cursor/view.ts): there nobody stands before him.
  const it = folderOf(s), alone = it?.in ? -Math.sign(it.from[2]) : 0
  const called = kin === 'herd' ? s.top?.id === 'cowboy' : g.in?.kind === 'duck' || (g.lone ?? 0) > s.tick
  // He has rolled into the climb: they stand before its gate and look after him.
  const waits = s.held === GATE
  f.all.forEach((d, i) => {
    if (s.held === SKY && s.fall && !d.leaves) return outOfTheSky(d, i, s, w, s.fall, kin)
    if (waits && kin === 'herd' && s.stays) return looksAfter(d, i, s.stays, him)
    // The first ox has taken to him, and stays as long as the hat is on his head at all, whatever lies on top of it.
    const calls = waits || called || (i === 0 && kin === 'herd' && s.hats.includes('cowboy'))
    // Lost, out of the world or far behind: he comes after him out of the sky, as soon as there is somewhere to come down.
    if (calls && kin === 'herd' && !s.fall && !s.held && s.ride.kind === 'wheel' && !s.ride.air && (d.at[1] < -60 || Math.hypot(d.at[0] - him[0], d.at[2] - him[2]) > 90)) {
      const { ahead, right } = ways(s.ride), side = Math.sign(ROWS[kin][i]![1]) || 1, x = him[0] + ahead[0] * 7 + right[0] * side * 5, z = him[2] + ahead[2] * 7 + right[2] * side * 5
      const ground = w.solid.under(x, him[1] + 3, z)?.y
      if (ground !== undefined && Math.abs(ground - him[1]) < 3) {
        Object.assign(d, { at: [x, him[1] + 34, z], vy: 0, up: LONG_WAY + 1, leaves: 0 })
        say(s, 'moo', 2, d.at, 0.9, 'ox')
      }
    }
    // It only has to be on top again.
    d.leaves = calls ? 0 : d.leaves || s.tick + LEAVES + i * 9
    const age = s.tick - d.tick
    // He has fallen: they stand where they are, and look. And whoever has come down on his belly lies there for a moment.
    const flat = d.flat !== undefined && s.tick - d.flat < FLAT
    let to: readonly number[] | null = waits || s.fall || d.leaves || age < 26 || flat ? null : placeOf(f, i, w, ROWS[kin], s.tick, alone)
    if (kin === 'herd' && to && stays(d, i, s, w, (to = ashore(d, i, s, w, to)))) to = null
    const [x, , z] = d.at
    if (to) {
      const [dx, dz] = [to[0]! - x, to[2]! - z], far = Math.hypot(dx, dz)
      // However fast he is, they are no more than a step behind their place.
      const fast = Math.min(far * 9, jumps(d, s) || d.wet ? 9 : 9 + far * 5, 36) * DT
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
        // Not faster up than he would jump: on the ground again he had flown on, five metres high (2026-12-31).
        d.vy = clamp((to[1]! - d.at[1]) / DT, -14, 3)
        d.at = [d.at[0], d.at[1] + (to[1]! - d.at[1]) * (kin === 'herd' ? 0.12 : 0.5), d.at[2]]
        // An ox in the water has nothing under him either, and yet he does not fall.
        d.wet = kin === 'herd' && afloat(w, d.at[0], d.at[2], kin === 'herd') > d.at[1] - 0.6
        d.up = d.wet ? undefined : (d.up ?? 0) + 1
        return
      }
    } else if (s.fall) [d.v, d.yaw] = [0, wrap(d.yaw + wrap(Math.atan2(z - him[2], him[0] - x) - d.yaw) * 0.1)]
    else if ((d.v = 0) || d.leaves) d.yaw = wrap(d.yaw + Math.sin(s.tick / 14 + i * 2) * 0.045)
    // On his own feet, or paddling.
    d.vy = Math.max(-16, d.vy - 20 * DT)
    let ny = d.at[1] + d.vy * DT
    const ground = w.solid.under(d.at[0], d.at[1] + 1.2, d.at[2])?.y ?? -Infinity
    const sea = afloat(w, d.at[0], d.at[2], kin === 'herd') - 0.12, swims = kin === 'herd' && sea > ground
    let floor = Math.max(ground, sea)
    // In a bank and not in a hole: up onto it.
    if (floor === -Infinity) floor = w.solid.under(d.at[0], d.at[1] + 40, d.at[2])?.y ?? floor
    // Where all at once there is nothing under him he hangs in the air for a moment too long, as he himself does.
    if (floor === -Infinity && (d.up ?? 0) < HANGS) [ny, d.vy] = [d.at[1], 0]
    if (ny <= floor) {
      if (swims && d.vy < -4) say(s, 'splash', 1, [d.at[0], floor, d.at[2]], 0.9)
      d.wet = swims
      // An ox out of the sky: the ground shakes, and he is as flat as a rug.
      if (kin === 'herd' && (d.up ?? 0) > LONG_WAY) {
        d.flat = s.tick
        say(s, 'land', 2, [d.at[0], floor, d.at[2]], 0.9, 'ox')
        hop(w, s, d.at, 9, 4.5)
      }
      d.up = undefined
      // Water lifts, and does not throw.
      ;[ny, d.vy] = [d.wet ? Math.min(floor, Math.max(ny, d.at[1] + 0.05)) : floor, 0]
    } else if (d.up !== undefined || floor === -Infinity) d.up = (d.up ?? 0) + 1
    d.at = [d.at[0], ny, d.at[2]]
    // Whoever stands stands on all fours.
    if (kin === 'herd' && d.v < 0.7) d.hop += (Math.round(d.hop * 2) / 2 - d.hop) * 0.12
  })
  if ((called || f.all.some((d) => !d.leaves)) && !s.fall) talks(s, f, kin)
  f.all = f.all.filter((d) => (!d.leaves || s.tick < d.leaves) && (kin === 'herd' ? d.at[1] > -900 : d.at[1] > -60))
  if (!f.all.length && !called) g[kin] = null
}

/** Beside the gate, on the side where nothing hides them, they paddle on the spot and look after him. `f`: its middle, z to the right of whoever goes in. */
function looksAfter(d: Me, i: number, f: Frame, him: V3): void {
  const to = add(add(add(f.o, f.z, 8.8 + 2.4 * i), f.x, 1 + 2.5 * i), f.y, -1.6 - 1.2 * (i % 2))
  d.at = [0, 1, 2].map((k) => d.at[k]! + (to[k]! - d.at[k]!) * 0.2) as unknown as V3
  Object.assign(d, { v: 0, vy: 0, up: Math.max(25, (d.up ?? 0) + 1), leaves: 0, wet: undefined, yaw: wrap(d.yaw + wrap(Math.atan2(d.at[2] - him[2], him[0] - d.at[0]) - d.yaw) * 0.12) })
}

/** He falls out of the sky, and they with him, each in his place round him. */
function outOfTheSky(d: Me, i: number, s: State, w: World, { him, from: { yaw } }: NonNullable<State['fall']>, kin: Kin): void {
  const [behind, aside] = ROWS[kin][i]!, [fore, to, up] = kin === 'herd' ? ALOFT[i % ALOFT.length]! : [-behind, aside, 0.4 * (i % 3)]
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)], [x, y, z]: V3 = [him.at[0] + c * fore + n * to, him.at[1] + up, him.at[2] - n * fore + c * to]
  // Whoever is lower than he is down first, and not through the ground.
  const at: V3 = [x, Math.max(y, w.solid.under(x, y + 40, z)?.y ?? y), z]
  // Wherever he is: through the same hole, or he still stood at the end of the sea and looked after him.
  d.at = Math.hypot(at[0] - d.at[0], at[1] - d.at[1], at[2] - d.at[2]) > 20 ? at : [d.at[0] + (at[0] - d.at[0]) * 0.2, at[1], d.at[2] + (at[2] - d.at[2]) * 0.2]
  Object.assign(d, { yaw, v: 0, vy: him.v[1], up: (d.up ?? 0) + 1 })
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

/** Ticks he has to have been in the air to come down on his belly, and for which he lies there. */
const LONG_WAY = 70, FLAT = 34
/** Ticks: as long as the arrow lets him stand on nothing (isle/cursor/boxes.ts). */
const HANGS = 24

/** So far beside the line from the eye to him a duck is out of the way, and so much of that while he is only as high as the wheel; metres a second he goes there in, and nearer than that to the eye there is nothing to see but him. */
const CLEAR = { by: 1.7, low: 0.35, goes: 7, lens: 2.6 }
/** How far each has stepped aside, to the right of the line. It is only how he is drawn: the rules know nothing of an eye. */
const stepped = new WeakMap<Me, { tick: number; by: number }>()
/** Nobody walks between the eye and him: whoever would be before him is drawn beside the line there (a stranger at the foot of the mountain had seen the backs of ducks for fifteen seconds, 2026-12-31). */
function outOfTheWay(d: Me, tick: number, tall: number, { at: eye }: Shot, him: V3): V3 {
  const [dx, dz] = [him[0] - eye[0], him[2] - eye[2]], l = Math.hypot(dx, dz) || 1, [x, z] = [d.at[0] - eye[0], d.at[2] - eye[2]]
  const u = (x * dx + z * dz) / l / l, off = (x * -dz + z * dx) / l, was = stepped.get(d), gone = was ? tick - was.tick : -1, now = was && gone >= 0 && gone < 30 ? was.by : null
  // How high he reaches up before the mouse, as one sees it: up to the hub he may.
  const high = eye[1] + (d.at[1] + tall - eye[1]) / Math.max(u, 0.12) - him[1], much = clamp((high - 1) / 0.9) * (1 - CLEAR.low) + CLEAR.low
  const wide = u < 0.06 || u > 0.93 ? 0 : (CLEAR.by * Math.max(0.55, u) + Math.max(0, CLEAR.lens - u * l) * 0.6) * much * Math.min(1, (0.93 - u) / 0.12)
  // On the side on which one sees him already.
  const side = Math.sign(off + (now ?? 0)) || 1, to = Math.abs(off) >= wide ? 0 : side * wide - off
  const by = now === null ? to : now + clamp(to - now, -gone * CLEAR.goes * DT, gone * CLEAR.goes * DT)
  stepped.set(d, { tick, by })
  return by ? [d.at[0] + (-dz / l) * by, d.at[1], d.at[2] + (dx / l) * by] : d.at
}

/** Does he stand between the two, seen from above? */
export function before([x, , z]: V3, eye: V3, to: V3, wide = 2.2): boolean {
  const [dx, dz] = [to[0] - eye[0], to[2] - eye[2]], l = dx * dx + dz * dz || 1, u = ((x - eye[0]) * dx + (z - eye[2]) * dz) / l
  return u > 0 && u < 0.85 && Math.hypot(eye[0] + dx * u - x, eye[2] + dz * u - z) < wide
}

export function drawFlock(sink: Sink, s: State, shot: Shot): void {
  const him = s.fall?.him.at ?? s.ride.at
  for (const kin of ['flock', 'herd'] as const) s.gifts?.[kin]?.all.forEach((d: Me, i) => {
    const far = Math.hypot(d.at[0] - shot.at[0], d.at[1] - shot.at[1], d.at[2] - shot.at[2])
    if (far > 130) return
    // An ox right before the lens is all one sees: "the bull's giant snout covers the left third, pity in just this moment".
    // And in a picture that is about two of them none stands before either: a tail had lain across the mother duck's eye.
    if (kin === 'herd' && ((shot.also && (far < Math.hypot(him[0] - shot.at[0], him[2] - shot.at[2]) + 2.2 || before(d.at, shot.at, shot.also, 4.5))) || far < 5 || before(d.at, shot.at, him) || before(d.at, shot.at, shot.aim))) return
    const age = s.tick - d.tick, left = d.leaves ? d.leaves - s.tick : 1e9
    const size = (kin === 'herd' ? 0.92 : 1.28) * Math.min(1, age / 12, left / 14) * (age < 24 ? 1 + 0.35 * Math.sin((age / 24) * Math.PI) : 1)
    if (size <= 0.02) return
    const flies = Math.abs(d.vy) > 1.5
    const says = s.gifts![kin]!.says
    // Whoever has just spoken has his mouth open; ducklings also when nobody hears them.
    const calls = (says?.last === i && s.tick - says.since < (kin === 'herd' ? 100 : 16)) || (kin === 'flock' && (d.leaves > 0 || Math.sin(s.tick / 9 + i * 1.7) > 0.72))
    const live = lives(s, d, i), step = flies ? s.tick / 16 + i * 0.3 : d.hop
    if (kin === 'flock') return duckling(sink, sized(turned(outOfTheWay(d, s.tick, size * 1.1, shot, him), d.yaw), size), { step, jump: flies ? (i % 2 ? 0.75 : 0.41) : 0, call: Number(calls), live })
    // While he stands about he chews.
    const its = { coat: i, daisy: i ? 0 : 1, live, chew: d.v < 0.7 ? 0.5 + 0.5 * Math.sin(s.tick / 9 + i * 2) : 0, ...eyes(d, s, shot, live) }
    // Up there he paddles, each in his own time, rolls a little, and looks about.
    if ((d.up ?? 0) > 24 || (d.wet && !d.leaves)) {
      const t = s.tick / 60 + i * 1.7
      const f = turned(add(d.at, [0, 1, 0], 0.18 * Math.sin(t * 1.9)), d.yaw + 0.16 * Math.sin(t * 0.8), 0.15 * Math.sin(t * 1.5 + i), 0.1 + 0.13 * Math.sin(t * 1.1))
      return void uncut(sink, () => ox(sink, sized(f, size), { step: t * (1.15 + 0.12 * (i % 3)), run: 1, leap: 0.3, ears: 0.75, toss: Math.sin(t * 0.9) > 0.9 ? 0.4 : 0.2, swim: 1, ...its }))
    }
    // Down from a great height: flat, and then a little of a jump up again.
    const down = d.flat === undefined ? 99 : s.tick - d.flat
    if (down < 60) dust(d.at, down / 60, i)
    const flat = down < FLAT ? clamp((FLAT - down) / 20) : 0
    // What the arrow has cut out is not drawn there: whoever falls through it is.
    const all = (draw: () => unknown): unknown => (d.up ? uncut(sink, draw) : draw())
    all(() => ox(sink, sized(turned(d.at, d.yaw), size), { step: flat ? 0 : step, run: 1, leap: flies ? 0.75 : 0, ears: flies ? 0.75 : 0, toss: calls && !flat ? 0.4 : 0, flat, sneeze: flat > 0.6 ? 1 : 0, ...its }))
  })
}
/** What he raises where he comes down: a ring of dust that runs out over the ground. */
function dust(at: V3, u: number, seed: number): void {
  for (let i = 0; i < 12; i++) {
    const a = i * 0.5236 + seed, r = 1.4 + 4.4 * Math.sqrt(u) * (0.8 + 0.2 * Math.sin(i * 5 + seed))
    smoke([at[0] + Math.cos(a) * r, at[1] + 0.3 + 0.9 * u, at[2] + Math.sin(a) * r], 0.55 + 1.2 * u, DUST, 0.85 * (1 - u) ** 1.5, i + seed * 12)
  }
}
const DUST = hex(0xcdb896)
