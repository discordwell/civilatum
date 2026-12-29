import type { Car, CarModel, Input, Spot, State, World } from '../types'
import type { Near } from './bodies'

// Job `car` writes this file; until then a car stands where it is put.

export const newCar = (model: CarModel, { at, yaw }: Spot): Car => ({
  kind: 'car', model, at, yaw, pitch: 0, roll: 0, v: 0, side: 0, vy: 0, spin: [0, 0, 0],
  wheels: [0, 1, 2, 3].map(() => ({ press: 0.5, turn: 0 })), steer: 0, floor: 'road', air: 0, crouch: 0,
})

/** One tick of driving. `near` are the bodies of everybody awake; the still world is `w.solid`. */
export function stepCar(_w: World, _s: State, _car: Car, _input: Required<Input>, _near: readonly Near[]): void {}

/** One tick of a Fall of kind `thrown`: he has flown out of his car, and it comes for him. */
export function stepThrown(_w: World, s: State, _car: Car, _input: Required<Input>, _near: readonly Near[]): void {
  s.fall = null
}
