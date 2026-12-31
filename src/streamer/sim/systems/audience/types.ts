// The audience: chat's interest, the viewers it brings and the fans who come back tomorrow (SPEC section 4, from
// stream.md sections 1 to 6 and economy.md's viewers and fans).
import type { Moment as DriveMoment, Tier } from '../../../builds'
import type { MomentKind as AgentMoment } from '../../../content/coding'
import type { MomentKind as DeadwatchMoment } from '../../../deadwatch/report'
import type { Slot } from '../../../gacha/types'
import type { Source } from '../desk/types'
import type { Expr, Via } from '../senses/types'

/** What the stream's entertainment reads from the other systems. Each one sets its part through feedAudience(). */
export interface AudienceInputs {
  /** Build progress p, 0..1: build points over the final tier's. Set by the build system. */
  progress: number
  /** The build's tier, 0..8. A new tier makes the game window fresh again. Set by the build system. */
  tier: number
  /** The player is playtesting the game window now (it is worth more played than watched). Set by the build system. */
  playtesting: boolean
  /** Publish stands on the stream, or he has pressed it: interest can only rise. Set by the build system. */
  held: boolean
  /** Gacha Gamblor: drops a second averaged over 4 s, the bet level 0..3, auto-spin on. Set by the gacha system. */
  gacha: { rate: number; bet: number; auto: boolean }
  /**
   * Deadwatch's report: skill over the last 8 s (0..1), autopilot, idle, or away: the keys elsewhere for no longer than
   * DEADWATCH.awaySec (a paused game, not an idle one). Set by the Deadwatch system.
   */
  deadwatch: { perf: number; autopilot: boolean; idle: boolean; away: boolean }
  /** He has answered a viewer or a guest in the last CHAT.answeredWindowSec. Set by chat. */
  answered: boolean
  /**
   * Code is at work: a job working (agents codeAtWork). While it is not
   * (and AUDIENCE.codeGraceSec after), and no prompt is being typed, a terminal on stream is worth no more than just
   * chatting. Set by the agents system.
   */
  codeCan: boolean
  /**
   * A prompt is being typed into a terminal whose start the money pays (agents codeTyped): code while the keys come,
   * with no grace after. Set by the agents system.
   */
  codeTyping: boolean
  /** A guest is in chat: code on stream beats every other source and does not wear. Set by the guests system. */
  guests: boolean
  /** A sponsor's ad read is under way: content is worth 0.6, or 0.9 while you grin. Set by the inbox. */
  adRead: boolean
}

/** Novelty, 0..1: how fresh each source still is to chat (stream.md 3). */
export interface Novelty {
  code: number // run-long; recovers off stream only up to today's opening value
  game: number // fresh at each tier
  // The current build's first look: fresh at each tier, worn by playtesting it on stream. Above 1 it is held whole:
  // 1 + the seconds of first laps left over AUDIENCE.gameLookWearSec.
  look: number
  gacha: number // fresh each morning
  deadwatch: number // fresh each morning
}

/**
 * The Deadwatch excitement (user, 2026-12-21): what chat has built up for its return, by index.ts excite(). Chat's
 * lines about it and the line under the needle read `level`; nothing else says how much is left.
 */
export interface Excitement {
  level: number // 0..1: whole when a run starts, spent after AUDIENCE.exciteWearSec of play
  offSec: number // live seconds Deadwatch has been off the stream since the hands last played it there
  backSec: number // seconds the hands have played it since it was last off for AUDIENCE.exciteAwaySec
  left: boolean // his return is no news: too little had built up, or the keys have been elsewhere since (a prompt typed)
}

/** Every kind of thing a system opens as a moment. Chat has a row for each (chat/moments.ts): a new one needs its lines there. */
export type MomentKind =
  | DriveMoment['kind']
  | DeadwatchMoment
  | AgentMoment
  | Slot
  | 'near miss' // a ball at the Jackpot's rim; a car's is 'nearMiss'
  | 'called' // left or right, so many right in a row
  | 'calledWrong' // and there it ends
  | 'closed' // ten: Gamblor shuts his shop
  | 'tier'
  | 'firstLook'
  | 'itsBack'
  | 'fire'
  | 'slop'
  | 'escapeOwner'
  | 'two-track'
  | 'donation'
  | 'shoutout'
  | 'guests'
  | 'sold' // his game, once it is out: a round number of copies, or of reviews

/** Something viewers see happen, open for a reaction for 2.5 s (stream.md 6). */
export interface Moment {
  id: number
  kind: string // what happened, in a word or two: 'jackpot', 'death', 'donation', 'steer'
  valence: 1 | -1 // a happy thing or a bad one
  size: number // 1 small, 2 to 3 big, 5 huge
  at: number // clock sec
  until: number
  reacted: boolean
}

/** What he did that lifts interest at one go: the word for it stands beside the number (ui/live/lift.ts). */
export type Deed = 'answer' | 'name' | 'guest' | 'face' | 'fell' | 'called' | 'bird' | 'twoTrack'
export interface Gain {
  what: Deed
  points: number
  at: number // clock sec
}

/** Chat's mood, by interest: under 25, 25 to 50, 50 to 75, over 75. Chat's texture follows it. */
export type MoodBand = 0 | 1 | 2 | 3

/** One stream's record, for the summary and the next day. */
/** The clip of the day: the biggest moment viewers saw, and the face he had in it. */
export interface Clip {
  kind: string
  size: number
  sec: number
  expr: Expr
  source?: Source
  about?: string
  tier?: Tier // of a playtest: the build that was played
  worth?: number // as the clip of the day (tuning.ts clip)
}

export interface AudienceDay {
  openInterest: number
  openViewers: number
  openFans: number
  closeInterest: number
  closeViewers: number
  closeFans: number
  peakViewers: number
  liveSec: number
  interestSec: number // interest x seconds: the day's average is interestSec / liveSec
  viewerSec: number
  shareSec: Record<Source, number> // seconds of the stream each source held, weighted by its share
  moments: number
  reacted: number
  missed: number // big moments (size 3 or more) nobody reacted to
  clip: Clip | null
  trace: { interest: number[]; viewers: number[] } // a sample every AUDIENCE.traceSec from the open, for the summary
  openProgress: number // build progress when the stream opened, for the summary's "from"
  bonusFans: number // fans the day's-end bonus brought (the guests' visit)
  silenceFans: number // fans who left during today's silences (AUDIENCE.silenceFansSec)
}

export interface AudienceState {
  interest: number // 0..100
  viewers: number
  fans: number // carry over between days
  ent: number // S, the stream's entertainment this tick
  share: Record<Source, number> // what the stream showed this tick (onAir)
  novelty: Novelty
  excitement: Excitement
  codeOpen: number // code novelty when today's stream opened
  codeIdleSec: number // live seconds since code was last at work (inputs.codeCan); past AUDIENCE.codeGraceSec it is dull
  /**
   * What each game was worth the last tick the hands played it on today's stream (0 till they do): a paused game holds
   * AUDIENCE.pausedShare of it on the trip (pausedGame).
   */
  played: { gacha: number; deadwatch: number }
  /**
   * Gacha Gamblor's drop rate as its measure keeps it through the hands' trips (index.ts gachaRate, keepRate): `rate`
   * is what the trips' seconds took from the machine's own rate, put back; `machine` the machine's rate at the last
   * tick; `leftAt` the clock sec the keys left the machine (null while they are on it); `offAt` the last tick they were
   * off it (null till they leave it today); `backRate` the rate the measure read when they last came back.
   */
  kept: { rate: number; machine: number; leftAt: number | null; offAt: number | null; backRate: number }
  /**
   * What each game was worth paused the last tick the keys were off it (Gacha Gamblor: a trip paused it): the return's
   * floor (index.ts backPaused, gachaBack). Held apart from `played`, which goes on following the play.
   */
  paid: { gacha: number; deadwatch: number }
  /** What the playtest on stream is worth, followed as `played` is, and how long chat still stays with it once it is over. */
  tested: { worth: number; sec: number }
  tier: number // the tier the game window's novelty last reset at
  guestsWere: boolean // the guests were in chat last tick: their leaving refreshes code
  glow: number // 1 while a guest is on call, and down to 0 over AUDIENCE.guestsGlideSec after: what they lift, code and viewers
  deadSec: number // seconds at interest 0; 15 end the stream
  gain?: Gain // the last thing he did that lifted it at one go
  closing: number | null // the last stream's closing interest: 0 for a dead stream
  mood: MoodBand
  moments: Moment[] // open reaction windows
  bursts: { perSec: number; until: number; follow?: number }[] // viewers arriving at once: a raid, gift subs (viewerBurst)
  fanBonus: number // fans grow by this share at the day's end (fanBonusTonight)
  silenceLoss: number // fans who have left during the silence under way; 0 while there is none
  inputs: AudienceInputs
  today: AudienceDay
  yesterday: AudienceDay | null
}

export type AudienceEvent =
  // source: the window it happened in, when only that window on stream shows it (an agent moment: 'terminal')
  // about: which one of its kind (a bug, a trick, a crash). n: its number, as metres fallen or a trick's points
  | { type: 'audience/moment'; id: number; kind: MomentKind; valence: 1 | -1; size: number; source?: Source; about?: string; n?: number }
  | { type: 'audience/reacted'; id: number; matched: boolean; via: Via } // a reaction landed on a moment
  | { type: 'audience/missed'; id: number } // a big moment passed with no reaction: "no reaction??"
  | { type: 'audience/mood'; band: MoodBand }
  | { type: 'audience/deadwatchBack' } // his first shot at Deadwatch after a good while off it, and chat is excited
  | { type: 'audience/zero' } // interest hit 0: 15 s to win chat back

export interface AudienceTypes {
  slice: AudienceState
  action: never
  event: AudienceEvent
}
