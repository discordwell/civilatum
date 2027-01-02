import type { CarModel, Input, Spot, State, Wheel, World } from '../types'
import { newCar } from './car'
import { say } from './moments'

export interface Begin {
  seed: number
  bugs?: readonly string[]
  ride: 'wheel' | CarModel
  /** Left out, where the map begins. */
  at?: Spot
  /** The hats that were found before; he has them on. */
  found?: readonly string[]
}

export const still = (): Required<Input> => ({ drive: 0, lean: 0, jump: false, squeak: false })

export const newWheel = ({ at, yaw }: Spot): Wheel => ({
  kind: 'wheel', at, yaw, v: 0, side: 0, vy: 0, turn: 2.1, lean: 0, leanV: 0, up: [0, 1, 0], floor: 'plate', air: 0, crouch: 0,
  radius: 1, danger: 0, shift: 0, wet: 0, lip: 0, wait: null, help: 0, trouble: 0, stuck: 0, nudge: 0,
})

/** On a map whose wheel is whole it is so whoever gives him a new one, and nobody has to think of it. */
export function rounded(w: World, s: State): void {
  if (w.map.round && s.ride.kind === 'wheel') s.ride.whole = s.ride.tab = true
}

export function create(w: World, o: Begin): State {
  const spot = o.at ?? w.map.start
  const ground = w.solid.under(spot.at[0], spot.at[1] + 1, spot.at[2])
  const at: Spot = { at: [spot.at[0], ground?.y ?? spot.at[1], spot.at[2]], yaw: spot.yaw }
  const s: State = {
    map: w.map.id, seed: o.seed, dice: o.seed | 0, tick: 0, bugs: [...(o.bugs ?? [])],
    ride: o.ride === 'wheel' ? newWheel(at) : newCar(o.ride, at),
    fall: null, rail: null, input: still(), place: null, safe: at, loose: [], of: w.mark, cast: {},
    hats: [...(o.found ?? [])], sway: (o.found ?? []).map(() => [0, 0]), swayV: (o.found ?? []).map(() => [0, 0]), found: [...(o.found ?? [])],
    rider: null, moments: [], game: null,
  }
  rounded(w, s)
  say(s, 'start', 1, at.at)
  return s
}
