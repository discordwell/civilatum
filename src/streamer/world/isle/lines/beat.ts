import type { Sounds } from '../../types'

// The clock of the tune of a line, in ticks of the state: what one hears (noise/line.ts) and the strips that move with it (draw.ts) have the same.

/** Ticks of a sixteenth with so many bars: the more of them the merrier. */
export const sixteenth = (got: number): number => (got < 3 ? 9 : got < 6 ? 8 : 7)
/** 1 on the beat, and then less. */
export function onBeat(tick: number, came: number, got: number): number {
  const beat = sixteenth(got) * 4
  return Math.max(0, 1 - ((tick - came) % beat) / (beat * 0.4))
}
export type Heard = NonNullable<Sounds['line']>
