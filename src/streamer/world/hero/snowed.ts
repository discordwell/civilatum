import { dice } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import type { State, Wheel } from '../types'

// Snow that sticks to his cheese. How much of it there is the ride says (Wheel.snow; the rule is alp/places/rocks/roll.ts); where on the wheel it lies, for the eye alone, is said here, and draw/alp/snowed.ts paints it.
//
// It is a cheese with snow on it, and nothing else (two art directors, 2027-01-01: "a mouse on a potato"). So it lies on the tread, in a few broad lobes with narrow waists between them, one of them torn, and for more than half of the round it ends before the edge: there one sees the red of its wax, straight from the front and from behind too, where a coat all the way
// round had still been a white pillar. Here and there a lobe hangs over the side as a lip. It goes all the way round, and is torn where the tab of the wax stands off. Each lobe is one piece: it comes on where he has touched the snow, and it comes off in one (fx/alp/sheds.ts) and leaves the rind wet.

/** As thick as it gets, in metres: an eighth of his wheel. */
export const THICKEST = 0.24
/** So many places round the wheel know for themselves what lies there. */
export const ROUND = 128
/** Radians from one to the next. Where one is: round the wheel from the tab of its wax (types.ts `turn`). */
const EACH = (2 * Math.PI) / ROUND
/** Of each: how thick it lies there, in metres; how far in over his left and his right side it reaches, in radii (less than nothing: it ends on the tread already, HALF is all of it); and how wet it is, or the rind where there is none, 0 to 1. */
export const OF = 4
const HALF = 0.5
/** Radians he sinks in to each side of where he touches it. */
const TOUCHES = 0.16
/** The lobes, round from the one side of the tab to the other: each begins and ends after such a part of the way, is so thick for the thickest of them, and reaches so far over his two sides. (The third lies where the old cheese had its wedge out, and is the longest: on the tread alone, for there one looks at the red.) */
const LOBES: readonly (readonly [from: number, to: number, thick: number, left: number, right: number])[] = [[0, 0.16, 0.94, -0.25, 0.16], [0.16, 0.288, 0.7, 0.1, -0.26], [0.288, 0.52, 0.86, -0.26, -0.19], [0.52, 0.664, 0.78, -0.23, 0.12], [0.664, 0.864, 1, 0.14, -0.25], [0.864, 1, 0.62, -0.27, -0.2]]
export const PIECES = LOBES.length
/** It keeps so far away from the tab, in radians; where it ends it is narrower by so much on either side; and where two lobes hang together it is so much thinner and narrower, by more on the one side at this one and on the other at the next, or it was an hourglass; over so many radians: there the red of the tread is seen to both sides of it. (As five lobes that had nothing to
 * do with one another they were pillows.) */
const EDGE = 0.0975, ROUNDS = 0.2, WAIST = { thin: 0.5, narrow: [0.03, 0.27], wide: 0.15 } as const
/** While it comes on it is so much narrower at first, and as it thaws it draws back by so much. */
const COMES = 0.3, DRAWS = 0.055
/** As it thaws it gets thinner by such a part, and then the last of it falls off. What hangs over a side goes first, and so far in from the edge it ends then: the last pieces had stood on both sides of his cheese like white slippers (two art directors, 2027-01-02). */
const LEFT_OVER = 0.45, ENDS = 0.07
/** In ticks: until there is all of it where he has touched it; until it has become thawing snow, and until it is fresh again; and until the rind is dry where a piece has gone. */
const TAKES = { on: 12, thaws: 70, fresh: 30, dries: 330 } as const
/** Metres it may grow or shrink in a tick: what one sees goes after what the ride says. */
const AFTER = 0.0045
/** A piece goes when it is so far behind him on its way up from the ground, in radians: there one sees it go, and it lands where one still looks. */
const GOES_AT = 1.9

/** A piece that has come off: in which tick, from where to where round the wheel, how thick it was; and as `Coat.data` what it is like, with nothing but that piece in it. */
export interface Shed { tick: number; from: number; to: number; thick: number; row: Float32Array }
export interface Coat {
  /** For the card: place by place what `OF` says. */
  readonly data: Float32Array
  /** Whether there is some at a place, how much of it has come already, and how wet the rind is there. */
  readonly on: Uint8Array
  readonly here: Float32Array
  readonly damp: Float32Array
  tick: number
  turn: number
  /** Metres of it as the ride says; the most there was since it came on; and as thick as one sees it. */
  snow: number
  most: number
  thick: number
  /** How far it has become thawing snow. */
  thaws: number
  /** What has come off, newest last. */
  readonly shed: Shed[]
}

const place = (a: number): number => ((Math.round(a / EACH) % ROUND) + ROUND) % ROUND
/** Waves round the wheel that end where they began, no two stretches of them alike; about -1 to 1. */
function waves(seed: number, from: number, to: number): Float32Array {
  const out = new Float32Array(ROUND)
  for (let k = from; k <= to; k++) {
    const much = (0.6 + 0.8 * dice(seed + k * 3)) / (k - from + 1.6), at = dice(seed + k * 7 + 1) * 6.283
    for (let i = 0; i < ROUND; i++) out[i]! += much * Math.sin(i * EACH * k + at)
  }
  return out
}
const LONG = 2 * Math.PI - 2 * EDGE, MIDS = LOBES.map(([from, to]) => EDGE + (LONG * (from + to)) / 2)
/** To which piece each place belongs; -1: to none, it is at the tab. */
const PIECE = Array.from({ length: ROUND }, (_, i) => LOBES.findIndex(([from, to]) => { const u = (i * EACH - EDGE) / LONG; return u >= from && u <= to }))
/** What each place is like when there is all of it: how thick for the thickest, and how far in over each side. */
const [HIGH, ...SIDES] = ((): readonly [Float32Array, Float32Array, Float32Array] => {
  const own = [1, 2, 3].map(() => new Float32Array(ROUND)) as [Float32Array, Float32Array, Float32Array], wander = [waves(97, 5, 13), waves(11, 5, 27), waves(53, 5, 27)]
  for (let i = 0; i < ROUND; i++) {
    const a = clamp(i * EACH, MIDS[0]!, MIDS.at(-1)!), n = clamp(MIDS.findIndex((m) => m >= a), 1, PIECES - 1), u = ease((a - MIDS[n - 1]!) / (MIDS[n]! - MIDS[n - 1]!))
    const waists = LOBES.slice(1).map(([from], k) => (from === LOBES[k]![1] ? Math.exp(-(((i * EACH - EDGE - LONG * from) / WAIST.wide) ** 2)) : 0)), waist = Math.max(...waists), at = waists.indexOf(waist)
    own[0][i] = mix(LOBES[n - 1]![2], LOBES[n]![2], u) * (1 - WAIST.thin * waist) * (1 + 0.06 * wander[0]![i]!)
    for (const j of [1, 2] as const) own[j][i] = mix(LOBES[n - 1]![j + 2]!, LOBES[n]![j + 2]!, u) - WAIST.narrow[(at + j + 1) % 2]! * waist + 0.065 * wander[j]![i]!
  }
  return own
})()

const has = new WeakMap<State, Coat>()
/** Of all the pieces there are so many left when there is such a part of the snow; and so thick is each of them then. */
const stays = (part: number): number => clamp(Math.ceil(part * (PIECES + 0.25) - 0.6), 0, PIECES), thawed = (snow: number, most: number): number => most * mix(LEFT_OVER, 1, snow / most)
/** What lies on his cheese at this tick, or null: it goes on from the last picture of the same run. Also where there is none any more and the rind is still wet. */
export function snowOn(s: State): Coat | null {
  const r = s.ride.kind === 'wheel' ? s.ride : null, snow = r?.snow ?? 0, turn = r?.turn ?? 0
  let it = has.get(s)
  if (!it && !snow) return null
  if (!it || s.tick < it.tick) {
    // Whoever looks in the middle of it, a film for one, finds as many pieces on him as there would be.
    const has_ = stays(snow / THICKEST), most = has_ ? THICKEST : snow, on = Uint8Array.from(PIECE, (p) => +(p >= PIECES - has_))
    has.set(s, (it = { data: new Float32Array(ROUND * OF), on, here: Float32Array.from(on), damp: new Float32Array(ROUND), tick: s.tick - 1, turn, snow: has_ ? snow : 0, most, thick: has_ ? thawed(snow, most) : snow, thaws: 0, shed: [] }))
  }
  const past = s.tick - it.tick
  if (!past) return there(it)
  const grows = snow > it.snow, falls = snow < it.snow
  // As long as he rolls through it, it sticks where he touches it, also when it gets no thicker.
  if (r && snow && (grows || (r.floor === 'snow' && !r.air))) {
    const [a, b] = [Math.min(it.turn, turn), Math.max(it.turn, turn)]
    for (let at = a - TOUCHES; at <= Math.min(b, a + 2 * Math.PI) + TOUCHES; at += EACH) if (PIECE[place(at)]! >= 0) it.on[place(at)] = 1
    if (grows) it.most = snow
  }
  it.thaws = clamp(it.thaws + (grows ? -past / TAKES.fresh : falls ? past / TAKES.thaws : 0))
  // There are as many pieces left as there is snow. (When the ride takes all of it off him at once, as it does where he falls, that is every one of them.)
  if (falls) while (left(it) > stays(snow / it.most)) comesOff(it, next(it, turn, Math.sign(r?.v ?? 1) || 1), s.tick)
  const to = grows ? snow : thawed(snow, it.most)
  it.thick = snow ? it.thick + clamp(to - it.thick, -AFTER * past, AFTER * past) : 0
  for (let i = 0; i < ROUND; i++) {
    it.here[i] = it.on[i] ? Math.min(1, it.here[i]! + past / TAKES.on) : 0
    it.damp[i] = it.on[i] ? 1 : Math.max(0, it.damp[i]! - past / TAKES.dries)
  }
  Object.assign(it, { tick: s.tick, turn, snow })
  while (it.shed.length > PIECES * 2) it.shed.shift()
  lay(it, it.data)
  return there(it)
}
const there = (it: Coat): Coat | null => (it.snow || it.damp.some((d) => d > 0) ? it : null)
/** What has come off since that tick, also in the one in which the last of it did. */
export function shedSince(s: State, tick: number): readonly Shed[] {
  snowOn(s)
  return has.get(s)?.shed.filter((it) => it.tick > tick) ?? []
}
const isOn = (it: Coat, n: number): boolean => PIECE.some((p, i) => p === n && it.on[i]), left = (it: Coat): number => LOBES.filter((_, n) => isOn(it, n)).length
/** Which one goes next. */
function next(it: Coat, turn: number, way: number): number {
  const all = LOBES.map((_, n) => n).filter((n) => isOn(it, n)), off = (n: number): number => Math.abs(wrap(way * (turn - MIDS[n]!) - GOES_AT))
  return all.reduce((a, b) => (off(b) < off(a) ? b : a))
}
function comesOff(it: Coat, n: number, tick: number): void {
  const row = new Float32Array(ROUND * OF), its = PIECE.map((p, i) => (p === n && it.on[i] ? i : -1)).filter((i) => i >= 0)
  lay(it, row, n)
  for (const i of its) it.on[i] = 0
  it.shed.push({ tick, from: its[0]! * EACH, to: its.at(-1)! * EACH, thick: it.thick, row })
}
/** Radians from each place to the nearest one where there is none. */
const bare = new Float32Array(ROUND)
/** `only`: that piece, as if there were no other. */
function lay({ on, here, damp, thick, most, thaws }: Coat, data: Float32Array, only = -1): void {
  const is = (i: number): boolean => !!on[i] && (only < 0 || PIECE[i] === only)
  bare.fill(9)
  for (let k = 0, d = 9; k < ROUND * 2; k++) bare[k % ROUND] = d = is(k % ROUND) ? Math.min(d + EACH, bare[k % ROUND]!) : 0
  for (let k = ROUND * 2 - 1, d = 9; k >= 0; k--) bare[k % ROUND] = d = is(k % ROUND) ? Math.min(d + EACH, bare[k % ROUND]!) : 0
  const draws = COMES * (1 - ease(thick / THICKEST / 0.8)) * (1 - ease(thaws)) + DRAWS * ease(thaws), wide = 0.05 + 0.9 * thick, slips = ease(((most - thick) / (most * (1 - LEFT_OVER) || 1)) * 2.2) * ease(thaws)
  for (let i = 0, k = 0; i < ROUND; i++, k += OF) {
    // Where it ends it is as round as it is thick, from above too. (Thin at its beginning it was crumpled paper.)
    const near = 1 - Math.min(1, bare[i]! / wide)
    data[k] = is(i) ? thick * here[i]! * HIGH[i]! * (1 - near * near) ** 1.1 : 0
    for (const j of [0, 1] as const) data[k + 1 + j] = clamp(mix(SIDES[j]![i]!, Math.min(SIDES[j]![i]!, -ENDS), slips) - draws - ROUNDS * near ** 2, -HALF + 0.04, HALF)
    data[k + 3] = is(i) ? ease(thaws) : damp[i]!
  }
}

/** From which point round the wheel to which there can be any: at the tab there is none. */
export const LIES: readonly [number, number] = [EDGE - EACH, 2 * Math.PI - EDGE + EACH]
/** How thick it lies there, in metres. */
const thickAt = ({ data }: Coat, a: number): number => {
  const u = ((a / EACH) % ROUND + ROUND) % ROUND, i = Math.floor(u)
  return mix(data[i * OF]!, data[((i + 1) % ROUND) * OF]!, u - i)
}
/** What he and his cheese stand on with snow on it: metres from the axle to the ground, as it leans, and to his soles. */
export interface Stands { ground: number; soles: number }
/** Its shoulder, from his side up to the tread, in so many places; and how far out to the side it stands, as draw/alp/snowed.ts has it (`coatAt`). */
const SHOULDER = [0, 0.3, 0.6, 0.9, 1.2, Math.PI / 2] as const
/** `tilt`: how far it leans. */
export function standsIn(it: Coat, r: Wheel, rind: number, tilt = 0): Stands {
  const { turn } = r, [c, n] = [Math.cos(tilt), Math.abs(Math.sin(tilt))]
  let ground = 0
  for (let d = -0.66; d <= 0.66; d += 0.06) {
    const a = turn + d, lies = (out: number, z: number): void => void (ground = Math.max(ground, out * Math.cos(d) * c + z * n))
    lies(rind, 0.45 * rind)
    const t = thickAt(it, a)
    if (t < 0.01) continue
    const reach = it.data[place(a) * OF + (tilt > 0 ? 2 : 1)]!
    lies(rind + t, 0.5 + Math.min(reach, 0))
    // Where it ends on the tread it has no shoulder.
    if (reach >= 0) for (const w of SHOULDER) lies(rind + t * Math.sin(w) ** 0.62, 0.5 + (0.05 + 0.15 * t) * Math.max(Math.cos(w), 0) ** 0.62)
  }
  let soles = 0
  for (let d = -0.1; d <= 0.1; d += 0.05) soles = Math.max(soles, thickAt(it, turn + Math.PI + d))
  return { ground: ground || rind, soles: rind + soles }
}
