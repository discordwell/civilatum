import type { Actor, Shot, Sink, State, World } from '../../types'
import { stepBoxes } from './boxes'
import { drawCursor, TAG } from './draw'
import { stepFeels } from './feels'
import { freeze, glassBody, stepGlass } from './glass'
import { go, stepHand } from './hand'
import { menuBodies, stepMenu } from './menu'
import { stepPlay } from './plays'
import { stepRings } from './rings'
import { stepScroll } from './scroll'
import { AWAY, begins, CURSOR, cursorOf, flat, secs, type Cursor } from './state'
import { stepThings, thingBody } from './things'
import { turned } from '../../../deadwatch/ending/mesh'
import { jambs } from '../folder'
import { say } from '../../ride/moments'
import { stepMind } from './mind'

// A white arrow as big as a house tidies up on this island, and he is what is left lying about.
//
//   state.ts    what it remembers                    rings.ts   a click, and the wave it sends through the ground
//   hand.ts     how it moves                         boxes.ts   what is marked, cut out, carried and put back; and whoever falls through
//   plays.ts    what it does, by the clock           things.ts  what it takes and lets fall
//   menu.ts     the menu that falls down             scroll.ts  the page is pulled away under him
//   glass.ts    too much at once                     mind.ts    when it comes, and what it thinks of
//   chase.ts    it is after him, half way round the ring road (ringroad.ts); stuck.ts  how that ends: its head in the flap of a folder
//   feels.ts    what he makes of it                  eye.ts aloft.ts  from where one sees it (view.ts: what stands in the eye's way)
//   deck.ts    it lies on the air, and somebody stands on it (isle/finale has it in `hand` then)
//   arrow.ts grip.ts rim.ts draw.ts                  how all of that looks (grip.ts: the scroll bar); the boxes themselves are the painter's (draw/cuts.ts)
//
// Whoever wants to have it do something calls `start(me, s, clickAt(at))` and its like from plays.ts.

export { chaseHears, chaseKeys } from './chase'
export { cursorEye } from './eye'
export { CURSOR, cursorOf, type Cursor } from './state'
export { awake, does as tries, waits } from './mind'
export { hunt } from './chase'

/** So much on its mind at once: what it is doing, what it has cut out, and whoever has poked it in the last three seconds. */
const load = (me: Cursor, s: State): number => Number(!!me.play) + Number(me.boxes.some((b) => b.is === 'gone' || b.is === 'carried')) + me.pokes.filter((t) => s.tick - t < 180).length
const THREE = 3
/** One looks at it and at nothing else: it is after him, it has the page by its scroll bar, or its menu stands there. Then nothing else is written over the picture. */
export function hasTheStage(s: State): boolean {
  const me = cursorOf(s)
  return !!me?.on && (!!me.chase || !!me.menu || me.play?.kind === 'scroll')
}
function poked(me: Cursor, s: State, w: World): void {
  if (me.glass || me.here < 1) return
  // In somebody else's hand it only starts (isle/finale).
  if (me.hand) {
    if (me.hand.deck || s.tick - me.shy < 50) return
    me.shy = s.tick
    return say(s, 'startled', 2, me.at)
  }
  me.pokes = [...me.pokes.filter((t) => s.tick - t < 180), s.tick]
  me.shy = s.tick
  if (load(me, s) >= THREE) return freeze(me, s, w)
  say(s, 'startled', 2, me.at)
  // It was only standing about: up it goes, and looks.
  if (!me.play) go(me, s, [me.at[0], me.at[1] + 2.4, me.at[2]], 0, 0.14)
}

export const cursor: Actor<Cursor> = {
  id: CURSOR, at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
  begin: begins,
  step(me, s, w) {
    if (!me.on) return
    if (me.glass) stepGlass(me, s, w)
    else {
      stepHand(me, s)
      stepPlay(me, s, w)
      if (!me.hand) {
        stepMind(me, s, w)
        bumped(me, s, w)
      }
    }
    stepRings(me, s, w)
    stepScroll(me, s, w)
    stepThings(me, s, w)
    stepMenu(me, s, w)
    stepBoxes(me, s, w)
    stepFeels(me, s)
    if (me.tag && secs(s, me.tag.tick) > TAG) me.tag = null
  },
  draw(me, sink: Sink, s: State, shot: Shot, w: World) {
    if (me.on) drawCursor(me, sink, s, w, shot)
  },
  body(me) {
    if (!me.on) return []
    const glass = glassBody(me)
    const folder = me.chase?.folder
    return [...(glass ? [glass] : []), ...(folder ? jambs(turned(folder.at, folder.yaw)).map((b) => ({ ...b, shape: 'box' as const, floor: 'card' as const })) : []), ...menuBodies(me.menu), ...me.things.flatMap((d) => thingBody(d) ?? [])]
  },
  hears: 45,
  where: (me) => (me.here ? me.at : AWAY),
  heard: poked,
}
/** He has rolled into its foot: tonk. */
function bumped(me: Cursor, s: State, w: World): void {
  const r = s.ride
  if (me.here < 1 || me.move || s.fall || s.held || Math.abs(r.v) < 2 || s.tick - me.shy < 50) return
  if (flat(me.at, r.at) > 1.9 || Math.abs(me.at[1] - r.at[1] - 1.5) > 2.6) return
  say(s, 'tonk', 3, me.at, 1)
  poked(me, s, w)
}
