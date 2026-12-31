import { hex, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, line, puff } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import type { Actor, Shot, State, V3, World } from '../../types'
import { byHim, flat, floorAt, isFree, runs } from './feet'
import { lying, turnOf, waitsFor, type Runner } from './state'

// The first hat is a cardboard box with two holes for the eyes, and it cannot wait. Whoever rolls past it, or goes somewhere else, hears small feet behind him.

export const BOX = 'first.box'
/** Metres from what carries the hat up to it: for `find(..., { on: BOX, at: [0, BELOW, 0] })`. */
export const BELOW = 300
interface BoxMe extends Runner { home: V3; told: number; /** It sits on top of the dummy's carton, and thanks him when he is in it (errand.ts). */ rides?: boolean }
/** Metres he may be past it, or away from it, before it comes; and from where behind him. */
const PAST = 9, LOST = 40, FROM = 15
/** Until the carton is there: on the page it comes a moment later than he. */
const AWAY: V3 = [2400, 40, 2400]
const leg = hex(0x8a5a33), sole = hex(0xe58f86)

export function box(home: V3): Actor<BoxMe> {
  return {
    id: BOX, at: [0, 0, 0], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({ ...lying(home), home, told: 0 }),
    step(me, s, w) {
      if (s.found.includes('box')) return void (me.does = 'gone')
      const far = flat(me.at, s.ride.at)
      if (me.does === 'lies') {
        if (!waitsFor(s, 'hat') || !isFree(s) || !turnOf(s, 'hat')) return
        const { at, yaw } = s.ride, waits = !me.rides, ahead = (me.at[0] - at[0]) * Math.cos(yaw) - (me.at[2] - at[2]) * Math.sin(yaw)
        // It lies before him, and he is on his way to it.
        if (waits && far < LOST && ahead > (far < PAST ? 0 : far * 0.8) && s.ride.v > 1) return
        me.does = 'runs'
        me.since = s.tick
        return say(s, 'peep', 2, me.at, 0.7, 'box')
      }
      if (me.does !== 'runs' || !isFree(s)) return void (me.v *= 0.8)
      if (far > LOST) {
        // From behind him, and to his right, where one sees it come.
        const p = byHim(s, -FROM, 3.4), y = floorAt(w, p, 6)
        if (y === null) return
        Object.assign(me, { at: [p[0], y, p[2]], yaw: s.ride.yaw, v: s.ride.v + 4 })
      }
      const v = Math.max(0, s.ride.v)
      // Beside him first, and then under him.
      runs(me, far > 7 ? byHim(s, 4, 2.6) : byHim(s, 0.4, 0), Math.min(21, v + (far > 7 ? 7.5 : 4)), w, 0.55)
      if (s.tick - me.told > 26 && far < 24) {
        me.told = s.tick
        say(s, 'kadunk', far < 12 ? 2 : 1, me.at, 0.35)
      }
      // Whoever falls in the end just as it gets there has it all the same (ride/hats.ts takes it from here).
    },
    // A hat goes along with somebody's body (ride/hats.ts). This one is far below, where nobody runs into it: the autopilot takes no hats, and had fallen over it for ever (2026-12-30).
    body: (me) => [{ shape: 'ball', f: turned([me.at[0], me.at[1] - BELOW + (me.does === 'runs' ? 0.62 + Math.abs(Math.sin(me.hop * 6)) * 0.16 : me.home[1] - me.at[1]), me.at[2]], me.yaw), half: [0.01, 0.01, 0.01], floor: 'card' }],
    draw(me, sink, _s, shot) { if (me.does === 'runs') legs(sink, me, shot) },
  }
}
function legs(s: Sink, me: Runner, shot: Shot): void {
  if (Math.hypot(me.at[0] - shot.at[0], me.at[2] - shot.at[2]) <= 90) twoFeet(s, turned([me.at[0], me.at[1], me.at[2]], me.yaw), me.hop * 6)
}
/** Two small feet under something that has none, 0.8 m down from there. `step`: how far round they are; `large`: for something larger. */
export function twoFeet(s: Sink, f: Frame, step: number, large = 1): void {
  for (const side of [-1, 1]) {
    const a = step + (side > 0 ? Math.PI : 0), foot: V3 = [Math.cos(a) * 0.42 * large, 0.08 * large + Math.max(0, Math.sin(a)) * 0.34, side * 0.3 * large]
    line(s, f, [0, 0.8, side * 0.26 * large], foot, 0.085 * large, leg, 7)
    puff(s, at(f, [foot[0] + 0.1 * large, foot[1], foot[2]], 0, 0, Math.max(0, Math.sin(a)) * -0.6), [0.24 * large, 0.09 * large, 0.14 * large], sole, 9)
  }
}
/** Where it lies in the run that begins now. Null: on top of the dummy's carton, wherever that is. */
export function layBox(s: State, w: World, p: V3 | null): void {
  if (!p) return void (s.cast[BOX] = { ...lying(AWAY), home: AWAY, told: 0, rides: true } satisfies BoxMe)

  const y = w.solid.under(p[0], p[1] + 2, p[2])?.y ?? p[1]
  const at: V3 = [p[0], y + 0.45, p[2]]
  s.cast[BOX] = { ...lying(at), home: at, told: 0 } satisfies BoxMe
}
