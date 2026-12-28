import { bot } from '../roll/bot'
import { floor } from '../roll/course'
import { create, step, type Bug, type Input, type State } from '../roll/engine'
import { T } from '../roll/tuning'
import { MOUSE_SWITCH } from './bugs'
import { DT, GOAL_LINGER, configOf, driveTime, end, glimpse, moment, newTest, reachGoal, toast } from './core'
import type { BugId, GoalProgress, MouseBuild, MouseState } from './types'

// The mouse on its cheese as a playtest: the thin layer between the toy (src/streamer/roll/) and the stream. It starts
// the toy with the bugs that are on, tells the stream what happens in it and which bugs the picture shows, and ends the
// playtest. The toy knows nothing of any of it, and another toy that keeps create, step, bot and these fields of the
// state (goal, best, falls, moments, walking, parked) can take its place here.

export type MouseInput = Input

/** How high the goal is, in whole metres. */
export const TOP = Math.round(floor(T.goal))

export function createClimb(build: MouseBuild, seed: number, bugs: readonly BugId[], known: readonly BugId[] = []): MouseState {
  const test = newTest(build, seed, bugs, known)
  const broken = test.bugs.flatMap((b): Bug[] => (MOUSE_SWITCH[b] ? [MOUSE_SWITCH[b]] : []))
  return { ...test, roll: create({ seed, bugs: broken }), told: 0 }
}

/** One tick. What shows is counted before the goal is, as in a drive: a bug on screen at the top keeps its stamp away. */
export function stepClimb(s: MouseState, input: MouseInput): void {
  if (s.phase === 'over') return
  s.tick++
  s.t += DT
  step(s.roll, input)
  for (const b of showing(s)) glimpse(s, b)
  for (; s.told < s.roll.moments.length; s.told++) tell(s, s.roll.moments[s.told]!)
  if (s.roll.goal && !s.goalReached) {
    reachGoal(s)
    // The green thing is the end of it. A few seconds at the top, to enjoy it and to report what is still on screen.
    s.closing = { tick: s.tick + Math.round(GOAL_LINGER / DT), why: 'goal', bug: null }
  }
  if (s.closing ? s.tick >= s.closing.tick : driveTime(s) >= configOf(s).seconds) end(s, s.closing ? 'goal' : 'time')
}

/** What the picture shows of each bug that is on. The camera keeps the mouse in view, and its cheese while it rides it. */
function showing(s: MouseState): BugId[] {
  const { walking, parked, x } = s.roll
  return s.bugs.filter((b) => {
    if (b === 'mouseWalks') return walking > 0.3 && !s.bugs.includes('mouseMissing')
    if (b === 'cubeWheel') return parked === null || Math.abs(x - parked.x) < 9
    return true
  })
}

/**
 * How big a fall is on stream, by its metres: from a stumble to a clip. On the toy's 28 m most falls are 3 to 6 m, and
 * about one in five is longer: a taller Heap wants longer ones here.
 */
const FALLS = [3, 4.5, 6]
const fallWeight = (metres: number): number => 2 + FALLS.filter((m) => metres >= m).length

/** Tell the stream what the toy says happened. The thunk of every turn of the wheel is the toy's own. */
function tell(s: MouseState, m: State['moments'][number]): void {
  if (m.kind === 'fall') {
    const metres = Math.round(s.roll.falls.at(-1)!.drop * 10) / 10
    toast(s, `Fell ${Math.round(metres)} m`)
    moment(s, { kind: 'fall', t: s.t, metres, weight: fallWeight(metres) })
  } else if (m.kind === 'save') moment(s, { kind: 'save', t: s.t, weight: 2 })
  else if (m.kind === 'thunk' && m.weight > 1) {
    toast(s, 'THUNK')
    moment(s, { kind: 'thunk', t: s.t, weight: 3 })
  }
}

export const botClimb = (s: MouseState): MouseInput => bot(s.roll)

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
  s.phase === 'drive' && !s.roll.fall && !s.roll.goal && (i.drive !== 0 || i.lean !== 0 || i.jump === true)

/** How high it is now. */
export const heightOf = (s: MouseState): number => Math.max(0, Math.round(s.roll.height))

export const climbProgress = (s: MouseState): GoalProgress => ({
  have: s.goalReached ? TOP : Math.min(TOP, Math.round(s.roll.best)),
  need: TOP,
})

export const longestFall = (s: MouseState): number => Math.round(Math.max(0, ...s.roll.falls.map((f) => f.drop)))
