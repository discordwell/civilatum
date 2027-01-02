import { dice, type RGB } from '../../deadwatch/ending/mesh'
import type { State, V3, World } from '../types'
import type { Below } from '../hero/mark'
import type { Bit } from './floors'

// What is in the air and on the ground because of him. None of it belongs to the run: like the eye it lives beside the state, moves on by the
// ticks that have passed, and begins afresh with a new run. A picture that is taken twice is the same twice.

/** A solid piece. It lies where it falls, and is gone after `life` ticks. */
export interface Piece { kind: Bit; born: number; life: number; at: [number, number, number]; v: [number, number, number]; size: number; tint: RGB; turn: number; spin: number; lies: boolean; floor: number }
/** A soft one: dust, spray, steam. `grows` metres a second; how thick it is at first. */
export interface Puff { born: number; life: number; at: [number, number, number]; v: [number, number, number]; size: number; grows: number; tint: RGB; thick: number; odd: number }
/** The rut behind him: where, its half width to his right, how deep, what it leaves of the light there; `cut` begins a new one. */
export interface Rut { tick: number; at: V3; side: V3; deep: number; tint: RGB; stays: number; cut: boolean }
/** What a warm cheese has left behind: where, its half width to the right of it, how much there is; `along` in metres, so that its tongues stay where they are. */
export interface Melt { tick: number; at: V3; right: V3; up: V3; half: number; much: number; along: number; cut: boolean; /** On grass: it hangs in the blades, in lumps and threads. */ torn: number }
/** Where he has come down hard: how much of him it was, and what is in it and round it. */
export interface Print { tick: number; at: V3; n: V3; yaw: number; hats: readonly string[]; deep: RGB; rim: RGB; torn: number }
/** The next place on the ground at which the gap comes round, while he crouches: along it from `from` to `to`, best at `best`; how sure, and 1 when it is now. Where something is to be
 * jumped over, also what comes of it: `lands`, where he would be down if he let go of Space this instant (landing.ts). */
export interface Now { line: V3[]; side: V3; best: number; much: number; hot: number; lands?: Lands | null; /** Its colour, where the light is another. */ tint?: V3 }
/** His way through the air, a point every so often, and the last one is where he comes down; which way the ground goes there; whether that is on the other side; how deep he is crouched, 0 to 1. */
export interface Lands { way: readonly V3[]; ahead: V3; side: V3; over: boolean; full: number }

export interface Fx {
  tick: number
  was: V3
  yaw: number
  seen: number
  pieces: Piece[]
  puffs: Puff[]
  ruts: Rut[]
  /** How warm the cheese has run, 0 to 1, and what of it lies on the ground. */
  warm: number
  melt: Melt[]
  now: Now | null
  prints: Print[]
  /** Where he has swum, a point every so often, the newest last; `much` how hard he went there, 0: from there on he was somewhere else. */
  wake: { tick: number; at: V3; much: number }[]
  /** Numbers that have been thrown, and what is owed of dust, bits and rut from one tick to the next. */
  n: number
  owes: { dust: number; puffs: number; bits: number; crumbs: number; spray: number; drops: number }
  /** How long the mark has stood there. */
  marked: number
}

/** Seconds what has run off the cheese lies there. */
export const COLD = 3.4

/** Something soft that is there for one picture only: whoever knows anew each time where it is says it while the picture is being gathered (isle/pocket/smoke.ts). `way`: it is a streak, and this is half of it.
 * `kind`: `water` tears into rags and drops the less `thick` it is, and is as long as its `way`; a `flake` is a bit of paper or a petal, `way` half its length and `odd` how far it has turned about that; `rain` is a drop
 * that falls along its `way`; `shine` is light and nothing that hangs there: round, without an edge, `tint` as bright as it is (above 1 too), and it is no thinner where it touches what shines. */
export interface Soft { at: V3; size: number; tint: RGB; thick: number; odd: number; way?: V3; kind?: 'water' | 'flake' | 'rain' | 'shine' | /** Sun in the dust under a roof, along `way` and `size` to each side: never before his face, and thin for whoever stands in it. */ 'beam' }
const softs: Soft[] = []
export const soft = (p: Soft): void => void softs.push(p)
export const softNow = (): readonly Soft[] => softs
/** What somebody whose drawing is kept has said when he was drawn (land/kept.ts): said again. */
export const softAgain = (all: readonly Soft[]): void => void softs.push(...all)
/** His shadow where he will come down in this picture (hero/mark.ts), or none. */
let under: Below | null = null
export const shadowed = (b: Below | null): void => void (under = b)
export const shadowNow = (): Below | null => under
/** The next picture begins. */
export const softOver = (): void => { softs.length = 0; under = null }
/** Seconds the shape he has left stays there. */
export const PRINTS = 60
const MOST = { pieces: 260, puffs: 110, ruts: 150, melt: 170 }
const kept = new WeakMap<State, Fx>()
export const newFx = (s: State): Fx => ({ tick: s.tick, was: s.ride.at, yaw: s.ride.yaw, seen: s.tick, pieces: [], puffs: [], ruts: [], warm: 0, melt: [], now: null, prints: [], wake: [], n: s.seed * 7, owes: { dust: 0, puffs: 0, bits: 0, crumbs: 0, spray: 0, drops: 0 }, marked: 0 })
/** A mark of somebody else's, in a picture for which the state is a copy: that of the climb (places/heap/climbsigns.ts). */
export const marked = (s: State, now: Now): void => void kept.set(s, { ...newFx(s), now })
/** What there is now, for whoever paints it. */
export const fxOf = (s: State): Fx | undefined => kept.get(s)

/** Its next number, 0 to 1. */
export const next = (fx: Fx): number => dice(++fx.n)
export const pm = (fx: Fx): number => next(fx) * 2 - 1
export function throwPiece(fx: Fx, p: Omit<Piece, 'born' | 'lies' | 'turn' | 'spin'>): void {
  if (fx.pieces.length >= MOST.pieces) fx.pieces.shift()
  fx.pieces.push({ ...p, born: fx.tick, lies: false, turn: next(fx) * 6.28, spin: pm(fx) * 14 })
}
export function puff(fx: Fx, p: Omit<Puff, 'born' | 'odd'>): void {
  if (fx.puffs.length >= MOST.puffs) fx.puffs.shift()
  fx.puffs.push({ ...p, born: fx.tick, odd: next(fx) })
}
export function rut(fx: Fx, r: Rut): void {
  if (fx.ruts.length >= MOST.ruts) fx.ruts.shift()
  fx.ruts.push(r)
}
export function lay(fx: Fx, m: Melt): void {
  if (fx.melt.length >= MOST.melt) fx.melt.shift()
  fx.melt.push(m)
}

const G = { crumb: 17, stone: 19, blade: 5, grain: 15, chip: 9, spark: 13, drop: 17, melt: 15 }
/** How much the air holds it back, a second. */
const AIR = { crumb: 0.4, stone: 0.2, blade: 2.6, grain: 1.2, chip: 1.8, spark: 0.4, drop: 0.3, melt: 0.5 }
const DT = 1 / 60

/** One tick for all that is in the air. */
function drift(fx: Fx): void {
  let k = 0
  for (const p of fx.pieces) {
    if (fx.tick - p.born >= p.life) continue
    fx.pieces[k++] = p
    if (p.lies) continue
    const slows = 1 - AIR[p.kind] * DT
    p.v[0] *= slows
    p.v[2] *= slows
    p.v[1] = p.v[1] * (p.kind === 'blade' && p.v[1] < 0 ? 0.94 : 1) - G[p.kind] * DT
    for (let a = 0; a < 3; a++) p.at[a]! += p.v[a]! * DT
    p.turn += p.spin * DT
    if (p.at[1] > p.floor + p.size * 0.4 || p.v[1] > 0) continue
    // Down again: a hop, a smaller one, and there it lies.
    p.at[1] = p.floor + p.size * 0.4
    if (p.v[1] < -1.6 && p.kind !== 'blade' && p.kind !== 'grain' && p.kind !== 'drop' && p.kind !== 'melt') [p.v[0], p.v[1], p.v[2], p.spin] = [p.v[0] * 0.6, p.v[1] * -0.36, p.v[2] * 0.6, p.spin * 0.6]
    else {
      p.lies = true
      if (p.kind === 'drop' || p.kind === 'spark') p.life = Math.min(p.life, fx.tick - p.born + 2)
    }
  }
  fx.pieces.length = k
  k = 0
  for (const p of fx.puffs) {
    if (fx.tick - p.born >= p.life) continue
    fx.puffs[k++] = p
    for (let a = 0; a < 3; a++) {
      p.at[a]! += p.v[a]! * DT
      p.v[a]! *= a === 1 ? 0.97 : 0.93
    }
    p.size += p.grows * DT * (1 - (fx.tick - p.born) / p.life)
  }
  fx.puffs.length = k
  while (fx.ruts.length && fx.tick - fx.ruts[0]!.tick > fx.ruts[0]!.stays * 60) fx.ruts.shift()
  while (fx.prints.length && (fx.tick - fx.prints[0]!.tick > PRINTS * 60 || fx.prints.length > 6)) fx.prints.shift()
  while (fx.melt.length && fx.tick - fx.melt[0]!.tick > COLD * 60) fx.melt.shift()
}

/** Moves it on to this tick; `gives` says what he does to the world in each that has passed. */
export function stepFx(w: World, s: State, gives: (fx: Fx, w: World, s: State, ticks: number) => void): Fx {
  let fx = kept.get(s)
  const gone = fx ? s.tick - fx.tick : -1
  const far = fx ? Math.hypot(s.ride.at[0] - fx.was[0], s.ride.at[1] - fx.was[1], s.ride.at[2] - fx.was[2]) : 0
  if (!fx || gone < 0 || gone > 120 || far > 1.2 * gone + 4) kept.set(s, (fx = newFx(s)))
  for (let i = 0; i < gone && fx.tick < s.tick; i++) {
    fx.tick++
    drift(fx)
  }
  // (Six until 2026-12-31: whoever draws fewer than ten pictures a second had half the dust, and in stills there was none.)
  if (gone > 0) gives(fx, w, s, Math.min(gone, 15))
  Object.assign(fx, { tick: s.tick, was: s.ride.at, yaw: s.ride.yaw })
  return fx
}
