import { mouth, mumble, utter, type Mouth, type Word } from '../games/carGame/mouth'
import type { Moment, State } from '../types'

// He makes every sound himself, and CAR GAME (1) has the rules for that: one mouth, one word at a time. The game hands over
// what he says; where a cardboard car is driven without the game (the board, a car park) its rules are asked here.

const SAYS: Record<string, readonly [Word, loud: number]> = {
  crash: ['crash', 1], bump: ['bonk', 1], land: ['bump', 0.8], hop: ['whee', 0.6], flip: ['whee', 0.8], trampoline: ['whee', 0.9], push: ['whee', 0.6], slide: ['erk', 0.8], roof: ['ow', 0.8], thrown: ['fall', 1],
  squeak: ['horn', 0.9], honk: ['horn', 0.9], splash: ['splat', 0.9], place: ['tada', 1], goal: ['fanfare', 1],
}
/** What he says in this tick, and with it goes on from what he said before. */
export function spoken(before: Mouth | null, s: State, fresh: readonly Moment[]): Mouth {
  const m = before ?? mouth()
  for (const { kind, what } of fresh) {
    const [word, loud] = kind !== 'knock' ? SAYS[kind] ?? [] : !what || ['box', 'card', 'letter'].includes(what) ? (['box', 0.8] as const) : (['bonk', 0.7] as const)
    if (word) utter(m, s, word, loud)
  }
  mumble(m, s, s.ride.v / 18, s.input.drive, s.ride.kind === 'car' && !s.fall)
  return m
}
