import { bot } from '../roll/bot'
import { BUGS as TOY } from '../roll/bugs'
import { COURSES, floor } from '../roll/course'
import { create, step } from '../roll/engine'
import { free, IDLE, locked, openTitle, wake } from '../roll/menu'
import type { Bug, Input, Moment, Shot } from '../roll/types'
import { MOUSE_SWITCH } from './bugs'
import { DT, GOAL_LINGER, configOf, driveTime, end, glimpse, has, moment, newTest, reachGoal } from './core'
import type { BugId, EndReason, GoalProgress, MouseBuild, MouseConfig, MouseState } from './types'

// The mouse on its cheese as a playtest: the thin layer between the toy (src/streamer/roll/) and the stream. It starts
// the build's course with the bugs that are on, tells the stream what happens in it and which bugs the picture shows,
// and ends the playtest. The toy knows nothing of any of it.

export type MouseInput = Input

/** Seconds between the button and the end of the playtest. */
const BUTTON_LINGER = 4.6
const configured = (s: MouseState) => configOf(s) as MouseConfig
/** How high the goal of its course is, in whole metres. */
const topOf = (s: MouseState): number => {
  const c = COURSES[configured(s).course]
  return Math.round(floor(c, c.goal))
}
const isToy = (b: BugId): b is Bug & BugId => MOUSE_SWITCH.has(b)

export function createClimb(cfg: MouseConfig, seed: number, bugs: readonly BugId[], known: readonly BugId[] = []): MouseState {
  const test = newTest<MouseBuild>(cfg.id, seed, bugs, known)
  const roll = create({ seed, bugs: test.bugs.filter(isToy), course: cfg.course })
  if (has(test, 'menus')) openTitle(roll)
  return { ...test, roll, told: 0 }
}

/**
 * One tick. What shows is counted before the goal is, as in a drive: a bug on screen at the top keeps its stamp away. `shot`
 * is the last picture, for what may or may not be in it.
 */
export function stepClimb(s: MouseState, input: MouseInput, shot?: Shot): void {
  if (s.phase === 'over') return
  s.tick++
  s.t += DT
  // The title and the pause stop the playtest's clock and nothing else: what is broken in them can be reported. A pause
  // that he did not ask for runs on, and with nobody to report it the cap ends it.
  if (s.roll.menu && !locked(s.roll)) s.driveStart += DT
  if (s.found.includes('pauseSoftlock')) free(s.roll)
  step(s.roll, input)
  for (const b of s.bugs) if (isToy(b) && TOY[b].seen(s.roll, shot)) glimpse(s, b)
  for (; s.told < s.roll.moments.length; s.told++) tell(s, s.roll.moments[s.told]!)
  if (s.roll.goal && !s.goalReached) {
    reachGoal(s)
    // The top is the end of it. A few seconds there, to enjoy it and to report what is still on screen; on the button a
    // little longer, so that the tune is over and he has looked at you before anybody stamps anything.
    s.closing = { tick: s.tick + Math.round((s.roll.pressed === null ? GOAL_LINGER : BUTTON_LINGER) / DT), why: 'goal', bug: null }
  }
  if (s.closing ? s.tick >= s.closing.tick : driveTime(s) >= configOf(s).seconds) endClimb(s, s.closing ? 'goal' : 'time')
}

/** The playtest is over, and so is any menu that was up: nothing is left to resume. */
export function endClimb(s: MouseState, why: EndReason): void {
  s.roll.menu = null
  end(s, why)
}

/** Tell the stream what the toy says happened. What is only to be heard (weight 1) is the toy's own. */
function tell(s: MouseState, m: Moment): void {
  if (m.kind === 'fall') {
    const f = s.roll.falls.at(-1)!
    const metres = Math.round(fellBy(f) * 10) / 10
    moment(s, { kind: 'fall', t: s.t, metres, weight: m.weight })
  } else if (m.kind === 'save') moment(s, { kind: 'save', t: s.t, weight: 2 })
  else if ((m.kind === 'thunk' || m.kind === 'up') && m.weight > 1) {
    moment(s, { kind: 'thunk', t: s.t, weight: m.kind === 'up' ? m.weight : 3 })
  }
}

/** The bot's hands. It looks at the title for three seconds, and presses anything. */
export function botClimb(s: MouseState): MouseInput {
  if (s.roll.menu && s.roll.menu.age >= IDLE) wake(s.roll)
  return bot(s.roll)
}

/** Held keys as the toy reads them: W and S (or Up and Down) trot, A and D (Left and Right) lean, Space crouches. */
export function climbKeys(held: ReadonlySet<string>): MouseInput {
  const up = held.has('w') || held.has('ArrowUp')
  const down = held.has('s') || held.has('ArrowDown')
  const left = held.has('a') || held.has('ArrowLeft')
  const right = held.has('d') || held.has('ArrowRight')
  return { drive: Number(up) - Number(down), lean: Number(right) - Number(left), jump: held.has(' ') }
}

/** Did this tick's input do something in the game as it stands (played.ts has the car's)? A tumble takes no keys. */
export const climbPlays = (s: MouseState, i: MouseInput): boolean =>
  s.phase === 'drive' && !s.roll.menu && !s.roll.fall && !s.roll.goal && (i.drive !== 0 || i.lean !== 0 || i.jump === true)

/** How high it is now. */
export const heightOf = (s: MouseState): number => Math.max(0, Math.round(s.roll.height))

export const climbProgress = (s: MouseState): GoalProgress => {
  const need = topOf(s)
  return { have: s.goalReached ? need : Math.min(need, Math.round(s.roll.best)), need }
}

/** Metres he went down, however far the canvas threw him up again. */
const fellBy = (f: MouseState['roll']['falls'][number]): number => Math.max(f.drop, f.deep)
export const longestFall = (s: MouseState): number => Math.round(Math.max(0, ...s.roll.falls.map(fellBy)))
