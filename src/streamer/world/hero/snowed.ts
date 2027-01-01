import { dice } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { T } from '../../roll/tuning'
import type { State, Wheel } from '../types'
import { turnSeen } from './rolls'

// Snow that sticks to his cheese. How much of it there is the ride says (Wheel.snow; the rule is alp/places/rocks/roll.ts); where on the wheel it lies, for the eye alone, is said here, and draw/alp/packed.ts paints it.
//
// It comes on where he has touched the snow, from the ground up behind him, over the top and down before him. At each place round the wheel it reaches from somewhere on his left side over the tread to somewhere on his right one, and
// has no gap in between: so there is never a hole in the middle of it with the rind in it. It thaws from those two edges, and then it comes off in pieces, one after the other, the one over the gap first (fx/alp/sheds.ts).

/** So many places round the wheel know for themselves what lies there. */
export const ROUND = 128
/** Radians from one to the next. Where one is: round the wheel from the middle of the gap, as his holes are (draw/alp/pockets.ts). */
const EACH = (2 * Math.PI) / ROUND
/** Of each: how thick it lies there, in metres; how far in over his left and his right side it reaches, in radii (less than nothing: it ends on the tread already, HALF is all of it); and how wet it is, 0 to 1. */
export const OF = 4
const HALF = 0.5
/** Radians he sinks in to each side of where he touches it. */
const TOUCHES = 0.16
/** Over the gap and so much to each side of it lies one piece; and round the rest so many. */
const ARCH = T.wedge + 0.14, PIECES = 7
/** With less snow on him than so many metres the arch over the gap falls in, and then the pieces come off, the first of them here and the last there. */
const HOLDS = { arch: 0.24, from: 0.17, to: 0.035 } as const
/** How far it reaches over his sides, for so many metres of snow: while it comes on, and as it goes. */
const REACH = { on: [[0, -0.02], [0.3, 0.1], [0.8, 0.2], [1.6, 0.24]], off: [[0, -0.42], [0.06, -0.24], [0.13, -0.07], [0.22, 0.05], [0.45, 0.15], [0.8, 0.2], [1.6, 0.24]] } as const
/** In ticks: until it is as thick where he has touched it as everywhere else; until it has become thawing snow, and until it is fresh again. */
const TAKES = { on: 5, thaws: 90, fresh: 30 } as const

/** A piece that has come off: in which tick, from where to where round the wheel, and how thick it was. */
export interface Shed { tick: number; from: number; to: number; thick: number }
export interface Coat {
  /** For the card: place by place what `OF` says. */
  readonly data: Float32Array
  /** Whether there is some at a place, and how much of it has come already. */
  readonly on: Uint8Array
  readonly here: Float32Array
  tick: number
  turn: number
  /** Metres of it as the ride says, or as it was before it came off; and how far it has become thawing snow. */
  snow: number
  thick: number
  thaws: number
  /** What has come off, newest last. */
  readonly shed: Shed[]
}

const place = (a: number): number => ((Math.round(a / EACH) % ROUND) + ROUND) % ROUND
/** Slow waves round the wheel that end where they began, no two stretches of them alike; about -1 to 1. */
function waves(seed: number, from: number, to: number): Float32Array {
  const out = new Float32Array(ROUND)
  for (let k = from; k <= to; k++) {
    const much = (0.6 + 0.8 * dice(seed + k * 3)) / (k - from + 1.6), at = dice(seed + k * 7 + 1) * 6.283
    for (let i = 0; i < ROUND; i++) out[i]! += much * Math.sin(i * EACH * k + at)
  }
  return out
}
const [LEFT, RIGHT, LUMPS] = [waves(11, 1, 6), waves(53, 1, 6), waves(97, 3, 12)], GNAWED = [waves(131, 7, 19), waves(173, 7, 19)] as const
/** To which piece each place belongs, 0: the arch; and which of them goes when. */
const PIECE = Array.from({ length: ROUND }, (_, i) => {
  const a = wrap(i * EACH), from = a < 0 ? a + 2 * Math.PI : a
  if (Math.abs(a) < ARCH) return 0
  const u = ((from - ARCH) / (2 * Math.PI - 2 * ARCH)) * PIECES, n = Math.floor(u)
  return 1 + clamp(n + Number(u - n > 0.78 + 0.3 * dice(n * 5 + 3)) - Number(u - n < 0.22 * dice(n * 5 - 2)), 0, PIECES - 1)
})
const GOES = Array.from({ length: PIECES + 1 }, (_, i) => (i ? mix(HOLDS.from, HOLDS.to, ((i * 3) % PIECES) / (PIECES - 1)) : HOLDS.arch))

function along(table: readonly (readonly [number, number])[], x: number): number {
  const i = Math.max(1, table.findIndex(([at]) => at >= x)), [[a, from], [b, to]] = [table[i - 1]!, table[i]!]
  return mix(from, to, clamp((x - a) / (b - a)))
}

const has = new WeakMap<State, Coat>()
/** What lies on his cheese at this tick, or null: it goes on from the last picture of the same run. */
export function snowOn(s: State): Coat | null {
  const r = s.ride.kind === 'wheel' ? s.ride : null, snow = r?.snow ?? 0, turn = r?.turn ?? 0
  let it = has.get(s)
  if (!it && !snow) return null
  if (!it || s.tick < it.tick) {
    // Whoever looks in the middle of it, a film for one, finds it on him.
    has.set(s, (it = { data: new Float32Array(ROUND * OF), on: new Uint8Array(ROUND), here: new Float32Array(ROUND), tick: s.tick - 1, turn, snow: 0, thick: snow, thaws: 0, shed: [] }))
    if (snow > 0.1) { it.on.fill(1); it.here.fill(1); it.snow = snow }
  }
  const past = s.tick - it.tick
  if (!past) return it.thick ? it : null
  const grows = snow > it.snow, falls = snow < it.snow
  if (snow) it.thick = snow
  // As long as he rolls through it, it sticks where he touches it.
  if (r && grows) {
    const [a, b] = [Math.min(it.turn, turn), Math.max(it.turn, turn)]
    for (let at = a - TOUCHES; at <= Math.min(b, a + 2 * Math.PI) + TOUCHES; at += EACH) it.on[place(at)] = 1
  }
  it.thaws = clamp(it.thaws + (grows ? -past / TAKES.fresh : falls ? past / TAKES.thaws : 0))
  // (When the ride takes all of it off him at once, as it does where he falls or meets a stone, that is every piece.)
  if (falls) for (let n = 0; n <= PIECES; n++) if (snow < GOES[n]!) comesOff(it, n, s.tick)
  for (let i = 0; i < ROUND; i++) it.here[i] = it.on[i] ? Math.min(1, it.here[i]! + past / TAKES.on) : 0
  Object.assign(it, { tick: s.tick, turn, snow })
  while (it.shed.length > PIECES * 2) it.shed.shift()
  if (!snow) it.thick = 0
  else lay(it)
  return it.thick ? it : null
}
/** What has come off since that tick, also in the one in which the last of it did. */
export function shedSince(s: State, tick: number): readonly Shed[] {
  snowOn(s)
  return has.get(s)?.shed.filter((it) => it.tick > tick) ?? []
}
function comesOff(it: Coat, n: number, tick: number): void {
  // Round from the middle of the gap; and the arch over it from one side of that to the other.
  const gone = Array.from({ length: ROUND }, (_, k) => (n ? k : k - ROUND / 2)).filter((i) => PIECE[(i + ROUND) % ROUND] === n && it.on[(i + ROUND) % ROUND])
  for (const i of gone) it.on[(i + ROUND) % ROUND] = 0
  if (gone.length) it.shed.push({ tick, from: gone[0]! * EACH, to: gone.at(-1)! * EACH, thick: it.thick })
}
/** Metres from each place to the nearest one where there is none. */
const bare = new Float32Array(ROUND)
function lay({ data, on, here, thick, thaws }: Coat): void {
  bare.fill(9)
  for (let k = 0, d = 9; k < ROUND * 2; k++) bare[k % ROUND] = d = on[k % ROUND] ? Math.min(d + EACH, bare[k % ROUND]!) : 0
  for (let k = ROUND * 2 - 1, d = 9; k >= 0; k--) bare[k % ROUND] = d = on[k % ROUND] ? Math.min(d + EACH, bare[k % ROUND]!) : 0
  const reach = mix(along(REACH.on, thick), along(REACH.off, thick), ease(thaws)), rough = 0.05 + 0.4 * Math.abs(reach), wide = 0.07 + 0.75 * thick
  for (let i = 0, k = 0; i < ROUND; i++, k += OF) {
    // Where it ends it is as round as it is thick, from above too. (Thin at its beginning it was crumpled paper.)
    const near = 1 - Math.min(1, bare[i]! / wide), lip = Math.sqrt(1 - near * near)
    data[k] = on[i] ? thick * here[i]! * lip * (1 + 0.05 * LUMPS[i]!) : 0
    for (const [j, own] of ([LEFT, RIGHT] as const).entries()) data[k + 1 + j] = Math.max(-HALF, Math.min(HALF - 0.03, reach + rough * own[i]! + 0.03 * GNAWED[j]![i]!) - 0.2 * near ** 3)
    data[k + 3] = ease(thaws) * (1 - ease((thick - 0.14) / 0.5))
  }
}

/** How thick it lies there, in metres. */
const thickAt = ({ data }: Coat, a: number): number => {
  const u = ((a / EACH) % ROUND + ROUND) % ROUND, i = Math.floor(u)
  return mix(data[i * OF]!, data[((i + 1) % ROUND) * OF]!, u - i)
}
/** What he and his cheese stand on under a coat of snow: metres from the axle to the ground, as it leans, and to his soles; and whether the gap is packed shut. */
export interface Stands { ground: number; soles: number; shut: boolean }
/** Its shoulder, from his side up to the tread, in so many places; and how far out to the side it stands, as draw/alp/snowed.ts has it (`coatAt`). */
const SHOULDER = [0, 0.3, 0.6, 0.9, 1.2, Math.PI / 2] as const
const smooth = (a: number, b: number, x: number): number => ease((x - a) / (b - a))
/** `tilt`: how far it leans. */
export function standsIn(it: Coat, r: Wheel, rind: number, tilt = 0): Stands {
  const shut = it.here[0]! > 0.5, turn = turnSeen(shut ? { ...r, whole: true } : r), [c, n] = [Math.cos(tilt), Math.abs(Math.sin(tilt))]
  let ground = 0
  for (let d = -0.6; d <= 0.6; d += 0.06) {
    if (!shut && Math.abs(wrap(turn + d)) <= T.wedge) continue
    const a = turn + d, t = thickAt(it, a), lies = (out: number, z: number): void => void (ground = Math.max(ground, out * Math.cos(d) * c + z * n))
    lies(rind, 0.45 * rind)
    if (t < 0.01) continue
    // Where it ends on the tread it has no shoulder.
    const reach = it.data[place(a) * OF + (tilt > 0 ? 2 : 1)]!, k = mix(0.62, 0.9, smooth(0.25, 1, t)), side = 0.05 + 0.15 * Math.min(t, 0.4) + 0.24 * smooth(0.3, 1.2, t)
    if (reach < 0) lies(rind + t, 0.5 + reach)
    else {
      // Its tread is a little round, and its shoulder begins where that ends.
      const round = 0.13 * smooth(0.2, 1, t)
      lies(rind + t, 0)
      lies(rind + t * (1 - round / 16), 0.25)
      for (const w of SHOULDER) lies(rind + t * (1 - round) * Math.sin(w) ** k, 0.5 + side * Math.max(Math.cos(w), 0) ** k)
    }
  }
  let soles = 0
  for (let d = -0.1; d <= 0.1; d += 0.05) soles = Math.max(soles, thickAt(it, turn + Math.PI + d))
  return { ground: ground || rind, soles: rind + soles, shut }
}
