import type { Frame, RGB, Sink } from '../../../deadwatch/ending/mesh'
import { write } from '../../../roll/strokes'

// What is written on things, by the island's marker hand.

export interface Hand { high: number; colour: RGB; wide?: number; lines?: number; seed?: number }
export function words(s: Sink, f: Frame, text: string, hand: Hand): void {
  write(s, f, [text], hand.high / 6, hand.colour)
}
