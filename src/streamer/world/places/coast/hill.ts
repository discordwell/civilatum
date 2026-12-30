import { add, atIn, stamp, Sink, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { face, line, oak, red, sides, wheat, white } from '../../../roll/props/kit'
import { bathDuck } from '../../cast'
import { audience, guard } from '../../isle/home/opera'
import { outNow } from '../../isle/home/out'
import { brought, type LiftMe } from '../../isle/lift'
import { mix, rise } from '../../land/noise'
import { sea } from '../../ride/sea'
import { throwHim } from '../../ride'
import { say } from '../../ride/moments'
import { board } from '../../signs'
import { STUFF, type Actor, type Lens, type Road, type Site, type State } from '../../types'
import type { Bird } from './flock'

// Grandma's hill. Until she comes there is flat grass on it and one flamingo with its back to the view. When she is there she has
// a chair, a sign, is asleep, and has an audience (isle/home/opera.ts). Whoever lets go of everything beside her has nothing to do any more, and that is the point.

export const CHAIR = { x: -82.5, z: -291, yaw: (28 * Math.PI) / 180 } as const
const ID = 'coast.hill'
/** The way up, round by the west: the row has the other side. */
export const UP: Road = {
  id: 'coast-up', wide: 3, steep: 14, dish: 0.06, bridge: false, paint: { floor: 'dirt', tint: [0.93, 0.8, 0.55] },
  points: [[-70.5, 1.0, -256], [-78, 2.2, -262], [-87, 3.9, -267], [-92.5, 5.6, -275.5], [-92.5, 7.2, -284], [-87.5, 8.4, -289.5]],
}

interface Hill { /** When she came, and whether he has gone since: then all of them are there. */ came: number; full: boolean; tick: number; calm: number }

export function hill(site: Site): (s: State, out: Bird[]) => void {
  const y = site.land(CHAIR.x, CHAIR.z)
  const sit = turned([CHAIR.x, y, CHAIR.z], CHAIR.yaw)
  const beside = turned(atIn(sit, [0.6, 0, -2.1]), CHAIR.yaw + Math.PI - 0.25)
  const sign = board('NO FLAMINGOS', 'card', { post: 0.75, high: 0.3, wide: 1.9 })
  const post = new Sink()
  sign.draw(post)
  const duck = new Sink()
  const rows = audience(site, CHAIR), lane = guard(site)
  const actor: Actor<Hill> = {
    id: ID, at: [CHAIR.x, y, CHAIR.z], wakes: 130, seen: 330,
    begin: () => ({ came: 0, full: false, tick: 0, calm: 0 }),
    step(me, s) {
      // Asleep since then: he has been far away, however he got there.
      const slept = s.tick - me.tick > 60
      me.tick = s.tick
      const there = brought(s, 'grandma')
      // She has been there since an earlier playtest: so have they.
      if (there && !me.came) [me.came, me.full] = [s.tick, !(s.cast.grandma as LiftMe).got]
      const r = s.ride
      const far = Math.hypot(r.at[0] - CHAIR.x, r.at[2] - CHAIR.z)
      if (me.came && (far > 55 || slept)) me.full = true
      const { drive, lean, jump, squeak } = s.input
      const quiet = !drive && !lean && !jump && !squeak && far < 8 && r.at[1] > y - 1.5 && !s.fall && !s.held && Math.abs(r.v) < 0.4
      me.calm = quiet ? me.calm + 1 : 0
      if (me.calm === REST * 60) {
        s.act = { kind: 'sit', tick: s.tick }
        say(s, 'calm', 3, r.at, 1, 'in')
      }
      if (!quiet && s.act?.kind === 'sit') {
        s.act = null
        say(s, 'calm', 1, r.at, 0, 'out')
      }
      if (me.came && s.tick % 480 === 200 && !outNow(s, 'grandma')) say(s, 'snore', 1, sit.o)
    },
    // Whoever runs into her is put at the foot of the hill, asleep as she is.
    body: (me) => (me.came ? [{ shape: 'box', f: { ...sit, o: atIn(sit, [0, 0.9, 0]) }, half: [0.9, 0.9, 0.75], floor: 'cloth' }] : []),
    hit(_me, _i, hard, s) {
      if (hard < 1.2 || s.fall || s.held) return
      const [dx, dz] = [s.ride.at[0] - CHAIR.x, s.ride.at[2] - CHAIR.z]
      const l = Math.hypot(dx, dz) || 1
      throwHim(s, [(dx / l) * 7, 7.5, (dz / l) * 7], true)
      say(s, 'snore', 2, sit.o)
      say(s, 'boing', 2, sit.o, 0.5)
    },
    draw(me, sink, s, shot) {
      // Far out, from the left to the right, somebody took a wrong turn at the rally.
      const t = me.calm / 60 - REST - 30
      if (t > 0 && t < 14) {
        const u = t / 14
        // In front of the ship, round its bow, and past the giant's rock.
        const [x, z] = [mix(-190, 60, u), mix(-338, -352, rise(0.66, 0.8, u)) + Math.sin(u * 9) * 3]
        const w = sea(s.tick / 60, x, z, 6)
        duck.clear()
        bathDuck(duck, turned([0, 0, 0], 0), { drive: t * 2, look: 0 } as Parameters<typeof bathDuck>[2])
        stamp(sink, duck, turned([x, w.y - 0.25, z], 0.02 + Math.sin(t * 5) * 0.03, Math.sin(t * 3.1) * 0.06, 0.12 + Math.sin(t * 4.3) * 0.05), 1.5)
      }
      if (!me.came || Math.hypot(sit.o[0] - shot.at[0], sit.o[2] - shot.at[2]) > 240) return
      const t0 = (s.tick - me.came) / 60
      // The chair goes up with a jerk, and the sign goes in with three blows.
      const open = rise(0.3, 0.75, t0)
      chair(sink, open)
      const blows = [1.3, 1.65, 2].filter((b) => t0 > b).length
      const deep = blows / 3
      if (t0 > 1) stamp(sink, post, { ...beside, o: add(beside.o, beside.y, 0.75 * (1 - deep)) })
    },
  }
  site.actor(actor)
  function chair(s: Sink, open: number): void {
    const f = { ...sit, x: [sit.x[0] * (0.2 + 0.8 * open), 0, sit.x[2] * (0.2 + 0.8 * open)] as V3 }
    for (const z of sides) {
      line(s, f, [-1.05, 1.95, z * 0.75], [0.75, 0.03, z * 0.75], 0.055, oak, 5)
      line(s, f, [-0.85, 0.03, z * 0.75], [1.0, 0.85, z * 0.75], 0.055, wheat, 5)
    }
    for (let j = 0; j < 5; j++) {
      const [a, b] = [(j - 2.5) * 0.28, (j - 1.5) * 0.28]
      const c = j % 2 ? white : red
      const p = (x: number, py: number, z: number): V3 => atIn(f, [x, py, z])
      for (const [q, r] of [[[-1.02, 1.92], [-0.35, 0.62]], [[-0.35, 0.62], [0.96, 0.84]]] as const) {
        face(s, p(q[0], q[1], b), p(r[0], r[1], b), p(r[0], r[1], a), p(q[0], q[1], a), c, STUFF.cloth)
        face(s, p(q[0], q[1] - 0.03, a), p(r[0], r[1] - 0.03, a), p(r[0], r[1] - 0.03, b), p(q[0], q[1] - 0.03, b), c, STUFF.cloth)
      }
    }
  }
  return (s, out) => {
    const me = s.cast[ID] as Hill | undefined
    if (!me?.came) {
      // With its back to the view.
      out.push({ at: sit.o, yaw: CHAIR.yaw + Math.PI, size: 0.95, id: 'hill' })
      return
    }
    const t = (s.tick - me.came) / 60
    // She has put it aside, on the far side of her sign, so that one can read that. It fell down the slope a little.
    const aside = atIn(sit, [-0.6, 0, -4.4])
    out.push({ at: [aside[0], site.land(aside[0], aside[2]), aside[2]], yaw: CHAIR.yaw + 2.2, size: 0.95, tip: 1.15 * rise(0, 0.4, t), nod: 0.9 * rise(0.3, 0.7, t) })
    if (!me.full) return
    rows(out)
    lane.more(s, out)
  }
}
/** Seconds without a key. */
const REST = 4

/** Two backs, the sea, and nothing else. */
export const CALM = (y: number): Lens => ({
  id: 'coast.calm', at: [CHAIR.x, y + 3, CHAIR.z], half: [8, 6, 8], idle: REST, blend: 5,
  eye: (s) => {
    const back: V3 = [Math.cos(CHAIR.yaw + 0.22), 0, -Math.sin(CHAIR.yaw + 0.22)]
    const t = Math.max(0, ((s.cast[ID] as Hill | undefined)?.calm ?? 0) / 60 - REST)
    const [far, high] = [13.5 + Math.min(6, t * 0.06), 5]
    const o: V3 = [CHAIR.x, y, CHAIR.z]
    return { at: add(add(o, back, -far), [0, high, 0]), aim: add(add(o, back, 30), [6, 3.4, 4]), up: [0, 1, 0], wide: 0.78 }
  },
})
