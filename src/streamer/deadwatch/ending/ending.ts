// The two endings of a match, fifteen seconds each: what a picture of one is given, the beats the picture and the music
// (score.ts) share, and the words. (user, 2026-12-22) "Deadwatch it's winning a Victory Royale or some key match; the
// game shows fireworks and your character dancing. Normally games don't have big "you lose" animations but we'll make
// an exception here." They are a scene of their own on a canvas of their own, whichever look draws the match.
import type { Box } from '../hud'
import type { GroundId } from '../map'

/** Where an ending plays, by where the match did. */
export type Place = 'depot' | 'office' | 'baths'
export const placeOf = (ground: GroundId = 'depot'): Place => (ground === 'lunch' ? 'office' : ground)
/** What her tram and the sign at its stop call it. */
export const STOPS: Readonly<Record<Place, string | null>> = { depot: null, office: 'OFFICE', baths: 'BATHS' }

/** Seconds of a beat at 128 a minute: an ending (engine MATCH.endingSec) is 32 of them, eight bars. */
export const BEAT = 60 / 128

export interface EndingFrame {
  won: boolean
  /** Seconds into it, 0 to 15. The picture is worked out from this alone, so any moment of it can be drawn at any time. */
  sec: number
  /** Won: matches in a row now, this one with them. Lost: the ones in a row that this loss ended, 0 for none. */
  streak: number
  /** Where it was played: the depot when left out. A loss is theirs wherever they live. */
  ground?: GroundId
  /** The picture's size in CSS pixels, and the canvas's pixels to one of them. */
  w: number
  h: number
  dpr: number
  /** Your face over the picture's right: everybody in the scene and every word of it plays in the STAGE beside it. */
  cover: Box | null
}

/** The part of the picture's width a face under a light leaves free, from the left. */
const STAGE = 0.6

/** How wide the part of the picture is that the scene plays in, from its left edge. */
export const stageOf = (f: Pick<EndingFrame, 'w' | 'cover'>): number => (f.cover ? STAGE * f.w : f.w)

export interface EndingPicture {
  draw(f: EndingFrame): void
  dispose(): void
}

/**
 * Two canvases, one on the other, sized by the view before each frame: `scene` for the place and whoever is in it,
 * `words` (transparent) over it. Null when this browser cannot draw it.
 */
export type MakeEnding = (canvas: { scene: HTMLCanvasElement; words: HTMLCanvasElement }) => EndingPicture | null

/**
 * The win, in beats. She is the pair of tan gloves the player has had in front of them all along: they snap their
 * fingers, the camera pulls back at `reveal`, and there is the rest of her. Two dances of her own, both from her work:
 * the ticket punch (a double click of the punch on every second beat) and the bell cord (two pulls, ding ding).
 */
export const WIN = {
  snaps: [0, 1, 2, 3],
  reveal: 4,
  /** The first dance: a punch at each of these, clicking. Her hips go on every beat. */
  punchFrom: 4,
  punches: [5, 5.5, 7, 7.5, 9, 9.5, 11, 11.5, 13, 13.5, 15, 15.5],
  /** The second: a pull at each of these, one arm then the other. */
  bellFrom: 16,
  bells: [16, 16.5, 18, 18.5, 20, 20.5, 22, 22.5, 24, 24.5, 26, 26.5],
  /** The finish: a stomp, a stomp, up in the air, down into the pose, and the cap comes down on her head. */
  stomps: [28, 29],
  land: 30,
  cap: 31,
  rockets: [4, 8, 12, 16, 16.5, 20, 22, 24, 26, 28, 29, 30, 30.5, 31],
} as const

/**
 * The loss, in beats. YOU lands, LOSE lands; the trombones go down the stairs; one of the dead has her cap on and
 * laughs at the player; the streak is counted down to nothing; the dead do her dance; and the words come back.
 */
export const LOSS = {
  you: 0,
  lose: 2,
  wahs: [4, 5, 6, 7],
  laughs: [8, 8.5, 9, 9.5, 10, 10.5],
  /** With a streak: it shows at `count`, runs down to 0 and is smashed at `gone`. */
  count: 12,
  gone: 15,
  /** The dead dance; a taunt comes up at each of `taunts`. */
  danceFrom: 16,
  taunts: [16, 19, 22],
  /** YOU LOSE again, and again, and bigger. */
  stamps: [24, 25, 26, 27],
  last: 28,
} as const

export const WORDS = {
  won: 'YOU WIN',
  /** Who she is: her name, and under it that she is the player. */
  name: 'DOT',
  who: 'NIGHT CONDUCTOR. THIS IS YOU.',
  inARow: (n: number): string => (n > 1 ? `${n} WINS IN A ROW` : 'STREAK: 1'),
  lost: ['YOU', 'LOSE'],
  /** Over the count, and in its place once it is smashed. */
  streak: 'YOUR STREAK',
  gone: 'GONE',
  /** In the count's place when there was no streak to lose. */
  none: 'NO STREAK. NOTHING. YOU.',
  taunts: ['YOU HAD A GUN', 'THEY HAVE NO BRAINS', 'THEY WON'],
  again: 'YOU LOSE',
} as const
