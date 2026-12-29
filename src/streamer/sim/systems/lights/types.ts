// The lights behind the game. (user, 2026-12-22) "We can indicate this by having a colored area around the game, not an
// explict ring but like TV backlighting, that's green when you're expected to be happy and red when you're expected to be
// angry. Other times you're allowed to do whatever ... the red & green lights will stay on for like 15 seconds and after the
// first you're penalized or rewarded for your expression."

export type Feeling = 'happy' | 'angry'

/**
 * What turned them on: the lesson on day 1, or one of the games' own big moments ('closed': Gamblor shuts his shop; 'finish': a
 * build of his, for the first time; 'launch': his game is out).
 */
export type Cue = 'lesson' | 'bigWin' | 'closed' | 'victory' | 'defeat' | 'crash' | 'oneshot' | 'finish' | 'launch'

export interface Light {
  feeling: Feeling
  cue: Cue
  at: number // clock sec it came on
  until: number | null // clock sec it goes off; null: until the lesson turns it off
  face: 'right' | 'wrong' | 'none' // the face right now: the one it asks for, the opposite one, or neither
  rightSec: number // seconds of the right face since the first moments
  judgedSec: number // seconds since the first moments
}

export interface LightsState {
  on: Light | null
  today: { cues: number; nailed: number } // cues, and the ones with the right face for most of it
}

export type LightsAction = { type: 'lights/none' }
export type LightsEvent =
  | { type: 'lights/on'; feeling: Feeling; cue: Cue }
  | { type: 'lights/face'; feeling: Feeling; cue: Cue; face: Light['face'] } // the face came right, or went wrong
  | { type: 'lights/off'; feeling: Feeling; cue: Cue; nailed: boolean }

export interface LightsTypes {
  slice: LightsState
  action: LightsAction
  event: LightsEvent
}
