// The senses: the player's mouth and face as the sim knows them (stream.md sections 8, 9, 14 and 18). The sim never
// touches a microphone or a camera. The browser turns each sense into these actions, and keys send the same actions,
// so a bot plays every mode and the game is whole with no device at all.
import type { Span } from '../../util'

/**
 * What the face shows. bored includes a neutral face held too long before a camera, and hands that touch nothing on keys;
 * away is no face in view for 2 s (camera only).
 */
export type Expr = 'happy' | 'frustrated' | 'neutral' | 'bored' | 'away'

/** Microphone: off, a level meter (talking, yelling, silence), or the browser's on-device speech recognition too. */
export type Mic = 'off' | 'level' | 'speech'
export interface SensesConfig {
  mic: Mic
  camera: boolean
}

/** How a reaction reached the sim. */
export type Via = 'camera' | 'voice' | 'speech' | 'keys'
/** +1 a happy reaction (a grin, "let's go"), -1 a frustrated one (a scowl, "no"), 0 either (a yell, "what"). */
export type Valence = 1 | -1 | 0

/** A sense the gear check can read again: the player's normal voice, or their resting face. */
export type Calibrated = 'voice' | 'camera'

/** A game that takes the player's keys while its window has focus: what a call-out is about. */
export type HandsGame = 'gacha' | 'deadwatch' | 'roblox'

/** The camera's last read, and whether its happy or frustrated face is big and held long enough to count. */
export interface CameraRead {
  expr: Expr // what the camera reads
  strength: number // how big the expression is, 0..1; 1 for a face named outright (a bot, a script)
  at: number // clock sec of the read
  big: boolean // a happy or frustrated read crossed SENSES.bigFace and has not fallen under SENSES.bigFaceKeep
  bigSince: number // clock sec it became big; it shows once held SENSES.bigFaceHoldSec (named outright: at once)
  shown: Expr // the face the game takes from the camera now: a pole not yet big and held is neutral
}

/** A tick of the talk log: talk that counted, the microphone's talk waiting for its stretch to hold, or quiet. */
export type TalkTick = 'talk' | 'waiting' | 'typed' | 'quiet'

/** The microphone's talk since its last long gap: talk adds up, and the stretch holds once there is enough of it. */
export interface MicStretch {
  talkSec: number // talk heard in it
  gapSec: number // since its last talk
  held: boolean // it has held: its talk counts
  waitingSec: number // its talk not counted yet, credited if it holds
}

/** The line he types by hand, in the Say box or, with a game under his hands, over his face (T). Clock seconds. */
export interface TypedLine {
  open: number | null // when it was opened over his face; null while it is shut
  keyAt: number // when a key last went into words he has not said yet
  saidAt: number // when he last said some
  backAt: number // when his hands are back on the game that waited for them
}

export interface SensesState {
  config: SensesConfig // set from the title's senses setting; stored with the run
  // The microphone's last report, at clock sec, and at the meter's own clock (ms) when the report carries it.
  voice: { speaking: boolean; level: number; yell: boolean; at: number; ms?: number }
  // The keys player's mouth: characters mashed into the Say line, and when the air of the last Say line or call-out runs
  // out.
  say: { chars: number; airUntil: number }
  line: TypedLine
  playedAt: number // clock sec the playtest last took the player's input (stream/played): a call-out needs play
  fullAt: number // clock sec a game last had both his hands (handsFull)
  cameAt: number // clock sec something that needs other keys last came
  talking: boolean // this tick: the microphone hears speech, or a Say line is still playing (what the meter hears now)
  // This tick chat hears the player talk (hearTalk in index.ts states the rule): a Say line, words just recognized, or
  // the microphone's talk once its stretch has held. Silence, talk share, two-track and the ad read go by this.
  chatHears: boolean
  talkCredit: number // seconds of talk that counted this tick: dt, plus a stretch's waiting talk on the tick it holds
  mic: MicStretch // the microphone's current stretch of talk
  heardAt: number // clock sec words were last recognized
  talkLog: Span<TalkTick>[] // the last 10 s of talk
  silentSec: number // since the player last talked, as counted
  camera: CameraRead | null // the camera's last read; null until it reports
  hold: { expr: Expr; until: number } // an emote key or a reaction holds the face on this
  expr: Expr // what the cartoon face shows this tick
  neutralSec: number // how long the face has been neutral, and on keys the hands still: then it reads bored
  faceLog: Span<Expr>[] // the last 30 s of the face
  heard: { words: string[]; at: number }[] // words recognized in the last few seconds, lower case; then dropped
  speechGestureAt: number // the last exclamation heard, so one shout counts once
  twoTrack: {
    combo: number // 0..1: rises while talking and typing at once, falls otherwise
    credit: number // 0..1: how sure the game is the two tracks differ (voice level 0.7, speech 1 or 0.3)
    armed: boolean // the next full combo is a moment ("HOW"); re-arms below half
    keyAt: number // the last prompt key, at clock sec
    mash: boolean // the last prompt was mashed, not typed: half as fast to build
    words: string[] // the prompt being typed, lower case: talking it aloud is one track, not two
  }
  today: { liveSec: number; talkSec: number; deadAirSec: number; twoTrackSec: number; longestSilentSec: number }
  bestTwoTrackSec: number // the run's best day
  gear: { excited: boolean; angry: boolean } // the gear check's two faces, each shown big since the camera last calibrated
}

export type SensesAction =
  | { type: 'stream/senses'; mic: Mic; camera: boolean } // which senses the player turned on
  // The level meter, ten times a second and at once when talk starts or stops. `ms` is the meter's own clock at the
  // reading: the microphone's talk is timed by it. Left out (a bot, a script), the sim's ticks time it.
  | { type: 'stream/voice'; speaking: boolean; level: number; yell: boolean; ms?: number }
  | { type: 'stream/heard'; words: string[]; final: boolean; typed?: boolean } // on-device speech: interim or final words; or a line he typed, as it is said
  // The camera's read, when it changes. `strength` 0..1 is how big a happy or frustrated face is; left out, the face is
  // named outright (a bot, a script) and counts as big.
  | { type: 'stream/face'; expr: Expr; strength?: number }
  | { type: 'stream/calibrate'; sense: Calibrated } // the gear check reads the player's normal voice or resting face again
  | { type: 'stream/emote'; expr: 'happy' | 'frustrated' } // the = (grin) and - (rage) keys
  | { type: 'stream/say'; keys: number } // keys mashed into the Say box
  | { type: 'stream/sayBack'; to: number } // Backspace, Option+Backspace: the Say line filled only up to `to` chars
  | { type: 'stream/sayEnter'; to?: string } // send the Say line; `to` is a chat message it shouts out (chat matches it)
  | { type: 'stream/line'; open: boolean } // T, with nobody to answer: the line over his face, for words of his own
  | { type: 'stream/typing'; words: boolean } // a key into his line; whether there are words in it now
  // While a game has the keys: one short line about that game (handsOnGame), or, while a guest or a viewer waits for an
  // answer, the answer
  | { type: 'stream/callout' }
  // The playtest took the player's input just now (a drive key while driving, a pack move, a stop card's answer, Enter on
  // the title): the Roblox window sends it about twice a second while they play. Deadwatch and Gacha Gamblor need none:
  // their reports and hand spins say it.
  | { type: 'stream/played' }
  // A key or the mouse, whatever it did: on keys the face is awake. The page sends it about once a second.
  | { type: 'stream/touched' }

export type SensesEvent =
  | { type: 'stream/gesture'; valence: Valence; via: Via } // something that reads as a reaction: a face change, a yell, an exclamation, an emote key
  | { type: 'stream/deadAir' } // 5 s of silence: the "..." bubble (chat waits longer: CHAT.silence)
  | { type: 'stream/said'; chars: number; to?: string } // a Say line went out
  // A call-out went out; its air runs to clock sec `until`. `to` (guest:<line id>, ask:<id>): it is the answer to that.
  | { type: 'stream/calledOut'; game: HandsGame; until: number; to?: string }
  // Recognized words, for chat to match names and keywords once. They may have been said up to `late` s before they
  // came (SENSES.heardLateSec): a rule timed from when they were said allows for it.
  // `raw` is them as written, for chat to throw one back; an event is in no save.
  | { type: 'stream/words'; words: string[]; raw: string[]; final: boolean; typed?: boolean; late: number }
  | { type: 'stream/twoTrackFull' } // the two-track combo filled: chat spams "HOW"
  | { type: 'stream/configured'; mic: Mic; camera: boolean } // the senses were switched: the browser side follows
  | { type: 'stream/calibrating'; sense: Calibrated } // asked for: the browser side runs it on the device

export interface SensesTypes {
  slice: SensesState
  action: SensesAction
  event: SensesEvent
}
