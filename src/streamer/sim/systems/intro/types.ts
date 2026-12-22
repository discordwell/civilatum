// Streaming 101, day 1. (user, 2026-12-22) "There is a tutorial; for the first day you aren't vibecoding at all ... Then
// it'll give you streaming 101: play a game, make exaggerated facial expressions, call out superchats / key subscribers."

export type Lesson = 'game' | 'face' | 'superchat' | 'subscriber'

export interface IntroState {
  learned: Lesson[] // in LESSONS order
  nextAt: number // clock sec the next one starts: chat gets a beat to react to the last
  playedSec: number // seconds the hands have played a game
  faces: { happy: boolean; frustrated: boolean } // the big faces pulled so far
  paid: number // what the superchat pays
  months: number // how long the key subscriber has been one
}

export type IntroAction = { type: 'intro/none' }
export type IntroEvent = { type: 'intro/learned'; lesson: Lesson } | { type: 'intro/done' }

export interface IntroTypes {
  slice: IntroState
  action: IntroAction
  event: IntroEvent
}
