import { mtof, type Out } from '../../../ui/audio/synth'
import { mod, type Band } from './band'
import type { Moment } from '../types'
import { BAR, NOTES, PARTS } from './tune'

// Trail West: a computer of 1985, with a loudspeaker as big as a coin that is either in or out. It can do one thing at a time,
// so everything it has to say takes turns: the tune, the chord under it, note after note, very fast, and whatever happens,
// for which the tune has to wait. The ox cranks it: a step is an eighth.

/** What it says to things: notes by sixtieths of a second. */
export const BLIPS = {
  step: [31, 0],
  knock: [48, 43, 36],
  jump: [60, 63, 66, 69, 72, 75],
  land: [40, 33],
  tock: [84, 0, 72],
  coin: [76, 76, 76, 88, 88, 88, 88, 88, 88],
  bad: [55, 55, 55, 55, 52, 52, 52, 52, 49, 49, 49, 49, 49, 49, 49, 49],
  splash: [90, 41, 78, 47, 83, 38, 70, 44, 62, 36, 55, 33],
  squeak: [89, 91, 93, 95],
  type: [93, 0],
  ring: [72, 72, 84, 72, 72, 84, 72, 72, 72, 72],
  win: [60, 60, 60, 60, 64, 64, 64, 64, 67, 67, 67, 67, 72, 72, 72, 72, 72, 72, 67, 67, 67, 67, 72, 72, 72, 72, 72, 72, 72, 72, 72, 72, 72, 72],
  /** Greg jumps: one tone that falls from 220 to 110 in 0.7 s. */
  moo: Array.from({ length: 42 }, (_, i) => 57 - (12 * i) / 41),
} satisfies Record<string, readonly number[]>
export type Blip = keyof typeof BLIPS

/** What each moment is to such a computer. */
const OLD: Record<string, Blip> = {
  hop: 'jump', jump: 'jump', land: 'land', bump: 'knock', knock: 'knock', splash: 'splash', wave: 'splash', plop: 'land', squeak: 'squeak', honk: 'squeak', hya: 'squeak', sees: 'squeak', tired: 'bad', halt: 'bad', fall: 'bad', lost: 'bad', over: 'bad', jerk: 'knock', nom: 'knock',
  hat: 'coin', coin: 'coin', place: 'coin', piano: 'coin', barrels: 'coin', letter: 'step', sits: 'moo', sigh: 'moo', goal: 'win', win: 'win', west: 'win', under: 'splash',
}
/** Which blip, how many half tones higher, and how often. */
export function blipOf({ kind, what, weight, power }: Moment): { id: Blip; shift: number; often: number } | null {
  const one = (id: Blip, shift = 0, often = 1) => ({ id, shift, often })
  // Each ox of the tower a tone above the one below him, each letter he kicks a note of the tune, each letter of a line a tick.
  if (kind === 'sits') return one('moo', [0, 2, 4, 5, 7, 9, 11, 12][Math.max(0, Math.round(power) - 1) % 8])
  if (kind === 'letter') return one('ring', NOTES[Math.max(0, Math.round(power) - 1) % NOTES.length] - 72)
  if (kind === 'types') return one('type', 0, Math.min(24, (what ?? '').length))
  if (kind === 'thunk') return weight > 1 ? one('jump') : null
  const id = kind in BLIPS ? (kind as Blip) : what && what in BLIPS ? (what as Blip) : OLD[kind]
  return id ? one(id) : null
}

export function beeper({ ctx, dest }: Out) {
  const osc = ctx.createOscillator()
  osc.type = 'square'
  const gain = ctx.createGain()
  gain.gain.value = 0
  const [high, box, low] = [ctx.createBiquadFilter(), ctx.createBiquadFilter(), ctx.createBiquadFilter()]
  high.type = 'highpass'
  high.frequency.value = 280
  box.type = 'peaking'
  box.frequency.value = 2300
  box.gain.value = 7
  box.Q.value = 1.4
  low.frequency.value = 5200
  osc.connect(gain).connect(high).connect(box).connect(low).connect(dest)
  osc.start()
  /** Until when somebody else has the loudspeaker. */
  let busy = 0
  const LOUD = 0.05
  /** It counts down from 1193182 and can only do whole numbers. */
  const hz = (m: number) => 1193182 / Math.round(1193182 / mtof(m))
  const at = (m: number, t: number, sec: number, k = 1) => {
    osc.frequency.setValueAtTime(hz(m), t)
    gain.gain.setValueAtTime(LOUD * k, t)
    gain.gain.setValueAtTime(0, t + sec)
  }
  return {
    /** One thing happens, and everything else waits. */
    blip(id: Blip, t: number, shift = 0, often = 1) {
      const list = often > 1 ? Array.from({ length: often }, () => BLIPS[id]).flat() : BLIPS[id]
      if (t < busy && list.length < 6) return
      const from = Math.max(t, ctx.currentTime)
      gain.gain.cancelScheduledValues(from)
      osc.frequency.cancelScheduledValues(from)
      for (const [i, m] of list.entries()) if (m) at(m + shift, from + i / 60, id === 'type' ? 0.004 : 1 / 60, id === 'type' ? 0.3 : 1)
      busy = from + list.length / 60
    },
    note(m: number, t: number, sec: number, k = 1) {
      if (t >= busy) at(m, t, sec, k)
    },
    quiet(t: number) {
      gain.gain.cancelScheduledValues(t)
      gain.gain.setValueAtTime(0, t)
      busy = 0
    },
    end(t: number) {
      this.quiet(t)
      osc.stop(t + 0.05)
    },
    /** Under water it is an octave down, and dull. */
    dull(on: boolean, t: number) {
      low.frequency.setTargetAtTime(on ? 700 : 5200, t, 0.01)
    },
  }
}
export type Beeper = ReturnType<typeof beeper>

export function beeps(it: Beeper, sunk: () => boolean): Band {
  let last = 0
  let still = 0
  return {
    pace: () => null,
    step({ k, t, sec }) {
      const [n, i] = [mod(Math.floor(k / BAR), 24), mod(k, BAR)]
      const bar = (n >= 16 ? PARTS.B : PARTS.A)[n % 8]
      const down = sunk() ? 24 : 12
      const key = i % 2 ? null : bar.line[i >> 1]
      still = 0
      const short = Math.min(sec, 0.16)
      if (key !== null) {
        last = key - down
        it.note(last, t, short * 0.9)
      } else if (i % 4 === 0) it.note(bar.root - (sunk() ? 12 : 0), t, short * 0.55)
      // The chord, one note of it after another.
      else for (let j = 0; j < 3; j++) it.note(bar.chord[j] - down + 12, t + (j * short) / 3.2, short / 4, 0.55)
    },
    look(t, m) {
      // He stops: so does the note.
      if (m.speed < 0.3 && last) {
        if (!still) it.note(last, t, 0.9)
        still = 1
      }
    },
    hush: (t) => it.quiet(t),
  }
}
