// Streaming 101, day 1. (user, 2026-12-22) "There is a tutorial; for the first day you aren't vibecoding at all ... Then
// it'll give you streaming 101: play a game, make exaggerated facial expressions, call out superchats / key subscribers."

export type Lesson = 'game' | 'face' | 'superchat' | 'subscriber'

export interface IntroState {
  learned: Lesson[] // in LESSONS order
  nextAt: number // clock sec the next one starts: chat gets a beat to react to the last. After the last, when its line goes
  playedSec: number // seconds a game has been on the stream
  balls: number // Gacha Gamblor's, landed
  /** The face lesson: told what it is about, then the happy face held under the green light, then the angry one under the red. */
  face: { step: 'told' | 'happy' | 'angry'; sec: number }
  holds: boolean // a name is to be said: the game on the stream stands still
  playsAt: number // clock sec at which a game a lesson handed back plays again (dayOne.ts heldFor)
  paid: number // what the superchat pays
  months: number // how long the key subscriber has been one
}

export type IntroAction = { type: 'intro/read' } // the player has read what the face lesson is about
export type IntroEvent = { type: 'intro/learned'; lesson: Lesson } | { type: 'intro/done' }

export interface IntroTypes {
  slice: IntroState
  action: IntroAction
  event: IntroEvent
}
