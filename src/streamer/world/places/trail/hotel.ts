import { box, turned, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { honey } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { beginFall, say } from '../../ride'
import type { Actor, Body, Many, Site } from '../../types'
import { at, into, part, put } from './bake'
import { dust } from './dust'
import { HIGH, HOUSES, WINDOW } from './fronts'
import { peg } from './pegs'
import { bathtub } from './river'
import { inWindow, leanOf, leant } from './rise'
import { clamp, smooth } from './sums'

// The HOTEL is a front and nothing else. Bump into it and it falls on its face, flat, with you standing in the hole of its open
// window. After a while it gets up again. Behind it a guest is having a bath: where the window comes down round him when nobody is here
// and the whole town lies on its back (rise.ts).

interface HotelMe { does: 'stands' | 'falls' | 'lies' | 'rises'; since: number; /** How far it leans back with the rest of the town. */ back: number }
export const HOTEL = 'trail.hotel'
const T = { falls: 72, lies: 360, rises: 100 }
/** Where he has to stand so that the window comes down round him. */
const STAND = 2.75

/** How far it has come down, 0 to a quarter turn. */
function angle(me: HotelMe, tick: number): number {
  const u = (tick - me.since)
  const flat = Math.PI / 2
  if (me.does === 'stands') return 0
  if (me.does === 'falls') return flat * clamp(u / T.falls) ** 2.6
  if (me.does === 'lies') return flat - Math.abs(Math.sin(u * 0.16)) * 0.07 * Math.exp(-u * 0.05)
  // Up it goes slowly, and at the top it tips a little too far and comes back.
  const v = u / T.rises
  return flat * (1 - smooth(v * 1.15)) - Math.sin(clamp((v - 0.8) / 0.2) * Math.PI) * 0.05
}

export function hotelFront(site: Site, f: Frame): void {
  const local = (p: V3): V3 => into(f, p)
  const place = new Float32Array(12)
  const actor: Actor<HotelMe & { t: number }> = {
    id: HOTEL, at: f.o, wakes: 240, seen: 480,
    begin: () => ({ does: 'stands', since: 0, t: 0, back: Math.PI / 2 }),
    step(me, s, w) {
      me.t = s.tick
      me.back = leanOf(s, 'hotel')
      const u = s.tick - me.since
      const go = (does: HotelMe['does']): void => { [me.does, me.since] = [does, s.tick] }
      const r = s.ride
      const [x, y, z] = local(r.at)
      if (me.does === 'falls') {
        // Whoever flew off the wall stands up again: this is the moment to stand still.
        if (s.fall?.kind === 'bonk' && s.tick - s.fall.tick < 4) s.fall = null
        const saved = Math.abs(z) < 2.9 && x > 0 && x < 6 && y < 3 && !s.fall
        if (saved && r.kind === 'wheel') {
          const k = 0.12
          const to = at(f, [STAND, 0, clamp(z, -0.55, 0.55)]).o
          r.v *= 0.6
          r.side = 0
          r.leanV *= 0.8
          r.lean *= 0.9
          if (r.air < 4) r.at = [r.at[0] + (to[0] - r.at[0]) * k, r.at[1], r.at[2] + (to[2] - r.at[2]) * k]
        }
        if (u < T.falls) return
        say(s, 'slam', 4, at(f, [4, 0, 0]).o, 1, 'hotel')
        // He looks at you.
        s.act = { kind: 'look', tick: s.tick }
        go('lies')
        const out = x > -0.3 && x < HIGH.hotel + 0.6 && Math.abs(z) < 4.5 && y < 3 && !inWindow(x, z)
        if (out && !s.fall) beginFall(w, s, 'squash')
        return
      }
      if (me.does === 'lies' && u > T.lies) {
        go('rises')
        say(s, 'creak', 1, f.o, 1, 'hotel')
        // Whoever lies about on a hotel is thrown off it.
        if (r.kind === 'wheel' && !s.fall && !r.air && x > 0.4 && x < HIGH.hotel && Math.abs(z) < 4 && y > 0.05 && !inWindow(x, z)) {
          r.vy = 4 + x * 0.55
          r.air = 1
          r.side += (f.x[0] * Math.sin(r.yaw) + f.x[2] * Math.cos(r.yaw)) * 3
          r.v += (f.x[0] * Math.cos(r.yaw) - f.x[2] * Math.sin(r.yaw)) * 3
        }
      }
      if (me.does === 'rises' && u > T.rises) go('stands')
    },
    body(me) {
      if (me.back > 0.12) return []
      if (me.does === 'stands' || (me.does === 'rises' && me.t - me.since > T.rises * 0.6)) return [{ shape: 'box', f: at(f, [0, HIGH.hotel / 2, 0]), half: [0.32, HIGH.hotel / 2, 4], floor: 'wood' }]
      if (me.does !== 'lies') return []
      const { low, high, wide } = WINDOW
      const slab = (x0: number, x1: number, z0: number, z1: number): Body => ({ shape: 'box', f: at(f, [(x0 + x1) / 2, 0.02, (z0 + z1) / 2]), half: [(x1 - x0) / 2, 0.22, (z1 - z0) / 2], floor: 'wood' })
      return [slab(0, low, -4, 4), slab(high, HIGH.hotel, -4, 4), slab(low, high, -4, -wide), slab(low, high, wide, 4)]
    },
    hit(me, _i, hard, s) {
      if (me.does !== 'stands' || me.back || hard < 0.6 || local(s.ride.at)[0] < 0) return
      me.does = 'falls'
      me.since = s.tick
      s.act = { kind: 'lookUp', tick: s.tick }
      say(s, 'creak', 2, f.o, 1, 'hotel')
    },
    copies(me): readonly Many[] {
      const g = leant(f, me.back - angle(me, me.t))
      place.set([...g.o, ...g.x, ...g.y, ...g.z])
      return [{ prop: HOUSES.hotel, at: place, n: 1 }]
    },
    draw(me, sink, s, shot) {
      const a = angle(me, s.tick)
      if (me.does === 'lies') dust(sink, at(f, [5, 0, 0]).o, (s.tick - me.since) / 34, 7.5, 14)
      if (Math.hypot(f.o[0] - shot.at[0], f.o[2] - shot.at[2]) > 120) return
      // The guest looks out at whoever did that, and goes on with his bath.
      const shows = a > 0.5
      const tub = at(f, [-3.1, 0, 0], 1.9)
      put(sink, part('bathtub', (k) => bathtub(k, WORLD)), tub)
      const seat = at(tub, [-0.5, 0.42 + (shows ? 0.12 : 0) + Math.sin(s.tick * 0.05) * 0.02, 0])
      const you = Math.atan2(seat.o[2] - s.ride.at[2], s.ride.at[0] - seat.o[0])
      const own = Math.atan2(-tub.x[2], tub.x[0])
      peg(sink, turned(seat.o, shows ? you : own + Math.sin(s.tick * 0.02) * 0.3), { colour: 3, hat: 'pot', lids: shows ? 0 : 0.6, bubbles: true, live: lives(s, me) })
    },
  }
  site.actor(actor)
  // Nobody disturbs the guest from the street. For the eye it is a wall: it stays on this side of it.
  site.draw((s) => box(s, at(f, [-0.75, 5, 0]), [0.08, 5.2, 3.95], honey), { solid: 'only', floor: 'wood' })
}
