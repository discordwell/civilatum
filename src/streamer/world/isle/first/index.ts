import type { Sink } from '../../../deadwatch/ending/mesh'
import { TITLE, type Title } from '../../places/plate/letters'
import type { Actor, Input, Shot, State, World } from '../../types'
import { cursorOf } from '../cursor/state'
import { storyOf } from '../story/story'
import { answers } from './answers'
import { choose, COMERS, comes, type ComerId } from './comers'
import { dips, drowns, helps, lostAt, swam, wantsBack } from './comers/scruff'
import { drawDuck, hides, stepDuck } from './duck'
import { isFree } from './feet'
import { nearKeys, stepNear } from './near'
import { brought, meOf } from '../lift'
import { arrives, FIRST_ONE } from './errand'
import { cues, FIRST, firstOf, had, waitsFor, type First } from './state'

// The first minutes are a little play with a fixed order: he goes through his title, he nearly falls, somebody wants a lift and he brings him home, he has his first hat for it, Grandma sails down and wants
// to the sea, the window comes over the mountain, a duck sticks in his cheese, the arrow does something to him. One thing at a time. Each happens where he goes, whichever way that is: whoever does something else than expected gets the
// same a little later and elsewhere. And whenever nothing has answered him for a while, something comes to him.
//
//   state.ts    the order, and whose turn it is       near.ts     he nearly falls
//   errand.ts   who gets on first, and his carton     box.ts      the first hat, on feet
//   duck.ts     the first gift overtakes him          gran.ts     Grandma sails down
//   comers/     what comes when nothing else does
//   answers.ts  what counts as an answer; isle/quiet.check.ts measures by it

export { layBox } from './box'
export { FIRST, firstOf, had, turnOf, waitsFor } from './state'

/** Seconds without an answer, after which something comes: in his first five minutes, up to ten, and later on. */
const PATIENT = [[5.5 * 60, 4.6], [10 * 60, 11], [Infinity, 26]] as const
/** Seconds after the title in which he nearly falls at the latest: then a ball of paper sees to it. And after which the title is no longer waited for. */
const NEAR_BY = 4.5, TITLE_BY = 8
/** Seconds after which the others come, whatever has become of the first one. */
const ENDLESS = 100
/** Seconds of silence after which one of them comes even while he has somebody to bring. */
const SILENT = 6.2
/** Up the mountain and under the map something of its own goes on, and nobody has to come. */
const busy = (s: State): boolean => s.place === 'under' || (s.place === 'heap' && s.ride.at[1] > 11.5)

/** `steered`: the tick of his last key to the side. `lifted`: when the arrow last had him by the scruff. */
const begins = (): First & { steered: number; lifted: number } => ({ on: false, woke: 0, had: {}, stage: null, due: 0, near: null, duck: null, came: [], comer: null, quiet: 0, steered: 0, lifted: -1e6 })
type Me = ReturnType<typeof begins>

export const first: Actor<Me> = {
  id: FIRST, at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
  begin: begins,
  step(me, s, w) {
    // In the beta there is no play, and nobody comes to him; but on the mountain the arrow helps him there too.
    if (!me.woke) return helped(me, s, w)
    looks(me, s)
    if (me.on) plays(me, s, w)
    company(me, s, w)
  },
  draw(me, sink: Sink, s: State, shot: Shot) {
    drawDuck(me, sink, s, shot)
    if (me.comer) COMERS[me.comer.kind].draw?.(me.comer, sink, s, shot)
  },
}

/** Big Cheese 1.0 begins. `anew`: with somebody who has not seen any of it. */
export function begin(s: State, anew: boolean): void {
  s.cast[FIRST] = { ...begins(), on: anew, woke: anew ? 0 : 1 }
}
/** His first key. */
export function wakes(s: State): void {
  const me = firstOf(s)
  if (!me || me.woke) return
  me.woke = me.quiet = Math.max(1, s.tick)
  hides(s)
}
export { scruffEye } from './comers/scruff'
export const keys = (s: State, i: Input): Input => nearKeys(s, i)

/** For whoever tries it out: that one, now. */
export function send(s: State, w: World, kind: ComerId): void {
  const me = s.cast[FIRST] as Me | undefined
  if (me) me.comer = comes(kind, me.came, s, w)
}

/** What he has had by now, however he came by it. */
function looks(me: Me, s: State): void {
  if (Math.abs(s.input.lean) > 0.1 || s.input.drive < 0) me.steered = s.tick
  me.backs = wantsBack(s) ? (me.backs ?? 0) + 1 : 0
  me.dips = dips(s, me.dips)
  me.swam = swam(s, me.swam)
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick >= s.tick - 1; i--) {
    const m = s.moments[i]!
    if (answers(m, s.ride.at)) me.quiet = s.tick
  }
  const c = cursorOf(s), story = storyOf(s)
  if (s.fall || s.held || s.rail || s.inside || story?.show || c?.play || c?.chase) me.quiet = s.tick
  if (!me.on) return
  const title = s.cast[TITLE] as Title | undefined
  if (title?.hit && !title.self) had(s, 'title')
  if (s.found.length) had(s, 'hat')
  if (meOf(s, FIRST_ONE)?.rode !== undefined) had(s, 'rider')
  if (brought(s, FIRST_ONE) || (me.had.rider !== undefined && s.tick - me.had.rider > ENDLESS * 60)) had(s, 'brought')
  // The window was there, and is gone again.
  if (story?.n && !story.show) had(s, 'window')
  if (s.gifts?.in) had(s, 'gift')
  if (c?.did.length && !c.play) had(s, 'arrow')
}

function plays(me: Me, s: State, w: World): void {
  const t = (from: number): number => (s.tick - from) / 60
  // He has gone round it: it will do without him.
  if (!me.had.title && t(me.woke) > TITLE_BY) had(s, 'title')
  // Somebody comes and wants something of him: that is enough at once, and with him up there it is another thing to fall.
  if (me.had.rider && !me.near) had(s, 'near')
  if (me.had.title && !me.had.near && !me.near && me.stage !== 'rider') {
    if (t(me.had.title) > NEAR_BY + 14) had(s, 'near')
    else if (t(me.had.title) > NEAR_BY && !me.comer && isFree(s) && !s.ride.air && COMERS.ball.can(s, w)) {
      me.comer = { ...comes('ball', me.came, s, w), shoves: true }
      me.came = [...me.came, 'ball'].slice(-24)
    }
  }
  stepNear(s)
  stepDuck(me, s, w)
  if (s.rider && s.rider !== FIRST_ONE && !waitsFor(s, 'gift')) had(s, 'waves')
  cues(me, s, arrives(s))
}

/** The arrow is on its way to him, or has him; or it is wanted. True: then nobody else comes. */
function fetches(me: Me, s: State, w: World, wanted: () => boolean): boolean {
  if (me.comer) {
    // Whoever keeps him company is no reason to leave him in the water.
    const sinks = me.comer.kind !== 'scruff' && !s.auto && s.ride.kind === 'wheel' && s.ride.wet > 0.5 && s.tick % 6 === 0 && wanted()
    if (!sinks && COMERS[me.comer.kind].step(me.comer, s, w)) return true
    me.comer = null
  }
  if (s.auto) return true
  if (s.tick % 6 || !wanted()) return false
  me.lifted = s.tick
  me.dips = undefined
  me.comer = comes('scruff', me.came, s, w)
  me.came = [...me.came, 'scruff'].slice(-24)
  return true
}
const helped = (me: Me, s: State, w: World): void => void fetches(me, s, w, () => helps(s))

/** Nobody is left alone for long. */
function company(me: Me, s: State, w: World): void {
  if (fetches(me, s, w, () => helps(s) || drowns(s, me.dips) || (s.tick - me.woke < 60 * 60 * 10 && lostAt(s, w, me)))) return
  const since = (s.tick - me.woke) / 60, patient = PATIENT.find(([till]) => since < till)![1]
  if (s.tick - me.quiet < patient * 60 || s.tick % 10 || !isFree(s) || s.ride.air || busy(s) || me.duck || me.near) return
  // Its turn is now, and it is on its way: nothing else gets between. Nor while he has somebody to bring, unless that takes long.
  if (me.on && ((me.stage && s.tick - me.due < 60 * 3) || me.stage === 'rider' || (me.had.rider && !me.had.brought && arrives(s) < 14 && s.tick - me.quiet < SILENT * 60))) return
  const kind = choose(me.came, s, w)
  if (!kind) return
  me.comer = comes(kind, me.came, s, w)
  me.came = [...me.came, kind].slice(-24)
}
