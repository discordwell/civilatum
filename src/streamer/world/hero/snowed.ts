import { clamp, ease, wrap } from '../../roll/math'
import type { State, Wheel } from '../types'

// Snow that sticks to his cheese. How much of it there is the ride says (Wheel.snow; the rule is alp/places/rocks/roll.ts); where round the wheel it lies, for the eye alone, is said here, and draw/alp/wax.ts paints it (`crustAt`).
//
// It is a cheese with snow on it, and nothing else: a crust as thin as his sole, packed along the strip and in the dents, that holds where he has touched the snow. It makes the wheel no larger. (A coat of an eighth of a wheel had left white blocks at two poles of it: one propped it up and the other lay under his feet,
// a shoe of glass; two art directors, 2027-01-02.) In the first turn on dry ground it breaks off in flakes behind him (fx/alp/sheds.ts), and where it has been the wax stays damp and dark for two turns more.

/** So many places round the wheel know for themselves what lies there. */
export const ROUND = 64
/** Radians from one to the next. Where one is: round the wheel from the tab of its wax (types.ts `turn`). */
const EACH = (2 * Math.PI) / ROUND
/** Radians he sinks in to each side of where he touches it. */
const TOUCHES = 0.16
/** It breaks off when it is so far behind him on its way up from the ground, in radians: there one sees it go. */
export const GOES_AT = 0.95
/** Ticks until there is all of it where he has touched it, and until none is left where it has broken off; the wet is gone after so many radians, or so many ticks where he stands still. */
const TAKES = { on: 10, off: 4, dries: 4 * Math.PI, waits: 540 } as const
/** What the ride takes off him at once, when something knocks against the wheel, and round where he stands so many radians to each side go with it. */
const KNOCK = { least: 0.08, wide: 1.15 } as const
/** The last of it, where he stands still in the sun, gets less and less from so much on. */
const LAST = 0.3
/** Seconds in which all of it has thawed on dry ground. */
export const THAWS = 6

/** A piece that has come off: in which tick, from where round the wheel, and whether all of it went at once. */
export interface Shed { tick: number; at: number; bursts: boolean }
export interface Coat {
  /** Place by place how much crust lies there and how wet the wax is, 0 to 1. */
  readonly crust: Float32Array
  readonly damp: Float32Array
  /** The same for the card: sixteen steps each, eight places to a number, first the crust and then the wet. */
  readonly packed: Uint32Array
  readonly on: Uint8Array
  tick: number
  turn: number
  snow: number
  /** What has come off, newest last. */
  readonly shed: Shed[]
}

const turnOf = (a: number): number => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
const has = new WeakMap<State, Coat>()
/** What lies on his cheese at this tick, or null: it goes on from the last picture of the same run. Also where there is none any more and the wax is still wet. */
export function snowOn(s: State): Coat | null {
  const r = s.ride.kind === 'wheel' ? s.ride : null, snow = r?.snow ?? 0, turn = r?.turn ?? 0, way = Math.sign(r?.v ?? 1) || 1
  let it = has.get(s)
  if (!it && !snow) return null
  if (!it || s.tick < it.tick) has.set(s, (it = found(s, r, snow, turn, way)))
  const past = s.tick - it.tick
  if (!past) return there(it)
  const rolled = Math.abs(turn - it.turn), sticks = !!r && snow > 0 && r.floor === 'snow' && !r.air, falls = it.snow - snow
  for (let i = 0; i < ROUND; i++) {
    /** How far behind where he touches the ground this place is, the way he rolls, 0 to a whole turn. */
    const behind = turnOf(way * (turn - i * EACH)), passed = (at: number): boolean => turnOf(behind - at) < rolled || rolled > 2 * Math.PI
    if (sticks) { if (Math.abs(wrap(behind)) < TOUCHES || passed(0)) it.on[i] = 1 }
    // (All of it at once: he falls, or somebody lifts him off.)
    else if (it.on[i] && (!snow ? falls > KNOCK.least : passed(GOES_AT) || (falls > KNOCK.least && Math.abs(wrap(behind)) < KNOCK.wide))) {
      it.on[i] = 0
      if (it.crust[i]! > 0.3) it.shed.push({ tick: s.tick, at: i * EACH, bursts: !snow })
    }
    it.crust[i] = it.on[i] && snow ? Math.min(1, it.crust[i]! + past / TAKES.on) : Math.max(0, it.crust[i]! - past / TAKES.off)
    it.damp[i] = it.crust[i]! > 0.3 ? 1 : Math.max(0, it.damp[i]! - rolled / TAKES.dries - past / TAKES.waits)
  }
  Object.assign(it, { tick: s.tick, turn, snow })
  while (it.shed.length > ROUND * 2) it.shed.shift()
  pack(it, sticks ? 1 : ease(snow / LAST))
  return there(it)
}
/** Whoever looks in the middle of it, a film for one, finds as much on him as somebody who has looked all the time: in the snow as far round as he has come, and out of it what he cannot have lost yet. */
function found(s: State, r: Wheel | null, snow: number, turn: number, way: number): Coat {
  const it: Coat = { crust: new Float32Array(ROUND), damp: new Float32Array(ROUND), packed: new Uint32Array(ROUND / 4), on: new Uint8Array(ROUND), tick: s.tick, turn, snow, shed: [] }
  const dry = r && r.floor !== 'snow' ? ((1 - snow) * THAWS * Math.abs(r.v)) / r.radius : 0
  for (let i = 0; i < ROUND; i++) {
    const behind = turnOf(way * (turn - i * EACH)), past = turnOf(behind - GOES_AT)
    it.on[i] = +(snow > 0 && (dry ? past >= dry : behind < snow * 2 * Math.PI))
    it.crust[i] = it.on[i]!
    // (It went when that place first came by on dry ground.)
    it.damp[i] = it.on[i] ? 1 : dry ? Math.max(0, 1 - (past + 2 * Math.PI * Math.floor((dry - past) / (2 * Math.PI))) / TAKES.dries) : 0
  }
  pack(it, dry ? ease(snow / LAST) : 1)
  return it
}
function pack(it: Coat, much: number): void {
  it.packed.fill(0)
  for (let i = 0; i < ROUND; i++) {
    it.packed[i >> 3]! |= Math.round(clamp(it.crust[i]! * much) * 15) << ((i & 7) * 4)
    it.packed[(ROUND + i) >> 3]! |= Math.round(clamp(it.damp[i]!) * 15) << ((i & 7) * 4)
  }
}
const there = (it: Coat): Coat | null => (it.snow || it.damp.some((d) => d > 0) ? it : null)
/** What has come off since that tick, also in the one in which the last of it did. */
export function shedSince(s: State, tick: number): readonly Shed[] {
  snowOn(s)
  return has.get(s)?.shed.filter((it) => it.tick > tick) ?? []
}
