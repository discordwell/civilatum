import type { Valence } from './types'

/** Every number the senses run on (stream.md sections 4, 6, 8 and 14). */
export const SENSES = {
  /** The talk meter's window: talkShare is the share of the last 10 s spent talking. */
  talkWindowSec: 10,
  /** The face's window: happy, frustrated, bored shares and swings over the last 30 s. */
  faceWindowSec: 30,
  /** A microphone report older than this means the microphone stopped: the player is not talking. */
  voiceStaleSec: 0.5,
  /** Say box: each character mashed buys 1/8 s of air, so 1 s of mashing (about 27 characters) buys about 3.4 s. */
  airCharsPerSec: 8,
  /** A Say line holds at most this many characters; Enter sends it. */
  sayMaxChars: 60,
  /** Air queued ahead of now, at most. Talking takes the hands: you cannot bank a minute of it. */
  airQueueMaxSec: 8,
  /** Silence this long is dead air: the "..." bubble and "??" in chat. */
  deadAirSec: 5,
  /** Neutral held this long reads as bored, in every mode. */
  boredAfterSec: 10,
  /** An emote key holds the face this long a press. */
  emoteSec: 4,
  /** Recognized words are kept this long for other systems to match, then dropped. */
  heardKeepSec: 5,
  /** One exclamation heard counts once in this long: interim results repeat it. */
  speechGestureGapSec: 1.5,
  /** Exclamation words after normalizing (soundKey: "Let's GOOO" is lets, go), with the reaction they read as. */
  exclaim: { yes: 1, yeah: 1, lets: 1, w: 1, pog: 1, no: -1, bro: -1, why: -1, what: 0, wow: 0, omg: 0 } as Record<string, Valence>,
  /** Two-track: a prompt key within this long of a speaking tick counts as typing while talking. */
  twoTrackKeySec: 0.5,
  /** The combo rises this much a second while two-track (half with mashed prompts), and falls this much otherwise. */
  twoTrackUp: 1 / 8,
  twoTrackDown: 1 / 3,
  /** The combo re-arms its "HOW" below this. */
  twoTrackRearm: 0.5,
  /** Credit: voice level alone cannot tell what you said; speech can. Reading your prompt aloud is one stream. */
  creditLevel: 0.7,
  creditSpeech: 1,
  creditReadAloud: 0.3,
  /** Heard words that are this share or more of the prompt's words: the player is reading the prompt aloud. */
  readAloudShare: 0.3,
}
