import type { Out } from '../../../ui/audio/synth'
import { create, step } from '../ride/engine'
import type { CarModel, Floor, Input, State, World } from '../types'
import { ears, type Hearing } from './ear'
import { EMPTY, happens, newStage, tick, type Wish } from './stage'

// Whole stretches put on an audio clock at once, for a check that measures them or writes them into a file: the same ear as in
// the game, a tick after the other.

const DT = 1 / 60
export interface Told { voices: number; seconds: number }

/** Steps something and listens to it, from `from` on. `every` returns what is to be heard besides the state, or null for the end. */
export function run(o: Out, w: World, s: State, from: number, every: (i: number) => Hearing | null): Told {
  const ear = ears()
  let i = 0
  for (; i < 60 * 600; i++) {
    const look = every(i)
    if (!look) break
    ear.listen(s, w, o, { ...look, clock: from + i * DT })
  }
  ear.listen(s, w, null, {})
  return { voices: ear.voices().most, seconds: i * DT }
}

/** What he does at one moment, what happens then, and the line under the picture. */
export type Act = Wish & { say?: readonly (readonly [kind: string, power?: number, what?: string, weight?: number])[]; look?: Hearing; tells?: string }
export type Script = (sec: number, s: State) => Act | null
/** What he does in this tick, done: what is to be heard besides, or null for the end. */
export function act(s: State, script: Script, sec: number, look: Hearing = {}): (Hearing & { tells?: string }) | null {
  const wish = script(sec, s)
  if (!wish) return null
  tick(s, wish)
  for (const [kind, power, what, weight] of wish.say ?? []) happens(s, kind, power, what, weight)
  return { ...look, ...wish.look, tells: wish.tells }
}
/** One thing alone: what he does is written down by seconds. */
export function scene(o: Out, ride: 'wheel' | CarModel, script: Script, look: Hearing = {}, from = 0.05): Told {
  const s = newStage(ride)
  return run(o, EMPTY, s, from, (i) => act(s, script, i * DT, look))
}
/** Does this second begin in this tick? */
export const at = (sec: number, when: number): boolean => sec >= when - 1e-6 && sec < when + DT - 1e-6

/** A real ride, by somebody who presses keys, on a real map. */
export function ride(o: Out, w: World, begin: { seed: number; ride: 'wheel' | CarModel }, keys: (i: number, s: State) => Input | null, look: Hearing | ((s: State) => Hearing), from = 0.05): Told {
  const s = create(w, begin)
  return run(o, w, s, from, (i) => {
    const input = keys(i, s)
    if (!input) return null
    step(w, s, input)
    return typeof look === 'function' ? look(s) : look
  })
}

/** All floors one after the other, `each` seconds, at one speed. */
export const floors = (list: readonly Floor[], each: number, v = 8): Script => (sec) => {
  const i = Math.floor(sec / each)
  return i < list.length ? { v, lean: 0, floor: list[i], tells: list[i] } : null
}
