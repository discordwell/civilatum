import { say } from '../../ride/moments'
import type { Actor, Body, Input, Sounds, State, World } from '../../types'
import { TOP } from '../../places/heap/gate'
import { AWAY, begins as fresh, CURSOR, type Cursor } from '../cursor/state'
import { bodies, bodyOnEnd, LEDGE, uvw } from './plan'
import { clears, isOpen, ROPES, SIZE, stepClimb } from './climb'
import { drawFinale, trailing } from './draw'
import { begins as flies, goes, stepCalls, stepFlies, stepHops, stepLands, stepLies } from './flight'
import { boards, puts, stepRodeo, stepThrown } from './rodeo'
import { begins, FINALE, finaleOf, to, type Finale } from './state'
import { stepFolds, stepGives, stepHis } from './turn'
import { wakes } from './wave'

// The last line of the joke: a mouse moves the pointer. Nobody says it.
//
//   plan.ts     the last window, and where one rolls on it         state.ts   what it remembers
//   climb.ts    up the window, and what the arrow does about it    rodeo.ts   on the arrow, which does not want him
//   turn.ts     it gives up; he rolls one turn; it is his          flight.ts  over the island with it, now and ever after
//   toys.ts     what he does with it there                         wave.ts    the colours come back, and everybody down there says something
//   hands.ts    three people who play it, and the autopilot        FinaleKeys.tsx  which keys, for whoever has not found them
//   eye.ts light.ts draw.ts                                         how all of that looks
//
// The rules call `rises(s)` when he comes out at the top. `finaleOf(s).done` is the tick at which he stands on the button; what comes then is games/bigCheese/end.ts. `owns(s)`: the
// pointer is his, and comes when he squeaks for it.

export { finaleOf, type Finale } from './state'
export { finaleEye } from './eye'
export { finaleLook } from './light'
export { finaleHands } from './hands'

const cursorIn = (s: State): Cursor => (s.cast[CURSOR] ??= fresh()) as Cursor
const mine = (s: State): Finale => (s.cast[FINALE] ??= begins()) as Finale

/** He has come out at the top, and the arrow is there before him. */
export function rises(s: State): void {
  const me = Object.assign(mine(s), begins()), c = cursorIn(s)
  Object.assign(c, { on: true, play: null, move: null, at: AWAY, here: 0, over: 0, chase: null, tag: null, hand: { size: SIZE, deck: null } })
  // 0 says that it is not there.
  me.open = Math.max(1, s.tick)
  to(me, s, 'climb')
}
/** The pointer is his from here on. */
export function owns(s: State): void {
  mine(s).own = true
}
/** Until the window is there nobody rolls: under him is a button, and round that nothing. */
export function finaleKeys(s: State, i: Input): Input {
  const me = finaleOf(s)
  return me?.phase === 'climb' && !isOpen(me, s) ? {} : i
}
/** While he finds out whose it is one hears nothing but the wind: the music leaves as it gives up. */
export function finaleHears(s: State): Sounds | null {
  const me = finaleOf(s)
  return me?.phase === 'gives' || (me?.phase === 'rodeo' && me.left < 1.6 && me.left > 0) ? { hush: true } : null
}
/** It has the picture: nothing else is to be said or shown now. */
export const inFinale = (s: State): boolean => !!finaleOf(s)?.phase
/** He flies about, and the button on the mountain is far behind him: then he is told where it is. */
export const calledBack = (s: State): boolean => {
  const me = finaleOf(s)
  return me?.phase === 'flies' && !me.own && Math.hypot(me.fly.at[0] - TOP[0], me.fly.at[2] - TOP[2]) > 130
}
/** It is over: whatever it had in its hand is put back, and it goes. Whoever leaves in the middle of it finds everything in colour, and the window again when he comes back. */
export function ends(s: State): void {
  const me = finaleOf(s)
  if (!me?.phase) return
  clears(cursorIn(s), s)
  if (s.held === FINALE) s.held = null
  goes(me, cursorIn(s), s)
  if (me.own || me.done) return
  puts(me, s)
  Object.assign(me, begins())
}

/** Whoever draws is not told in which world: whoever stepped was. */
const worlds = new WeakMap<object, World>()

export const finale: Actor<Finale> = {
  id: FINALE, at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
  begin: begins,
  step(me, s, w) {
    worlds.set(me, w)
    trailing(me, s)
    wakes(me, s, w)
    const c = cursorIn(s)
    switch (me.phase) {
      case null: return me.own ? stepCalls(me, c, s, w) : undefined
      case 'climb':
      case 'lifts':
      case 'slides':
        stepClimb(me, c, s, w)
        // On its back he is as soon as he has rolled past the end of the frame.
        if (me.phase === 'climb' && me.stuck && !s.held && uvw(s.fall?.him.at ?? s.ride.at)[0] < LEDGE.to - 1.2) boards(me, s)
        return
      case 'rodeo': return stepRodeo(me, c, s, w)
      case 'thrown': return stepThrown(me, c, s)
      case 'gives': return stepGives(me, c, s)
      case 'his': return stepHis(me, c, s, w)
      case 'folds':
        if (!stepFolds(me, c, s)) return
        flies(me, s)
        return to(me, s, 'flies')
      case 'flies': return stepFlies(me, c, s, w)
      case 'hops':
        if (!stepHops(me, c, s) || me.done) return
        me.done = s.tick
        return say(s, 'land', 2, s.ride.at, 0.6)
      case 'comes':
      case 'lies': return stepLies(me, c, s, w)
      case 'lands': return stepLands(me, c, s, w)
    }
  },
  draw(me, sink, s, shot) {
    const w = worlds.get(me)
    if (w) drawFinale(me, sink, s, w, shot.at)
  },
  body(me): readonly Body[] {
    if (!['climb', 'lifts', 'slides'].includes(me.phase ?? '')) return []
    return [...bodies(me.near, me.cut, me.down, me.slid >= ROPES), ...(me.stuck ? [bodyOnEnd] : [])]
  },
}
