// What he can buy for the stream: a thing comes by itself, on trial, does what it does, and he keeps it or he does not. Its
// name on the till slip and its price, and what chat says of it. The drawings are senses/stuff, the rules sim/systems/stuff.
//
// {said} and {SAID} in a line are the bird's words, which only the page knows (sim/systems/stuff/bird.ts).

/** In the order they are first offered. */
export const STUFF_IDS = ['parrot', 'hat', 'violin', 'fish', 'gong', 'sign', 'fog', 'cardboard', 'lamp', 'horse'] as const
export type StuffId = (typeof STUFF_IDS)[number]

export interface Good {
  /** As a till prints it. */
  name: string
  price: number
  /** Chat when it comes, when he keeps it, and when he lets it go. */
  came: readonly string[]
  kept: readonly string[]
  gone: readonly string[]
}

export const GOODS: Record<StuffId, Good> = {
  parrot: {
    name: 'PARROT',
    price: 6_500,
    came: ['BIRD', 'is that a bird', 'THERES A BIRD ON HIM', 'nobody move', 'whose bird is that', 'why is it looking at him like that', 'it lives there now'],
    kept: ['HE KEPT THE BIRD', 'W BIRD', 'the bird is staying', 'he will never finish a sentence again', 'best money he ever spent', 'BIRD BIRD BIRD', 'does the bird take questions'],
    gone: ['the bird called him cheap', 'LMAO CHEAP', 'he lost the bird', 'even the bird left', 'come back bird', 'the bird has standards'],
  },
  hat: { name: 'PROPELLER HAT', price: 9_000, came: [], kept: [], gone: [] },
  violin: { name: 'VERY SMALL VIOLIN', price: 12_000, came: [], kept: [], gone: [] },
  fish: { name: 'GOLDFISH', price: 15_000, came: [], kept: [], gone: [] },
  gong: { name: 'GONG', price: 18_000, came: [], kept: [], gone: [] },
  sign: { name: 'NEON SIGN', price: 22_000, came: [], kept: [], gone: [] },
  fog: { name: 'FOG MACHINE', price: 26_000, came: [], kept: [], gone: [] },
  cardboard: { name: 'CARDBOARD YOU', price: 32_000, came: [], kept: [], gone: [] },
  lamp: { name: 'LAVA LAMP', price: 38_000, came: [], kept: [], gone: [] },
  horse: { name: 'VERY SMALL HORSE', price: 75_000, came: [], kept: [], gone: [] },
}

/** The bird has said his last two words. */
export const BIRD_CHAT: readonly string[] = [
  '{SAID}', '{SAID} LMAO', 'the bird said {said}', '{said}. thank u bird', 'LET THE BIRD TALK', 'bird gets it', 'clip the bird',
  'who taught it that', 'you taught it that', 'the bird does him better than him', 'bird for mod', 'ok now both of you',
  'he has a bird that agrees with him', 'the bird has better comedic timing', '{SAID} {SAID} {SAID}', 'its catching up',
  'i only listen to the bird', 'bird tts when', 'the bird is in his ear', 'say it again bird',
]
/** Something went wrong, and the bird remembered what he had said about that. */
export const BIRD_OLD_CHAT: readonly string[] = [
  'NOT NOW BIRD', 'THE BIRD REMEMBERS', 'he did say that', '{SAID} LMAOOO', 'THE TIMING', 'bird 1 streamer 0', 'it waited for this',
  'it has been holding that all day', 'the bird keeps receipts', 'who needs a clip channel', 'betrayed by a bird', '{said} huh',
  'that bird is a witness', 'he trained his own hater', 'LMAO the bird was there',
]
