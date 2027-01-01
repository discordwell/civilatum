import { leapsOf, type Leap } from './bot'
import { courseOf, soft } from './course'
import { step } from './engine'
import { known, remember, TWICE, type Knows } from './knows'
import { clamp } from './math'
import { has } from './state'
import { PACE, T } from './tuning'
import type { Input, State } from './types'

// What the picture tells somebody new, a moment before he has to do it: which key saves him, on the side to which he has to lean, and how far he would jump if he let go of
// Space now. The rules are pure, so the next second is played on a copy of the run. Nothing here changes the ride; hints.tsx and the island's places/heap/climbsigns.ts show it, and
// signs.check.ts plays a hand that sees nothing else.

/** Where he would come down if he let go of Space at the end of the bar, or now, if he is there already: `over` says that it takes him over what is in his way, `full` that he cannot crouch any deeper, `thunk` that he is on the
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
  /** The space bar that lies there on the way (places/heap/spacebar.ts), in its metres: as long as he is on it Space is down, and where it ends he lets go. `held`: where he pressed it; `sprung`: he has
   * let go so many ticks ago, and up it comes. */
  bar: { from: number; to: number; held: number | null; sprung: number | null } | null
  lands: Lands | null
}

/** Seconds the key is there before he would be in danger, if his hands went on as they are; it stays for `least`, and a key he only taps calls for none. */
const EARLY = 0.5, LEAST = 0.4, TAP = 0.12
/** So far over (1 is a fall) nobody is left without the key. */
const HANGS = 0.55
/** Metres before something to jump over at which its bar comes up out of the way, and from which on Space is there. */
const SEEN = 11.5, NEAR = 8.5
/** Seconds he is on the space bar before the piece on which he lets go, as fast as he comes there: as long as it takes to see that, and to crouch as deep as he can. And ticks for which it is still there afterwards. */
const HOLDS = 1.12, SPRINGS = 45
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

/** Lets go of Space on a copy of the run, now or as soon as he is at `from`, and looks where he comes down. */
export function landing(s: State, leap: Leap, from = s.x): Lands {
  const copy = copied(s), way: [number, number, number][] = []
  while (copy.x < from && !copy.fall && copy.speed > 0.5) step(copy, { drive: 1, jump: true })
  const full = s.charge >= 1
  let jumped = false
  for (let i = 0; i < LONGEST * 60; i++) {
    step(copy, { drive: 1 })
    jumped ||= copy.jumping
    if (i % EVERY === 0) way.push([copy.x, copy.height, copy.z])
    // The canvas throws him on: he has come down on it all the same.
    if (copy.fall || (jumped && copy.moments.some((m) => m.kind === 'land' || m.kind === 'boing'))) break
  }
  // Before a car or a kerb his jump has to begin so far from it (bot.ts `leapsOf`): short of its front he is where he was, and has only hopped.
  const past = leap.gap ? leap.edge : leap.edge + T.front + 0.15
  // Whatever carries him past the edge is over it: the far side, the canvas, and the red rail over the road's gap, which lies before the far side (until that counted, it told him to hold on right on the beat).
  return { x: copy.fall ? copy.fall.from : copy.x, z: copy.z, height: copy.fall ? s.height : copy.height, over: !copy.fall && copy.x > past, full, thunk: copy.thunkJumps > s.thunkJumps, way }
}

const NONE: Tells = { lean: 0, much: 0, down: false, space: '', spot: null, bar: null, lands: null }
/** Before a lip that is where he is on the beat (course.ts `lip`), and flies over however short he crouched; before anything else where the autopilot jumps. */
const spotOf = (l: Leap): NonNullable<Tells['spot']> => (l.gap ? { from: l.edge - 1.85, to: l.edge - 0.7 } : { from: l.from, to: l.to })

/** Looks on, picture by picture, and says what there is to tell. `knows` outlives the run. */
export function teller(knows: Knows) {
  let run: State | null = null
  let [seen, falls, misses, since, held, was] = [0, 0, 0, 0, 0, 0]
  let lean: Tells['lean'] = 0
  let [answered, aims, will, next] = [false, -1, 0, 0]
  let now: Tells = NONE
  let [lands, looks, bumps, bumped] = [null as Lands | null, 0, 0, 0]
  /** The last space bar he was on, where he pressed it, and the tick at which he let go. */
  let bar: { from: number; to: number; held: number | null; tick: number | null } | null = null
  const missed = (s: State): number => s.misses.reduce((a, b) => a + b, 0)

  function begins(s: State): void {
    ;[run, seen, falls, misses, since, held, was, lean, answered, aims, will, next] = [s, s.tick, s.falls.length, missed(s), 0, s.tick, 0, 0, false, -1, 0, 0]
    bar = null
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
      // Where nobody can go over he has had it in hand, and shown nothing.
      if (answered && !soft(courseOf(s), s.x)) knows.lean++
      ;[lean, answered] = [0, false]
    }
    return { lean, much: lean ? clamp((s.tick - since) / 6) * (0.6 + 0.4 * clamp(Math.abs(s.lean) / T.danger)) : 0, down: lean !== 0 && key === lean }
  }
  /** Also while he tips: to have Space wait until he is upright cost more jumps than it saved falls (signs.check.ts, 2026-12-31). */
  function jump(s: State): Pick<Tells, 'space' | 'spot' | 'lands'> {
    const none = { space: '', spot: null, lands: null } as const
    const leaps = leapsOf(courseOf(s)), n = leaps.findIndex((l) => s.x < l.edge), leap = leaps[n]
    // Over the gap he had aimed at, and on the ground again: well done. A kerb, and the canvas that catches every hop, are no proof.
    if (aims >= 0 && !s.air && !s.jumping && s.x > leaps[aims]!.edge) [knows.jump, aims] = [knows.jump + +(leaps[aims]!.need > 0.15 && leaps[aims]!.gap), -1]
    // Run into the same thing twice, and not come down from a jump since: whatever he knows, now he needs it.
    if (s.landed > s.stopped) bumps = 0
    else if (s.stopped !== bumped && s.stopped > 0) [bumps, bumped] = [bumps + 1, s.stopped]
    if ((knows.jump >= TWICE && bumps < 2) || !leap || s.air || s.jumping || leap.edge - s.x > SEEN) return none
    // From standing he gets onto a car, and over nothing else: there the bar only lies and waits until he rolls again.
    const slow = s.speed < 1.5
    if (slow && !leap.gap && leap.edge - s.x > 2.5) return none
    // Let go of right before the beat, he waits for that (engine.ts `letGo`), and is as good as in the air.
    const spot = slow && !leap.gap ? null : spotOf(leap), pressed = s.charge > 0 || !!s.wait
    if (spot) {
      const [from, to] = [spot.from - HOLDS * (leap.runs ? T.run : PACE), (spot.from + spot.to) / 2]
      bar = { from, to, held: pressed ? (bar?.from === from ? bar.held : null) ?? s.x : null, tick: null }
    }
    if (slow && leap.gap) return { space: '', spot, lands: null }
    if (!pressed && !spot) return { space: 'hold', spot, lands: null }
    // The key goes down with the bar, as he comes onto that: so early that his hand is down in time for all of the crouch.
    if (!pressed) return { space: s.x + T.front > bar!.from ? 'hold' : leap.edge - s.x < NEAR ? 'soon' : '', spot, lands: null }
    aims = n
    // From the end of the bar on, as long as he has not come to it: told of where he would come down from here, somebody saw it shrink while he did everything right, and let go (2026-12-31).
    const there = !spot || s.x >= spot.from
    if (s.tick >= looks || !lands) [lands, looks] = [landing(s, leap, there ? s.x : bar!.to), s.tick + 2]
    return { space: there && lands.over ? 'go' : 'hold', spot, lands }
  }

  /** The bar as it lies there now: while he comes, under him, and still a moment after he has let go. */
  function lies(s: State, there: boolean): Tells['bar'] {
    if (!bar) return null
    if (!there && bar.tick === null) {
      // He comes down from the roof of a car: it lies there all the same. Gone without a jump: he has turned round, or tipped over before it.
      if (bar.held === null && s.air && !s.jumping) return { from: bar.from, to: bar.to, held: null, sprung: null }
      if (bar.held === null || !(s.jumping || s.air)) return (bar = null)
      bar.tick = s.tick
    }
    const sprung = bar.tick === null ? null : s.tick - bar.tick
    if (sprung !== null && (sprung > SPRINGS || there)) return (bar = null)
    return { from: bar.from, to: bar.to, held: bar.held, sprung }
  }

  function asks(s: State, input: Input): Tells {
    if (s.falls.length > falls) fell(s)
    if (s.fall || s.goal || s.menu || has(s, 'mouseWalks') || has(s, 'cannotFall')) {
      lean = 0
      return NONE
    }
    // Far over, and the right key not down: whoever hangs there does not know it after all (a stranger, 2026-12-31: "no cap this time").
    const b = balance(s, input), told = (knows.lean < TWICE || (Math.abs(s.lean) > HANGS && !b.down)) && !has(s, 'controlsFlip')
    return { ...NONE, ...(told ? b : null), ...(has(s, 'jumpGone') ? null : jump(s)) }
  }

  return {
    knows,
    /** What there is to tell now; asked again in the same tick it says the same. */
    look(s: State, input: Input): Tells {
      if (run !== s || s.tick < seen) begins(s)
      else if (s.tick === seen && now !== NONE) return now
      seen = s.tick
      const tells = asks(s, input), there = lies(s, !!tells.spot)
      return (now = there ? { ...tells, bar: there } : tells)
    },
  }
}

const one = teller(known)
const told = new WeakMap<State, { tick: number; tells: Tells }>()
/** What the hands at this page are to be told now. Whoever draws the climb asks for it in every picture, and all who show it take it from `toldNow`. */
export function tell(s: State, input: Input): Tells {
  const { lean, jump } = known, tells = one.look(s, input)
  if (known.lean !== lean || known.jump !== jump) remember(known)
  told.set(s, { tick: s.tick, tells })
  return tells
}
/** What he was told in this picture; nothing, when it is the autopilot that plays, or a picture too small to play in. */
export function toldNow(s: State): Tells | null {
  const last = told.get(s)
  return last?.tick === s.tick ? last.tells : null
}
