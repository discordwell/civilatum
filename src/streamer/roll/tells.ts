import { leapsOf, type Leap } from './bot'
import { courseOf } from './course'
import { step } from './engine'
import { remember, remembered } from './knows'
import { clamp } from './math'
import { has } from './state'
import { T } from './tuning'
import type { Input, State } from './types'

// What the picture tells somebody new, a moment before he has to do it: which key saves him, on the side to which he has to lean, and how far he would jump if he let go of
// Space now. The rules are pure, so the next second is played on a copy of the run. Nothing here changes the ride; hints.tsx and the island's places/heap/climbsigns.ts show it, and
// signs.check.ts plays a hand that sees nothing else.

/** What he has done well, how often in a row: from `TWICE` on nobody tells him any more, until he falls over it again. */
export interface Knows { lean: number; jump: number }
export const TWICE = 2

/** Where he would come down if he let go of Space now: `over` says that it takes him over what is in his way, `full` that he cannot crouch any deeper, `thunk` that he is on the
 * beat, and flies. `way` is how he gets there, a point every few ticks. */
export interface Lands { x: number; z: number; height: number; over: boolean; full: boolean; thunk: boolean; way: readonly (readonly [x: number, height: number, z: number])[] }
export interface Tells {
  /** The key that saves him: -1 A, to the left in the picture, and 1 D, to the right; 0 none. How much it matters, 0 to 1; and whether he has it down. */
  lean: -1 | 0 | 1
  much: number
  down: boolean
  /** Space: `soon` there is something to jump over, `hold` it, or `go`, let go of it. */
  space: '' | 'soon' | 'hold' | 'go'
  /** The piece of the way on which to let go, in its metres. It lies there before he comes: whoever is only told as he passes it is too late, for he needs half a second. */
  spot: { from: number; to: number } | null
  lands: Lands | null
}

/** Seconds the key is there before he would be in danger, if his hands went on as they are; it stays for `least`, and a key he only taps calls for none. */
const EARLY = 0.5, LEAST = 0.4, TAP = 0.12
/** Metres before something to jump over at which Space is there. */
const SEEN = 8.5
/** Ticks from one point of his way through the air to the next, and seconds he may be up there. */
const EVERY = 5, LONGEST = 2.4
/** Ticks from one look ahead to the next: twenty a second, for each plays half a second of the run. */
const LOOKS = 3

const copied = (s: State): State => structuredClone({ ...s, moments: [] })

/** How far he will lean at the most within `EARLY`, if his hands go on as they are. */
function leans(s: State, input: Input): number {
  const copy = copied(s)
  let most = s.lean
  for (let i = 0; i < EARLY * 60 && !copy.fall; i++) {
    step(copy, { drive: input.drive, lean: input.lean, jump: input.jump })
    if (Math.abs(copy.lean) > Math.abs(most)) most = copy.lean
  }
  return most
}

/** Lets go of Space on a copy of the run, and looks where he comes down. */
export function landing(s: State, leap: Leap): Lands {
  const copy = copied(s), way: [number, number, number][] = []
  const full = s.charge >= 1
  let jumped = false
  for (let i = 0; i < LONGEST * 60; i++) {
    step(copy, { drive: 1 })
    jumped ||= copy.jumping
    if (i % EVERY === 0) way.push([copy.x, copy.height, copy.z])
    // The canvas throws him on: he has come down on it all the same.
    if (copy.fall || (jumped && copy.moments.some((m) => m.kind === 'land' || m.kind === 'boing'))) break
  }
  const past = leap.gap ? courseOf(s).gaps.find((g) => g.from === leap.edge)!.to : leap.edge
  const on = copy.moments.some((m) => m.kind === 'boing')
  const at = copy.fall ? Math.min(copy.fall.from, past) : copy.x
  return { x: at, z: copy.z, height: copy.fall ? s.height : copy.height, over: !copy.fall && (on || copy.x > past), full, thunk: copy.thunkJumps > s.thunkJumps, way }
}

const NONE: Tells = { lean: 0, much: 0, down: false, space: '', spot: null, lands: null }
/** Before a lip that is where he is on the beat (course.ts `lip`), and flies over however short he crouched; before anything else where the autopilot jumps. */
const spotOf = (l: Leap): NonNullable<Tells['spot']> => (l.gap ? { from: l.edge - 1.85, to: l.edge - 0.7 } : { from: l.from, to: l.to })

/** Looks on, picture by picture, and says what there is to tell. `knows` outlives the run. */
export function teller(knows: Knows) {
  let run: State | null = null
  let [seen, falls, misses, since, held, was] = [0, 0, 0, 0, 0, 0]
  let lean: Tells['lean'] = 0
  let [answered, aims, will, next] = [false, -1, 0, 0]
  let now: Tells = NONE
  let [lands, looks] = [null as Lands | null, 0]
  const missed = (s: State): number => s.misses.reduce((a, b) => a + b, 0)

  function begins(s: State): void {
    ;[run, seen, falls, misses, since, held, was, lean, answered, aims, will, next] = [s, s.tick, s.falls.length, missed(s), 0, s.tick, 0, 0, false, -1, 0, 0]
  }
  /** He has fallen: over which of the two, and that is told once more. */
  function fell(s: State): void {
    if (missed(s) > misses) knows.jump = Math.min(knows.jump, TWICE - 1)
    else if (Math.abs(s.lean) > T.danger || Math.abs(s.z) > 1) knows.lean = Math.min(knows.lean, TWICE - 1)
    ;[falls, misses, lean, answered, aims] = [s.falls.length, missed(s), 0, false, -1]
  }
  function balance(s: State, input: Input): Pick<Tells, 'lean' | 'much' | 'down'> {
    const key = Math.sign(input.lean ?? 0)
    if (key !== was) [was, held] = [key, s.tick]
    const steady = !key || s.tick - held >= TAP * 60 || Math.abs(s.lean) > T.danger
    if (s.tick >= next) [will, next] = [steady ? leans(s, input) : s.lean, s.tick + LOOKS]
    const needs = (Math.abs(will) > T.danger ? -Math.sign(will) : 0) as Tells['lean']
    if (needs && needs !== lean && (!lean || s.tick - since > LEAST * 60)) [lean, since, answered] = [needs, s.tick, false]
    if (lean && key === lean) answered = true
    if (lean && !needs && Math.abs(s.lean) < T.saved && s.tick - since > LEAST * 60) {
      if (answered) knows.lean++
      ;[lean, answered] = [0, false]
    }
    return { lean, much: lean ? clamp((s.tick - since) / 6) * (0.6 + 0.4 * clamp(Math.abs(s.lean) / T.danger)) : 0, down: lean !== 0 && key === lean }
  }
  function jump(s: State): Pick<Tells, 'space' | 'spot' | 'lands'> {
    const none = { space: '', spot: null, lands: null } as const
    const leaps = leapsOf(courseOf(s)), n = leaps.findIndex((l) => s.x < l.edge), leap = leaps[n]
    // Over the gap he had aimed at, and on the ground again: well done. A kerb, and the canvas that catches every hop, are no proof.
    if (aims >= 0 && !s.air && !s.jumping && s.x > leaps[aims]!.edge) [knows.jump, aims] = [knows.jump + +(leaps[aims]!.need > 0.15 && leaps[aims]!.gap), -1]
    if (knows.jump >= TWICE || !leap || s.air || s.jumping || s.speed < 0.5 || leap.edge - s.x > SEEN) return none
    const spot = spotOf(leap)
    // So early that his hand is down in time for all of the crouch.
    if (!s.charge) return { space: spot.from - s.x < s.speed * (s.feel.crouch + EARLY) ? 'hold' : 'soon', spot, lands: null }
    aims = n
    if (s.tick >= looks || !lands) [lands, looks] = [landing(s, leap), s.tick + 2]
    return { space: s.x >= spot.from && lands.over ? 'go' : 'hold', spot, lands }
  }

  return {
    knows,
    /** What there is to tell now; asked again in the same tick it says the same. */
    look(s: State, input: Input): Tells {
      if (run !== s || s.tick < seen) begins(s)
      else if (s.tick === seen && now !== NONE) return now
      seen = s.tick
      if (s.falls.length > falls) fell(s)
      if (s.fall || s.goal || s.menu || has(s, 'mouseWalks') || has(s, 'cannotFall')) {
        lean = 0
        return (now = NONE)
      }
      const b = balance(s, input), told = knows.lean < TWICE && !has(s, 'controlsFlip')
      return (now = { ...NONE, ...(told ? b : null), ...(has(s, 'jumpGone') ? null : jump(s)) })
    },
  }
}

const mine = remembered()
const one = teller(mine)
const told = new WeakMap<State, Tells>()
/** What the hands at this page are to be told now. Whoever plays asks in every picture, and the painters show what he was told last (`toldNow`). */
export function tell(s: State, input: Input): Tells {
  const { lean, jump } = mine, tells = one.look(s, input)
  if (mine.lean !== lean || mine.jump !== jump) remember(mine)
  told.set(s, tells)
  return tells
}
export const toldNow = (s: State): Tells | undefined => told.get(s)
/** Nobody's hands are on it: the autopilot has it. */
export const hush = (s: State): void => void told.delete(s)
