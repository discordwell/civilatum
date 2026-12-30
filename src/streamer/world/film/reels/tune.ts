import type { Out } from '../../../../ui/audio/synth'
import { GUESTS, type Mood } from '../../noise/band'
import { combo } from '../../noise/combo'
import { rig } from '../../noise/rig'
import type { State } from '../../types'
import { FPS } from '../cut'

// The band under a film that goes from one run to another. In the game the wheel conducts it, and at every cut there is another wheel: it would begin anew each time. Here a clock conducts,
// so that the cuts fall on its beats; who plays, and what, is as in the game (noise/combo.ts): each place has its own way, when he nearly falls it is thin, and when he is saved all of them are there.

export interface Tune {
  /** Pictures a beat. */
  beat: number
  /** The bar of the tune with which it begins: eight of them are a part. */
  bar: number
  /** Pictures at which everybody comes in. */
  glad: readonly number[]
}
/** Seconds from the moment a sound is asked for to the one in which it is heard, as the ear has it (noise/ear.ts). */
const LEAD = 0.035
const UNDER = 0.72

/** Call it for each picture: `now` on the audio clock, and what he does there. */
export function conducted({ beat, bar, glad }: Tune, out: Out): { at(n: number, now: number, s: State): void; close(): void } {
  const { mx } = rig(out), band = combo(mx, 0), long = beat / 4
  // What happens has to be heard over it.
  mx.buses.band.gain.value *= UNDER
  let next = 0, last = -1
  return {
    at(n, now, s) {
      // It is told from the beginning again.
      if (n < last) (next = 0), band.hush(now)
      const from = last < n ? last + 1 : 0
      last = n
      const { ride, place } = s
      const mood: Mood = {
        speed: 9, danger: ride.kind === 'wheel' && !s.fall ? ride.danger : 0, lean: ride.kind === 'wheel' ? ride.lean : 0, air: 0, high: 0, near: Object.fromEntries(GUESTS.map((g) => [g, Number(g === place)])),
        rush: 0, lost: 0, night: s.night ?? 0,
      }
      for (const g of glad) if (g >= from && g <= n) band.glad?.(now + LEAD)
      for (; next * long <= n + 1; next++) band.step({ k: bar * 16 + next, t: Math.max(now + 0.003, now + LEAD + (next * long - n) / FPS), sec: long / FPS }, mood)
      band.look?.(now + LEAD, mood)
    },
    close: () => band.hush(out.ctx.currentTime),
  }
}
