import { newCar } from '../ride/cars'
import { spins } from '../ride/fall'
import { newWheel, still } from '../ride/state'
import type { CarModel, Floor, Moment, PlaceId, State, V3, Wheel, World } from '../types'

// A world of nothing but numbers, for whoever wants to hear one thing alone: the board, and the check that measures it. What
// sounds here goes through the same door as in the game.

export interface Wish {
  /** m/s, how far he leans (1 is over), and what he is on. */
  v: number
  lean: number
  floor: Floor
  /** Which place he is in, or how far from one: metres to its edge. */
  near?: { id: PlaceId; far: number } | null
  gas?: number
  /** Sideways, for a car that slides. */
  side?: number
  /** Metres above the ground: he flies as long as this is more than nothing. */
  high?: number
  /** Into the water, 0 to 1. */
  wet?: number
}
const PLACES: readonly PlaceId[] = ['plate', 'trail', 'rally', 'coast', 'flips', 'exit']
/** Every place is a line far out in x, so that one is near and all the others are not. */
export const EMPTY = {
  map: { id: 'board', half: 400, places: PLACES.map((id, i) => ({ id, file: id, x: 1000 * (i + 1), z: 0, rx: 50, rz: 50, build: () => {} })) },
} as unknown as World

export function newStage(ride: 'wheel' | CarModel, at: V3 = [0, 0, 0]): State {
  const spot = { at, yaw: 0 }
  return {
    map: 'board', seed: 1, dice: 1, tick: 0, bugs: [], ride: ride === 'wheel' ? { ...newWheel(spot), turn: 0 } : newCar(ride, spot), fall: null, rail: null, input: still(), place: null, safe: spot, loose: [], cast: {}, hats: [], sway: [], swayV: [],
    found: [], rider: null, moments: [], game: null,
  }
}
export function happens(s: State, kind: string, power = 1, what?: string, weight = 1, at?: V3): void {
  const m: Moment = { tick: s.tick, kind, weight, at: at ?? s.ride.at, power, ...(what === undefined ? null : { what }) }
  s.moments = [...s.moments.slice(-59), m]
}
/** One tick towards what is wished for, as quickly as a cheese gets there. */
export function tick(s: State, { v, lean, floor, near = null, gas = v > 0.2 ? 1 : 0, side = 0, high = 0, wet = 0 }: Wish): void {
  s.tick++
  const r = s.ride
  if (s.fall) return down(s)
  const quick = r.kind === 'wheel' ? 3.2 : 11
  r.v += Math.max(-quick / 25, Math.min(quick / 25, v - r.v))
  r.floor = floor
  r.air = high > 0 ? r.air + 1 : 0
  const x = near ? 1000 * (PLACES.indexOf(near.id) + 1) - 50 - near.far : 0
  r.at = near && near.id === 'heap' ? [0, 40 - near.far, 0] : [x, high, 0]
  s.place = near && (near.id === 'heap' || near.id === 'under') ? near.id : near && near.far <= 0 ? near.id : null
  s.input = { ...s.input, drive: gas }
  if (r.kind === 'car') {
    const straight = Math.abs(r.side) < 3.5
    r.side += (side - r.side) * 0.12
    if (straight && Math.abs(r.side) >= 3.5) happens(s, 'slide')
    r.steer = lean
    return
  }
  r.wet += (wet - r.wet) * 0.1
  r.lean += (lean - r.lean) * 0.12
  r.danger = Math.max(0, Math.min(1, (Math.abs(r.lean) - 0.3) / 0.7))
  if (!r.air) r.turn += r.v / 60
}

// ---- a plain fall, with the times of ride/fall.ts and nothing of its ways

const [SPINS, UP, HEAVE, ON] = [40, 62, 88, 119]
/** He goes over: from here on `tick` does what a fall does, until he is up again. */
export function topple(s: State): void {
  const r = s.ride as Wheel
  const body = { at: r.at, q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] } as const
  s.fall = {
    kind: 'tip', tick: s.tick, him: { ...body, at: [r.at[0], r.at[1] + 2, r.at[2]] }, thing: body, still: s.tick + 45, up: s.tick + UP, heave: s.tick + HEAVE, on: s.tick + ON,
    alone: { yaw: 0, lean: 0.4, turn: r.turn, v: r.v, coin: s.tick + SPINS }, from: { at: r.at, yaw: 0 }, wet: false,
  }
  happens(s, 'fall', Math.min(1, r.v / 10), 'tip', 2)
  Object.assign(r, { v: 0, lean: 0, danger: 0 })
}
function down(s: State): void {
  const f = s.fall!
  const t = s.tick - f.tick
  if (t === 34) happens(s, 'land', 0.5, 'him')
  if (t === SPINS) happens(s, 'coin', 0.7)
  const u = (t - SPINS) / spins(f)
  if (u >= 0 && u < 1) f.alone.yaw -= (7 + 26 * u * u) / 60
  if (t < ON) return
  s.fall = null
  Object.assign(s.ride, { turn: 1.2 })
  happens(s, 'up')
}
