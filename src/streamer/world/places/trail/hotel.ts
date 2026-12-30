import { box, hex, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { honey, line, puff } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { beginFall, say } from '../../ride'
import { STUFF, type Actor, type Body, type Site } from '../../types'
import { at, into, part, put, tinted } from './bake'
import { peg } from './pegs'
import { bathtub } from './river'
import { clamp, smooth } from './sums'
import { HIGH, hotel, WINDOW } from './town'

// The HOTEL is a front and nothing else. Bump into it and it falls on its face, flat, with you standing in the hole of its open
// window. After a while it gets up again. Behind it a guest is having a bath.

interface HotelMe { does: 'stands' | 'falls' | 'lies' | 'rises'; since: number }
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

/** A cloud of dust, `u` from 0 to 1. */
export function dust(s: Sink, o: V3, u: number, wide: number, n = 9): void {
  if (u <= 0 || u >= 1) return
  const one = part('dust', (k) => puff(k, WORLD, [1, 1, 1], hex(0xffe6b0), 7))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (i % 2) * 0.3
    const r = wide * (0.35 + 0.65 * Math.sqrt(u)) * (0.8 + ((i * 5) % 4) * 0.1)
    const k = (0.5 + ((i * 3) % 4) * 0.17) * Math.sin(Math.min(1, u * 1.5 + 0.12) * Math.PI) * (0.5 + wide * 0.12)
    if (k > 0.02) put(s, one, { o: [o[0] + Math.cos(a) * r, o[1] + 0.3 + u * 1.1, o[2] + Math.sin(a) * r], x: [k, 0, 0], y: [0, k, 0], z: [0, 0, k] })
  }
}

export function hotelFront(site: Site, f: Frame): void {
  const local = (p: V3): V3 => into(f, p)
  const actor: Actor<HotelMe & { t: number }> = {
    id: 'trail.hotel', at: f.o, wakes: 90, seen: 480,
    begin: () => ({ does: 'stands', since: 0, t: 0 }),
    step(me, s, w) {
      me.t = s.tick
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
        const out = x > -0.3 && x < HIGH.hotel + 0.6 && Math.abs(z) < 4.5 && y < 3 && !(Math.abs(z) < WINDOW.wide && x > WINDOW.low && x < WINDOW.high)
        if (out && !s.fall) beginFall(w, s, 'squash')
        return
      }
      if (me.does === 'lies' && u > T.lies) {
        go('rises')
        say(s, 'creak', 1, f.o, 1, 'hotel')
        // Whoever lies about on a hotel is thrown off it.
        if (r.kind === 'wheel' && !s.fall && !r.air && x > 0.4 && x < HIGH.hotel && Math.abs(z) < 4 && y > 0.05 && !(Math.abs(z) < WINDOW.wide && x > WINDOW.low && x < WINDOW.high)) {
          r.vy = 4 + x * 0.55
          r.air = 1
          r.side += (f.x[0] * Math.sin(r.yaw) + f.x[2] * Math.cos(r.yaw)) * 3
          r.v += (f.x[0] * Math.cos(r.yaw) - f.x[2] * Math.sin(r.yaw)) * 3
        }
      }
      if (me.does === 'rises' && u > T.rises) go('stands')
    },
    body(me) {
      if (me.does === 'stands' || (me.does === 'rises' && me.t - me.since > T.rises * 0.6)) return [{ shape: 'box', f: at(f, [0, HIGH.hotel / 2, 0]), half: [0.32, HIGH.hotel / 2, 4], floor: 'wood' }]
      if (me.does !== 'lies') return []
      const { low, high, wide } = WINDOW
      const slab = (x0: number, x1: number, z0: number, z1: number): Body => ({ shape: 'box', f: at(f, [(x0 + x1) / 2, 0.02, (z0 + z1) / 2]), half: [(x1 - x0) / 2, 0.22, (z1 - z0) / 2], floor: 'wood' })
      return [slab(0, low, -4, 4), slab(high, HIGH.hotel, -4, 4), slab(low, high, -4, -wide), slab(low, high, wide, 4)]
    },
    hit(me, _i, hard, s) {
      if (me.does !== 'stands' || hard < 0.6 || local(s.ride.at)[0] < 0) return
      me.does = 'falls'
      me.since = s.tick
      s.act = { kind: 'lookUp', tick: s.tick }
      say(s, 'creak', 2, f.o, 1, 'hotel')
    },
    draw(me, sink, s, shot) {
      const a = angle(me, s.tick)
      put(sink, part('hotel', (k) => hotel(k, WORLD)), at(f, [0, 0, 0], 0, 0, -a))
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
  // What holds it up stays where it is.
  site.draw((s) => {
    for (const z of [-2.9, 2.9]) {
      line(s, f, [-0.5, 7.2, z], [-4.4, -0.2, z], 0.17, honey, 4)
      line(s, f, [-0.5, 3.2, z], [-2.4, 2.9, z], 0.12, honey, 4)
    }
    for (let i = 0; i < 8; i++) box(s, at(f, [-0.75, 0.55, -3.5 + i], 0, ((i * 3) % 4 - 1.5) * 0.02), [0.06, 0.62, 0.42], tinted(honey, i % 2 ? 0.8 : 0.9), STUFF.wood)
  }, { seen: 260 })
  // A low fence keeps the guest to himself. For the eye it is a wall: it stays on the street's side.
  site.draw((s) => box(s, at(f, [-0.75, 5, 0]), [0.08, 5.2, 3.95], honey), { solid: 'only', floor: 'wood' })
}
