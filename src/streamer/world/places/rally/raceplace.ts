import { ball, cross } from '../../../deadwatch/ending/mesh'
import { line, mul, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../cast/paint'
import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Actor, type Shot, type State } from '../../types'
import type { Race } from './race'
import { FINISH } from './gate'
import { frameOf, racersOf } from './racers'

// Which place he is in: a balloon on a string over his shoulder with the number on it, for as long as the race goes on. It swells when it changes, and in the first place it is gold.
// Nobody had known how the race stood (a stranger, 2026-12-31: "violet fireworks go up, and I do not know for whom").

export interface Placed {
  /** What it says, 0 for nothing, and since when; what it is about to say, and since when: ducks that drift to and fro beside him do not make it flicker. */
  says: number
  since: number
  next: number
  from: number
  /** The tick at which he was home: then it is large for longer. */
  ends?: number
  /** Whether that was for the better. */
  up: boolean
  /** Where it hangs, and how fast it goes. */
  at: [number, number, number] | null
  v: [number, number, number]
}
/** Ticks it waits before it says something new; for which it is large; and for which it stays once he is in. */
const SURE = 26, SWELLS = 66, STAYS = 330
const COLOURS: Readonly<Record<number, RGB>> = { 1: [1.5, 1.02, 0.1], 2: [1.05, 1.08, 1.15], 3: [1.25, 0.62, 0.22] }
const REST: RGB = [1.15, 0.38, 0.45]
const INK: RGB = [0.19, 0.125, 0.21], CREAM: RGB = [1, 0.97, 0.88]

/** What there is to say: nothing before all cones are down, and at the end what he came in as, for a while. */
const placeOf = (race: Race | undefined, s: State): number => (!race ? 0 : race.is === 'on' ? race.place : race.is === 'after' && (!race.came || s.tick - race.came < STAYS) ? race.place : 0)

const swell = (t: number, lasts = SWELLS): number => (t < 0 || t > lasts ? 0 : Math.min(1, t / 7) * (1 - clamp((t - lasts + 16) / 16)) * (1 + 0.16 * Math.exp(-t / 7) * Math.cos(t * 0.7)))

export const raceplace: Actor<Placed> = {
  id: 'rally.place', at: FINISH.o, wakes: 330, seen: 330, roams: true,
  begin: () => ({ says: 0, since: 0, next: 0, from: 0, up: true, at: null, v: [0, 0, 0] }),
  step(me, s) {
    const race = racersOf(s)?.race, is = placeOf(race, s)
    if (is !== me.next) [me.next, me.from] = [is, s.tick]
    // Gone at once, and there at once on the line; in between it makes sure.
    const sure = !is || !me.says || race!.is === 'after' ? 0 : SURE
    if (me.next !== me.says && s.tick - me.from >= sure) {
      const was = me.says
      Object.assign(me, { says: me.next, since: s.tick, up: !was || me.next < was })
      if (was && me.says) say(s, me.up ? 'race-up' : 'race-down', 1, s.ride.at, 1)
    }
    me.ends = race?.is === 'after' ? race.came || 0 : 0
    if (!me.says) return void (me.at = null)
    // It hangs over his shoulder, and is dragged along by its string.
    const him = s.fall?.him.at ?? s.ride.at, goal = [him[0], him[1] + 3.7, him[2]] as const, r = s.ride
    const goes = s.fall ? [0, 0, 0] : [Math.cos(r.yaw) * r.v, 0, -Math.sin(r.yaw) * r.v]
    if (!me.at || Math.hypot(me.at[0] - goal[0], me.at[2] - goal[2]) > 12) [me.at, me.v] = [[...goal], [0, 0, 0]]
    for (let k = 0; k < 3; k++) {
      me.v[k]! += ((goal[k]! - me.at[k]!) * 46 - (me.v[k]! - goes[k]! * 0.96) * 9.5) / 60
      me.at[k]! += me.v[k]! / 60
    }
  },
  draw(me, sink, s, shot) {
    const him = s.fall?.him.at ?? s.ride.at, all = racersOf(s)
    if (me.says && me.at) balloon(sink, me.at, [him[0], him[1] + (s.fall ? 0.6 : 2.5), him[2]], me.says, Math.max(swell(s.tick - me.since), me.ends ? 1.5 * swell(s.tick - me.ends, 190) : 0), s.load ? -1.6 : -1.05, s.tick, shot)
    // A duck that has won has the golden one, for all to see.
    if (all?.race.is !== 'after' || all.race.first < 0 || s.tick - all.race.since > STAYS) return
    const { o } = frameOf(all.all[all.race.first]!)
    balloon(sink, [o[0], o[1] + 4.4, o[2]], [o[0], o[1] + 1.4, o[2]], 1, 0.5 + 0.5 * swell(s.tick - all.race.since), 0, s.tick, shot)
  },
}

/** Its string ends at `end`; it hangs so far to the right in the picture (`aside`), and is so much larger than it is (`big`). */
function balloon(sink: Sink, hangs: V3, end: V3, says: number, big: number, aside0: number, tick: number, shot: Shot): void {
  const r = 0.5 + 0.36 * big
  const z = unit(sub(shot.at, hangs)), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
  // To the side of him on which there is less road to see, so that it never hangs before what he steers at.
  const sway = Math.sin(tick * 0.05) * 0.08, aside = aside0 && aside0 - 0.25 * big
  const o = [0, 1, 2].map((k) => hangs[k]! + x[k]! * (aside + sway) + (k === 1 ? 0.25 * big : 0)) as unknown as V3
  // All of it stays in the picture, wherever the eye has gone.
  const p = shot.see(o), metre = p ? shot.h / (2 * Math.hypot(...sub(o, shot.at)) * Math.tan(shot.wide / 2)) : 0
  if (p && aside0) {
    const room = r * 1.25 * metre, push = [clamp(p.x, room, shot.w - room) - p.x, p.y - Math.max(p.y, room)]
    for (let k = 0; k < 3; k++) (o as [number, number, number])[k] += (x[k]! * push[0]! + y[k]! * push[1]!) / metre
  }
  const f: Frame = { o, x, y, z }, c = COLOURS[says] ?? REST
  ball(sink, f, [r, r * 1.12, r * 0.94], c, STUFF.gloss, 24)
  const knot: V3 = [o[0] - y[0] * r * 1.14, o[1] - y[1] * r * 1.14, o[2] - y[2] * r * 1.14]
  ball(sink, { ...f, o: knot }, [0.1, 0.09, 0.1], mul(c, 0.8), STUFF.gloss, 6)
  // Light, with a dark edge: that can be read on each of them, in the sun and in the shade of the giant cone (a stranger could not read a dark 3 there).
  for (const [k, fat, colour] of [[1.05, 1.7, INK], [1.08, 0.8, CREAM]] as const) {
    const at: V3 = [o[0] + z[0] * r * k, o[1] + z[1] * r * k, o[2] + z[2] * r * k]
    write(sink, { ...f, o: at }, String(says), { high: r * 1.12, fat, wobble: 0, colour, seed: says, stuff: STUFF.flat, middle: true })
  }
  // The string hangs a little.
  let last = knot
  for (let i = 1; i <= 6; i++) {
    const u = i / 6, at = [0, 1, 2].map((k) => knot[k]! + (end[k]! - knot[k]!) * u - (k === 1 ? 0.5 * u * (1 - u) : 0)) as unknown as V3
    line(sink, turned([0, 0, 0], 0), last, at, 0.018, [0.97, 0.95, 0.9], 3, STUFF.cloth)
    last = at
  }
}
