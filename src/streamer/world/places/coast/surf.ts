import { delight } from '../../ride/body'
import { say } from '../../ride/moments'
import type { Actor } from '../../types'
import { large, runs, SURF, until, WAVE, type Great } from './bay'
import { crash, settled } from './breakers'
import { clack, flockOf } from './flock'
import { DOCK, ON, WAY, shoreZ } from './plan'

// One wave every eight seconds. It runs nine metres up the sand, stops, thinks about it, and runs back; and whoever rolls there
// is shoved inland first and pulled out after. What it looks like is in breakers.ts.

const [FROM, TO] = [WAVE.from, 98]

/** Up or back: what it does to whoever is in it, in metres a second inland. */
const pushes = (t: number, x: number): number => {
  const u = (((t - (x - FROM) * WAVE.lag) % WAVE.every) + WAVE.every) % WAVE.every
  return u < WAVE.up ? 1.6 * (1 - 0.6 * (u / WAVE.up)) : u < WAVE.up + WAVE.back ? -1.2 : 0
}

/** The first wave that is at the sand no sooner than in `lead` seconds. */
const next = (t: number, lead: number): number => Math.ceil((t + lead) / WAVE.every)
/** One great one in so many. */
const SELDOM = 3

interface Surf extends Great { near: boolean; /** He was on the beach a moment ago; and by the water. */ here: boolean; wet: boolean; /** One is owed to him, as soon as the last one is over. */ due: boolean }
/** Which wave is the great one: one as he comes, one as he comes to the water, and else every third. */
function chooses(me: Surf, s: { tick: number; ride: { at: readonly number[] } }): void {
  const t = s.tick / 60, [x, , z] = s.ride.at as [number, number, number]
  const here = Math.abs(x) < 118 && z < -176 && z > -384, wet = here && x < -40 && z < shoreZ(x) + 26 && WAY.near(x, z).s > ON.sand - 16
  const tau = me.great < 0 ? -99 : until(me.great, t, -20)
  const take = (n: number): void => { if (n !== me.great) [me.great, me.since] = [n, s.tick] }
  if (wet && !me.wet) me.due = tau > 12 || tau < 2
  if (here && !me.here) take(next(t, 6))
  // He is along the water for ten seconds: the one that breaks in that time.
  else if (me.due && (tau > 12 || tau < 0)) {
    me.due = false
    take(next(t, 4))
  }
  else if (here && tau < -4.6) take(Math.max(me.great + SELDOM, next(t, 15)))
  me.here = here
  me.wet = wet
}

export function surf(): Actor<Surf> {
  return {
    id: SURF, at: [-22, 0, -270], wakes: 130, seen: 170,
    begin: () => ({ tick: 0, near: false, big: -9999, great: -99, since: 0, left: -99, here: false, wet: false, due: false }),
    step(me, s) {
      me.tick = s.tick
      chooses(me, s)
      if (s.moments.some((m) => m.tick === s.tick && m.kind === 'flop')) me.big = s.tick
      const t = s.tick / 60
      const r = s.ride
      const tau = until(me.great, t, -15)
      if (me.great >= 0 && me.left !== me.great && tau < 0.4) me.left = me.great
      if (me.great >= 0 && Math.abs(tau - 2.5) < 1 / 120) say(s, 'wave', 2, [-20, 1, shoreZ(-20) - 14], 2.6, 'great')
      if (me.left === me.great && tau < 0.5 && tau > -2.4) for (const x_ of settled(me, t)) say(s, 'pop', 1, [x_, 0.5, shoreZ(x_) + 3], 0.7)
      // It has set them down. They shiver, and then all of them, the whole beach, look at him.
      const flock = flockOf(s)
      if (me.left === me.great && flock && Math.abs(tau + 2.1) < 1 / 120) clack(s, flock)
      const [x, y, z] = r.at
      if (s.tick % (WAVE.every * 60) === Math.round(((((x - FROM) * 0.006) % 8) + 8) % 8 * 60)) say(s, 'wave', 1, [x, 0, shoreZ(x)], 1, 'in')
      if (s.tick % (WAVE.every * 60) === Math.round(((((x - FROM) * 0.006 + WAVE.up) % 8) + 8) % 8 * 60)) say(s, 'wave', 1, [x, 0, shoreZ(x)], 1, 'out')
      if (x < FROM || x > TO || s.fall || s.rail || s.held || r.air) return
      // Under the platform it runs out to both sides: whoever pushed against the rock there was shot up against the planks, again and again.
      if (z < DOCK.deck && z > DOCK.end - 1.5 && y < 1 && Math.abs(x - DOCK.x) < DOCK.wide + 1.2) r.at = [x + (Math.sign(x - DOCK.x || 1) * 2.2) / 60, y, z]
      const up = z - shoreZ(x), far = runs(t, x) * large(me)
      const was = me.near
      me.near = up > -2 && up < far && y < 1.2
      // The great one has got him: he is wet, and he looks at us.
      if (me.near && !was && me.left === me.great && Math.abs(until(me.great, t, x) + 1) < 1.1) {
        say(s, 'splash', 2, r.at, 0.3)
        if (r.kind === 'wheel') delight(r, 1)
      }
      if (!me.near) return
      const v = pushes(t, x) * large(me)
      r.at = [x, y, z + v / 60]
      // It leans away from what shoves it.
      if (r.kind === 'wheel') {
        r.leanV += v * Math.cos(r.yaw) * 0.55 / 60
        r.v *= 1 - 0.12 / 60
      }
    },
    draw(me, sink, s) { crash(sink, me, s.night ?? 0) },
  }
}
