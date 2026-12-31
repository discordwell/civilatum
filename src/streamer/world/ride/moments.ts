import type { Moment, State, V3 } from '../types'

/**
 * Something happened: `weight` 1 is only heard, 3 is worth a look, 5 is a clip. The kinds the engine itself says are the
 * keys of SAID; a place, an actor or a game may say others.
 */
export function say(s: State, kind: string, weight: number, at: V3, power = 1, what?: string): void {
  s.moments.push({ tick: s.tick, kind, weight, at, power, ...(what === undefined ? null : { what }) })
  if (s.moments.length > 60) s.moments.splice(0, s.moments.length - 60)
}

/** The last time that happened, among the latest sixty. */
export function lastSaid(s: State, kind: string, what?: string): Moment | undefined {
  for (let i = s.moments.length - 1; i >= 0; i--) if (s.moments[i].kind === kind && (what === undefined || s.moments[i].what === what)) return s.moments[i]
  return undefined
}

/** What the engine says, and what its `power`, 0 to 1, tells. */
export const SAID = {
  thunk: 'the missing wedge came round (1), or he jumped on it (4)',
  jump: 'how high he meant it', cocked: 'crouched as deep as he can, on the ground: a jump goes no farther',
  land: 'how hard',
  bump: 'into something, how hard',
  wobble: 'he is about to go over: 1 when it begins',
  save: 'he was, and did not: how near it was',
  now: 'crouched, he comes to where letting go of Space is worth most',
  brink: 'the last moment before he is over, and he comes back: how near it was',
  carve: 'out of a deep bend, how deep',
  swoop: 'down onto a slope that carries him on, how steep',
  flow: 'one good move after another: how many',
  twirl: 'he has kicked the cheese round under him', twirled: 'and is down on it again: once or twice', across: 'or came down too soon',
  fall: '`what` is the kind of the Fall',
  topples: 'he goes over an edge and reaches for his cheese', hang: 'he has it, and hangs from it by his paws', haul: 'a key: he pulls himself up', slip: 'a paw slips, then finger after finger: how many',
  pancake: 'he has come down hard, from how high: flat as paper', imprint: 'or he leaves the shape of himself in the ground', through: 'or goes through it, hats and all', peel: 'he peels himself off', rounds: 'and is round again',
  lid: 'his helmet has come down beside him, and rings',
  coin: 'the cheese has fallen flat: how fast it still spins',
  up: 'he is on it again',
  splash: 'into the water, how hard',
  pump: 'he pushed himself on in the hollow of a pipe', boing: 'something threw him up, how hard',
  ring: 'the swimming ring blows itself up', ringOff: 'and flies off', ringUp: 'or shoots him up a cliff',
  shot: 'out of a cannon', caught: 'something soft has him',
  rail: 'he got on: `what` is its id', off: 'and off it',
  squeak: 'or the horn',
  hat: '`what` is the hat he found', place: '`what` is where he came to',
  lost: 'he is set down where it is safe',
} as const
