import type { Frame, RGB, Sink } from '../../../deadwatch/ending/mesh'
import { write, type Hand } from '../../signs'

/** What is written on a thing, by the island's marker hand, round the middle of the frame, for whoever stands at +z. */
export function words(s: Sink, f: Frame, text: string, hand: Hand & { colour: RGB }): void {
  let seed = 7
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) % 9973
  write(s, f, text, { seed, wobble: 0.8, ...hand })
}
