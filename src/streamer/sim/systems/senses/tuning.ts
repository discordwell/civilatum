import type { Valence } from './types'

/** Every number the senses run on (stream.md sections 4, 6, 8 and 14). */
export const SENSES = {
  /** The talk meter's window: talkShare is the share of the last 10 s spent talking. */
  talkWindowSec: 10,
  /** The face's window: happy, frustrated, bored shares and swings over the last 30 s. */
  faceWindowSec: 30,
  /** A microphone report older than this means the microphone stopped: the player is not talking. */
  voiceStaleSec: 0.5,
  // The voice meter hears the game's own music through speakers as talk now and then (notes/voicefix-open-defects.json),
  // so its talk counts only once held the way speech is. Measured on the meter as the sim sees it
  // (notes/build-polish-w3d.md): the score through a room, once the meter has heard it for a few seconds, reads blips
  // of 0.4-0.5 s, never more and never two within half a second; Gacha Gamblor's sounds spurts of up to 1.1 s; an
  // ordinary sentence holds 1.0-1.3 s after it starts, and the meter breaks some at a comma for 0.1-0.3 s.
  /**
   * A second of typing a prompt is this much of a second of talk: chat reads along. Until 2026-12-28 it was silence, so the
   * one thing the game is about cost most of all: by hand a prompt of 50 letters took 15 to 25 points of interest.
   */
  typedTalk: 0.5,
  /** Typing goes on for this long after a key: the pause of somebody who looks for the next one. */
  typedGapSec: 1,
  /** The microphone's talk counts once its stretch has held this much talk. */
  talkHoldSec: 1,
  /** A stretch of the microphone's talk goes on across a gap this long, and ends after a longer one. */
  talkGapSec: 0.5,
  /** Words recognized count as talk this long after they arrive. */
  heardTalkSec: 0.5,
  /** Say box: each character mashed buys 1/8 s of air, so 1 s of mashing (about 27 characters) buys about 3.4 s. */
  airCharsPerSec: 8,
  /** A Say line holds at most this many characters; Enter sends it. */
  sayMaxChars: 60,
  /** Air queued ahead of now, at most. Talking takes the hands: you cannot bank a minute of it. */
  airQueueMaxSec: 8,
  // (play-w3d defect 2) A keys player whose keys a game holds (a playtest, Deadwatch, Gacha Gamblor) cannot reach the
  // Say box. A call-out is their mouth there: one press, one short line, about as long as it takes to shout one. It
  // never banks, so a press about every 3 s talks as much as a streamer who talks most of the time (the talk factor
  // tops out at three quarters of the time), and one who never presses is silent.
  /** A call-out's air, from the press. */
  calloutSec: 3,
  // (verify-keysplay-w3e-r1) A call-out is about what the hands are doing: T mashed on the playtest's pack screen, never
  // packing or driving, out-talked a player driving and calling out. A press counts only while the hands play.
  // T opens a line over his face, and the game waits while he types into it (user, 2026-12-22: "you can type and it'll read
  // your 'responses' live to you"). It buys him nothing but the time: for chat it is a paused game.
  /** After words of his own the game waits this long for his hands. */
  handsBackSec: 0.7,
  /**
   * He is in the middle of a line for this long after its last key, and until chat has had its say about it. Until 2026-12-29 six
   * seconds of looking for a word were enough for midnight to throw the sentence away.
   */
  lineIdleSec: 60,
  lineHeardSec: 4,
  /** A playtest is being played while it took the player's input within this long (stream/played). */
  playedSec: 3,
  /** After a wave or a drive, what waited for his hands comes one by one for this long, so many seconds apart. */
  breatherSec: 15,
  apartSec: 3,
  /** Silence this long is dead air: the "..." bubble over the face. Chat waits longer to ask (CHAT.silence). */
  deadAirSec: 5,
  /** A neutral face held this long before the camera reads as bored. */
  boredAfterSec: 10,
  // On the desk your face is half as tall as the stream, so one asleep tells everybody the stream is dull: on keys it is
  // awake as long as anything is touched. Until 2026-12-28 it fell asleep after ten seconds without = or -, in the middle
  // of a fight in Deadwatch.
  /** On keys the face falls asleep when nothing has been touched for this long. */
  asleepAfterSec: 30,
  // (user, 2026-12-14) "It should force you to have visibly angry or visibly excited expressions. I'm fine with it
  // making you look a little bit ridiculous while you're playing the damn thing."
  // Measured on the camera's readings of 190 acted CREMA-D clips (ui/senses/bench/face-line.ts, notes/build-wire-w3.md):
  // at 0.7 held 1 s, 20% of mild happy lines (LO) cross against 61% of exaggerated ones (HI), and 11% of mild angry
  // lines against 33% of exaggerated (the camera reads a shouted scowl poorly); no neutral line crosses. Crossing at
  // all, with no hold, 53% of mild smiles counted: a held face is what tells a mugged face from a polite one.
  /** A camera's happy or frustrated read is big from this strength (0..1); smaller, the face is neutral. */
  bigFace: 0.7,
  /** Once big, it stays big while it is this big, so a grin held through a sentence does not flicker. */
  bigFaceKeep: 0.4,
  /** A big face counts once held this long. */
  bigFaceHoldSec: 1,
  // (play-w3f defect 1) "Keyboard players get the same two states from keys" (SPEC 6), and big expressions rewarded, not a
  // key pressed every few seconds. Measured with notes/build-playfix-w3g/face.ts (4 seeds, days 1-2, the keys bot's
  // play under each face): a keys player who presses = or - at each moment it sees, and only then, scores a face of
  // 0.93 / 0.72 / 0.92 with Gacha Gamblor / code / Deadwatch on stream at 4 s a press, 0.99 / 0.78 / 0.97 at 8 s, 1.00
  // / 0.82 / 0.99 at 10 s. A camera player who shows a big face for 3 s at every moment scores 0.89 / 0.67 / 0.88, one
  // who mugs (a big grin always, a scowl every 12 s) 1.16 in all three. At 8 s the reacting keys player sits above the
  // reacting camera player and its interest within 1-7% of the mugger's on the games (61 / 61 against 66 / 60), and one
  // press covers a 5 s ad read said smiling. On code, where moments come every 8 s or so and not every 3 s, the hold
  // is what the face is made of: a keys player who presses = once every 15 s scores 0.88 at 8 s a press, 14.5% under
  // the fake camera's swings (1.03), just inside the 15% the keys face must stay within (verify-playfix-w3g-r1); 0.92
  // at 10 s, 11% under. The average profile publishes on day 12.75 at 10 s and 12.58 at 8 s, the same within the noise
  // of seeds 1-12 (notes/fix-playfix-w3g-r1/pace.ts).
  /** An emote key holds the face this long a press. */
  emoteSec: 10,
  /** Recognized words are kept this long for other systems to match, then dropped. */
  heardKeepSec: 5,
  // (verify-playfix-w3g-r2) The on-device recognizer reports a line 0.4 to 1.25 s after its first sound
  // (senses/speech/speech.ts, Chrome 158, 300 lines; the fake keeps that cadence), so words reach the sim up to that
  // long after they are said. A rule timed from the words, as a playtest's 3 s to report a bug, takes them as said that
  // much earlier: judged when they arrived, a bug named 2 s after it left the screen was already past its 3 s.
  /** Words heard reach the game up to this long after they are said. */
  heardLateSec: 1.25,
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
