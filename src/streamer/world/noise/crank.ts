import { BAR, TURN } from './tune'

// The wheel cranks the tune: where in it they are is where the wheel is, so that the thunk of the missing wedge is always on a
// beat. In the air the wheel stands still and they play on by themselves, as fast as they were; when it is down again they jump,
// two beats at most, to where it has them on the beat once more, and nobody hears it for the landing.

/** Sixteenths in a turn of the cheese: rolled slowly a turn is a whole bar, on a wild ride down only a beat. So the tune is never slower
 * than one can hum it and never faster than one can dance to it. */
const GEARS = [2 * TURN, TURN, TURN / 2] as const
/** m/s at which it changes up, and back down. */
const UP = [5.3, 12.6, Infinity]
const DOWN = [0, 3.9, 9.8]
/** Slower than this he only creeps, and they play on by themselves, softly, until he makes up his mind: sixteenths a second. */
const CREEPS = 1.9
const VAMP = (92 * 4) / 60
/** Where one may jump to: the thunk is on the first beat or the third. */
const HALF = BAR / 2

/** `up`, `down`: at which speeds it changes. `vamp`: how fast they go on by themselves while he only creeps; 0: when he stops they stop, and not all at once. */
interface Gears { up: readonly number[]; down: readonly number[]; vamp: number }
const ISLAND: Gears = { up: UP, down: DOWN, vamp: VAMP }
/** On the alp nobody is in a hurry: between 80 and 150 beats a minute, where on the island it is up to 200. */
export const ALP: Gears = { up: [3.9, 7.8, Infinity], down: [0, 3, 6.4], vamp: 0 }
export function crank({ up, down, vamp } = ISLAND) {
  let gear = 0
  /** It counts from this turn on, and there it was at this sixteenth. */
  let from = { turn: 0, pos: 0 }
  let was: number | null = null
  /** Sixteenths a second, a little smoothed: what they go on with in the air. */
  let rate = 0
  let flew = false
  let slow = false
  let last = 0
  return {
    /** They have stopped. They come in again two beats before the next eight bars. */
    stop() {
      was = null
    },
    /** Where they were and where they are now, in sixteenths, or null when they have only just begun. */
    turn(turned: number, v: number, air: boolean, dt: number): readonly [was: number, now: number] | null {
      const turns = turned / (2 * Math.PI)
      if (was === null) {
        gear = up === UP ? (v > 9.8 ? 2 : v > 4.4 ? 1 : 0) : v > down[2]! ? 2 : v > down[1]! ? 1 : 0
        from = { turn: Math.floor(turns), pos: (Math.floor(last / (8 * BAR)) + 1) * 8 * BAR - HALF }
        was = last = from.pos + (turns - from.turn) * GEARS[gear]!
        rate = 0
        flew = false
        return null
      }
      const before = was
      slow = v < CREEPS * (slow ? 1.25 : 1)
      if (air || slow) {
        if (slow && !air) rate += (vamp - rate) * Math.min(1, dt * 3)
        flew = true
        was = last = before + rate * dt
        return [before, was]
      }
      const at = () => from.pos + (turns - from.turn) * GEARS[gear]!
      if (flew) {
        flew = false
        from = { ...from, pos: from.pos + Math.round((before - at()) / HALF) * HALF }
        was = last = at()
        // Not a note twice, and none that was in between.
        return null
      }
      const next = v > up[gear]! ? gear + 1 : v < down[gear]! ? gear - 1 : gear
      const beat = Math.floor(at() / HALF) * HALF
      if (next !== gear && beat > before && (beat - from.pos) % GEARS[gear]! === 0) {
        from = { turn: Math.round(from.turn + (beat - from.pos) / GEARS[gear]!), pos: beat }
        gear = next
      }
      const now = at()
      if (dt > 0) rate += ((now - before) / dt - rate) * Math.min(1, dt * 6)
      was = last = now
      // He has been set down somewhere else.
      return Math.abs(now - before) > 12 ? null : [before, now]
    },
  }
}
