import { add, hex, turned, WORLD, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { at, block, gold, line, pink, puff, teal, violet, white } from '../../roll/props/kit'
import { cone, dummy, mother } from '../cast'
import { paperHat } from '../cast/figures/peg'
import { swimRing } from '../cast/figures/seaside'
import { sized } from '../cast/paint'
import { say } from '../ride/moments'
import { DT, clamp } from '../ride/tuning'
import { INK, write } from '../signs'
import { STUFF, type Actor, type Site, type State, type World } from '../types'
import { goalOf, liftsOf, meOf } from './lift'
import { parasol } from './people/granny'
import { blinks } from './wish'

// Where somebody is expected one sees it over the trees: what he has had in his bubble all the time hangs there in the sky, as large as a house, on a string. It goes up as soon as he sits on top of
// the hats, and when he is there somebody lets go of the string. (A stranger had ridden a cake to a fountain of confetti that belonged to a jump: "a party wish and a fountain of confetti in
// view of it, and they have nothing to do with each other", 2026-12-31.)

/** For whom, by the beginning of their ids; metres over the ground; and what it is, with its middle in the origin of a frame that looks along +x at whoever comes. */
interface Beacon { of: string; high: number; size?: number; /** She waits for them from the beginning, and shows it. */ always?: true; draw(s: Sink, f: Frame, now: number): void }
const HATS = [teal, pink, gold] as const, STRAY = [violet, gold, teal, pink] as const
const BEACONS: readonly Beacon[] = [
  {
    // A parasol that has taken a swimming ring along. She wants up onto a hill.
    of: 'grandma', high: 20, size: 1.15,
    draw(s, f, now) {
      const g = at(f, [0, -7.4, 0], now * 0.16, 0.1 * Math.sin(now * 0.9))
      parasol(s, sized(g, 4.6), 1)
      swimRing(s, sized(at(f, [0, -8.6, 0], now * 0.4, 0.35 + 0.1 * Math.sin(now * 1.1)), 3.4))
    },
  },
  {
    // Three cones in party hats, blown up as large as houses, and a few balloons that wanted to come along.
    of: 'cake', high: 26, size: 1.5,
    draw(s, f, now) {
      for (const [i, z] of [-4.4, 0, 4.4].entries()) {
        const hop = Math.abs(Math.sin(now * 2.1 + i * 1.1)) * 0.7
        const g = sized(at(f, [i === 1 ? 0.8 : 0, -2.4 + (i === 1 ? 1.1 : 0) + hop, z], 0, 0.1 * Math.sin(now * 1.3 + i)), 2.5)
        const { crown } = cone(s, g, { jump: hop * 0.6, shout: 0.6 })
        paperHat(s, sized(at(crown, [0, -0.05, 0]), 0.95), HATS[i]!)
        line(s, f, [0, -2.2 + (i === 1 ? 1.1 : 0) + hop, z], [0, -10, 0], 0.05, white, 4)
      }
      STRAY.forEach((c, i) => {
        const p: V3 = [-1.5, 1.8 + 1.2 * Math.sin(i * 2.2) + 0.4 * Math.sin(now * 1.2 + i * 2), [-7.8, 7.6, -2.3, 2.6][i]!]
        puff(s, at(f, p), [1.15, 1.4, 1.15], c, 16, STUFF.gloss)
        line(s, f, [p[0], p[1] - 1.4, p[2]], [0, -10, 0], 0.035, white, 3)
      })
    },
  },
  { of: 'duckling-', high: 19, size: 1.4, always: true, draw: (s, f, now) => void mother(s, sized(at(f, [0, -3.4, 0], 0.3 * Math.sin(now * 0.5), 0.1 * Math.sin(now * 1.1)), 3), { call: Math.max(0, Math.sin(now * 2.2)), look: 0.4 * Math.sin(now * 0.7) }) },
  {
    // A kite in the shape of him, with a tail.
    of: 'dummy', high: 18, size: 1.15,
    draw(s, f, now) {
      dummy(s, sized(at(f, [0, -4.4, 0], 0.16 * Math.sin(now * 0.7), 0.16 * Math.sin(now * 1.2), -0.35), 3.4))
      let p: V3 = [-1.4, -4.4, 0]
      for (let i = 1; i < 9; i++) {
        const q: V3 = [-1.4 - i * 0.9, -4.4 - i * 0.55, Math.sin(now * 3 - i * 0.7) * 0.12 * i]
        line(s, f, p, q, 0.05, white, 3)
        if (i % 2 === 0) for (const k of [-1, 1]) block(s, at(f, q, 0, k * 0.5, 0), [0.1, 0.16, 0.42], i % 4 ? pink : gold, 0.04, STUFF.paper)
        p = q
      }
    },
  },
  {
    of: 'ox', high: 14,
    draw(s, f, now) {
      const g = at(f, [0, 0, 0], 0, now * 0.5)
      for (let i = 0; i < 11; i++) puff(s, at(g, [0, Math.cos((i / 11) * 6.2832) * 2.9, Math.sin((i / 11) * 6.2832) * 2.9], 0, (i / 11) * 6.2832), [0.34, 1.9, 0.86], hex(0xfffaf0), 14)
      puff(s, at(g, [0.18, 0, 0]), [0.72, 1.35, 1.35], hex(0xffbd17), 18)
    },
  },
  {
    // What he has written, large enough for the jury.
    of: 'duck-one', high: 15,
    draw(s, f, now) {
      const g = at(f, [0, 0, 0], 0.2 * Math.sin(now * 0.6), 0.08 * Math.sin(now * 1.3), -0.12)
      block(s, g, [0.05, 4.2, 3.2], white, 0.03, STUFF.paper)
      const page = { o: add(g.o, g.x, 0.08), x: [-g.z[0], -g.z[1], -g.z[2]] as V3, y: g.y, z: g.x }
      write(s, at(page, [0, 2.4, 0]), 'PROTEST', { high: 1.25, wide: 5.8, middle: true, colour: INK, fat: 0.7, seed: 2 })
      for (let i = 0; i < 4; i++) block(s, at(page, [-0.2 * (i % 2), 0.7 - i * 0.95, 0]), [2.3 - 0.4 * (i % 2), 0.1, 0.02], INK, 0.01)
    },
  },
]

/** Seconds it takes to go up; and for which it is still seen when somebody has let go of the string. */
const RISES = 3.2, GOES = 9
/** `up`: how far, 0 to 1; `gone`: the tick at which the string was let go, 0 while it is held. */
interface BeaconMe { up: number; gone: number }

export function beacons(site: Site): void {
  for (const b of BEACONS) site.actor(hangs(b))
}
function hangs({ of, high, size = 1, always, draw }: Beacon): Actor<BeaconMe> {
  const mine = (w: World): ReturnType<typeof liftsOf> => liftsOf(w).filter(({ id }) => id.startsWith(of))
  let foot: V3 | null = null
  const footOf = (w: World, s: State): V3 => {
    const { lift: l } = mine(w)[0]!, goal = foot ?? goalOf(w, l, s)!
    // The carton goes about by itself.
    if (l.moves) return goal
    return (foot ??= [goal[0], w.solid.under(goal[0], goal[1] + 3, goal[2])?.y ?? goal[1], goal[2]])
  }
  return {
    // It is drawn wherever one can see it from; and only while there is something to see.
    id: `beacon-${of}`, at: [0, 0, 0], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({ up: 0, gone: 0 }),
    step(me, s, w) {
      if (me.gone) {
        if (s.tick - me.gone > GOES * 60) Object.assign(me, { up: 0, gone: 0 })
        return
      }
      const all = mine(w).map(({ id }) => meOf(s, id)), waits = all.some((m) => m && (always || m.rode !== undefined) && m.does !== 'there' && m.does !== 'leaves')
      if (waits) me.up = Math.min(1, me.up + DT / RISES)
      else if (me.up) {
        me.gone = s.tick
        say(s, 'whoosh', 1, add(footOf(w, s), [0, 1, 0], high), 0.4)
      }
    },
    draw(me, sink, s, shot, w) {
      if (!me.up) return
      const p = footOf(w, s), now = s.tick * DT, t = me.gone ? (s.tick - me.gone) * DT : 0, u = 1 - (1 - me.up) ** 3
      // As the wind goes over the island; and off with it.
      const o: V3 = [p[0] + Math.sin(now * 0.43) * 1.4 * u + t * t * 0.75, p[1] + 4 + (high - 4) * u + Math.sin(now * 0.7) * 0.5 + t * 3 + t * t * 1.1, p[2] + Math.cos(now * 0.31) * 1.4 * u + t * t * 0.5]
      const [dx, dz] = [o[0] - shot.at[0], o[2] - shot.at[2]], far = Math.hypot(dx, dz)
      // Far off, or behind his back.
      if (far > 420 || (far > 40 && dx * (shot.aim[0] - shot.at[0]) + dz * (shot.aim[2] - shot.at[2]) < 0)) return
      const k = size * (0.25 + 0.75 * u) * clamp((GOES - t) / 2) * blinks(w, s, of)
      if (!k) return
      draw(sink, sized(turned(o, Math.atan2(dz, -dx)), k), now)
      // The string: held below, or hanging from it.
      const end: V3 = t ? [o[0] - t * 1.2 + Math.sin(now * 5) * 0.6, o[1] - high * 0.7, o[2] - t] : p
      if (far < 160) line(sink, WORLD, end, [o[0], o[1] - 3 * k, o[2]], 0.045, white, 3)
    },
  }
}
