import { atIn, box, hex, Sink, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, line, oak, pink, puff, red, sides, tau, teal, violet, white } from '../../../roll/props/kit'
import { cone } from '../../cast'
import { confetti } from '../../isle/finds'
import { brought, lift } from '../../isle/lift'
import { say } from '../../ride'
import { write } from '../../signs'
import { STUFF, type Actor, type Site } from '../../types'
import { along } from './road'

// A cake on a small table, its candle lit, and three hundred metres on eleven cones round a long table with nothing on it. The
// flame points the way. Each jolt shifts the tiers and they stay so; each fall leaves the print of a helmet. Nobody minds.

const PARTY = 'ring.party'
const cream = hex(0xfff0d8), rose = hex(0xff9db4), jam = hex(0xe0364a), sponge = hex(0xf0c070)

/** `slip` 0 to 1 how far it has come apart, `dents` how many falls it has seen. */
function cake(s: Sink, slip: number, dents: number, flame: { lean: number; tall: number }, now: number): void {
  const tiers = [[0.86, 0.5, rose], [0.62, 0.46, cream], [0.4, 0.42, teal]] as const
  let f: Frame = turned([0, 0.06, 0], 0)
  lathe(s, at(f, [0, -0.06, 0]), [[0, 1.05], [0.06, 1.05]], white, 18, 1)
  tiers.forEach(([r, h, c], i) => {
    const a = i * 2.3 + 0.6
    f = at(f, [i ? Math.cos(a) * slip * 0.24 : 0, 0, i ? Math.sin(a) * slip * 0.24 : 0], 0, Math.sin(a) * slip * 0.13, Math.cos(a) * slip * -0.13)
    const flat = 1 - 0.14 * Math.min(3, dents) * (i === 2 ? 1 : 0.5)
    lathe(s, f, [[0, r, sponge], [h * 0.34 * flat, r, jam], [h * 0.44 * flat, r, c], [h * flat, r * 0.98, c], [h * flat + 0.03, r * 0.9]], c, 20)
    // Icing that runs over the edge, and a cherry here and there.
    const n = 9 - i * 2
    for (let k = 0; k < n; k++) {
      const b = (k / n) * tau
      const g = at(f, [Math.cos(b) * r * 0.97, h * flat - 0.03, Math.sin(b) * r * 0.97])
      puff(s, g, [0.13 - i * 0.02, 0.1 + 0.05 * Math.sin(k * 2.1 + i), 0.13 - i * 0.02], white, 6)
      if (i < 2 && k % 2) puff(s, at(g, [0, 0.13, 0]), [0.075, 0.075, 0.075], red, 6, 1)
    }
    f = at(f, [0, h * flat, 0])
    // Where a helmet has been.
    if (dents > i) lathe(s, at(f, [r * 0.3, -0.02, r * 0.2], 0, 0.35, 0.2), [[0, r * 0.52, jam], [0.05, r * 0.5], [0.02, r * 0.2]], jam, 10)
  })
  const wick = at(f, [0, 0.02, 0])
  lathe(s, wick, [[0, 0.065, white], [0.14, 0.065, red], [0.26, 0.065, white], [0.4, 0.06]], red, 8)
  line(s, wick, [0, 0.4, 0], [0, 0.46, 0], 0.015, ink, 4)
  const fire = at(wick, [0, 0.45, 0], 0, 0, -flame.lean)
  const w = 1 + 0.12 * Math.sin(now * 19)
  puff(s, at(fire, [0, 0.17 * flame.tall, 0]), [0.1 * w, 0.22 * flame.tall, 0.1 * w], gold, 8, STUFF.glow)
  puff(s, at(fire, [0, 0.12 * flame.tall, 0]), [0.055, 0.12 * flame.tall, 0.055], white, 6, STUFF.glow)
}

/** The party as a cake has it in its head: hats, eyes, a table. */
function wanted(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  box(s, at(f, [0, -0.3, 0]), [0.62, 0.05, 0.2], white)
  for (const x of [-0.5, 0.5]) box(s, at(f, [x, -0.45, 0]), [0.04, 0.14, 0.1], oak)
  for (const [i, x] of [-0.42, 0, 0.42].entries()) {
    const g = at(f, [x, -0.12, -0.2])
    lathe(s, g, [[0, 0.19], [0.17, 0.13, white], [0.26, 0.1], [0.42, 0.03]], hex(0xff6018), 9)
    for (const k of sides) {
      puff(s, at(g, [k * 0.055, 0.2, 0.14]), [0.05, 0.06, 0.05], white, 6)
      puff(s, at(g, [k * 0.055, 0.2, 0.2]), [0.02, 0.03, 0.02], ink, 5)
    }
    lathe(s, at(g, [0, 0.38, 0]), [[0, 0.09], [0.2, 0.01]], [teal, pink, gold][i], 7)
  }
}

interface CakeMe { slip: number; was: number }

export function cakes(site: Site): void {
  const { x, z } = along(925, 5.6)
  const y = site.land(x, z)
  const kept: CakeMe = { slip: 0, was: 0 }
  site.draw((s) => table(s, turned([x, y, z], 0.4), 0.95, 0.95), { solid: true, floor: 'wood' })
  site.actor(lift({
    id: 'cake', awake: true, at: [x, z, 0.4], y: 1.12, to: PARTY, near: 8, tall: 1.9, weight: 1.5, size: 0.82, bubble: 2.2, want: wanted,
    stays: [32, -179.5, 0],
    step(me, s) {
      const own = (me.own ??= { ...kept }) as CakeMe
      if (me.does !== 'rides') return
      const hard = Math.abs(s.ride.vy - own.was)
      own.was = s.ride.vy
      if (hard > 2.5) own.slip = Math.min(1, own.slip + hard * 0.014)
    },
    draw(s, p) {
      const own = (p.own ?? kept) as CakeMe
      cake(s, own.slip, p.falls, { lean: p.point === null ? (p.wrong ? -1.1 : 0.1 * Math.sin(p.now * 7)) : 1.15, tall: p.point === null ? 1 : 1.5 }, p.now)
      // DO NOT SHAKE
      if (p.does === 'waits') label(s)
    },
  }))
  party(site)
}

function label(s: Sink): void {
  const g = at(turned([0, 0, 0], 0), [1.13, 0.1, 0], Math.PI / 2, -0.35)
  block(s, g, [0.62, 0.2, 0.02], white, 0.02)
  write(s, at(g, [0, 0, 0.022]), 'DO NOT SHAKE', { high: 0.15, wide: 1.1, colour: red, fat: 0.7 })
}

function table(s: Sink, f: Frame, w: number, d: number): void {
  block(s, at(f, [0, 1.03, 0]), [w, 0.07, d], white, 0.04)
  for (const u of sides) for (const v of sides) line(s, f, [u * w * 0.8, 0, v * d * 0.8], [u * w * 0.72, 1, v * d * 0.72], 0.07, oak, 6)
  // A cloth that hangs down at the edge.
  for (const v of sides) for (let i = 0; i < Math.round(w * 4); i++) {
    const a = (i + 0.5) * (w * 2 / Math.round(w * 4)) - w
    box(s, at(f, [a, 0.86, v * (d + 0.01)]), [w / Math.round(w * 4), 0.12 + 0.04 * (i % 2), 0.012], i % 2 ? red : white)
  }
}

interface PartyMe { fed: number; plate: number }
function party(site: Site): void {
  const [cx, cz] = [32, -179.5]
  const f = turned([cx, site.land(cx, cz), cz], 0)
  site.spot('party', cx, cz, 0)
  site.draw((s) => {
    table(s, f, 4.4, 1.1)
    for (let i = 0; i < 9; i++) lathe(s, at(f, [-3.6 + i * 0.9, 1.1, i % 2 ? 0.62 : -0.62]), [[0, 0.16], [0.03, 0.3], [0.05, 0.28]], white, 12, 1, 'top')
    // Two poles with bunting over it all.
    for (const k of sides) line(s, f, [k * 5.6, 0, 0], [k * 5.6, 4.6, 0], 0.09, white, 6)
    for (let i = 0; i < 14; i++) {
      const u = (i + 0.5) / 14
      const p = atIn(f, [-5.6 + 11.2 * u, 4.5 - 4.4 * u * (1 - u), 0])
      const g = turned(p, 0)
      const [a, b, c]: V3[] = [atIn(g, [-0.34, 0, 0.01]), atIn(g, [0.34, 0, 0.01]), atIn(g, [0, -0.66, 0.05])]
      s.room(6)
      for (const q of [a, c, b]) s.corner(q[0], q[1], q[2], 0, 0, 1, [red, gold, teal, violet][i % 4], 0)
      for (const q of [a, b, c]) s.corner(q[0], q[1], q[2], 0, 0, -1, [red, gold, teal, violet][i % 4], 0)
    }
  }, { solid: true, floor: 'wood' })
  // Eleven of them round it: five to each side, and one at the head.
  const seats = Array.from({ length: 11 }, (_, i) => {
    const g = i === 10 ? at(f, [5.5, 0, 0]) : at(f, [-3.6 + Math.floor(i / 2) * 1.8, 0, i % 2 ? 2 : -2])
    return { o: g.o, yaw: Math.atan2(g.o[2] - cz, cx - g.o[0]) }
  })
  const me: Actor<PartyMe> = {
    id: 'party', at: f.o, wakes: 110, seen: 160,
    begin: () => ({ fed: 0, plate: 0 }),
    step(m, s) {
      if (!m.fed && brought(s, 'cake')) {
        m.fed = s.tick
        say(s, 'party', 5, f.o, 1, 'cake')
      }
    },
    draw(m, sink, s, shot) {
      const t = s.tick / 60
      const him = s.fall?.him.at ?? s.ride.at
      const near = Math.hypot(him[0] - cx, him[2] - cz) < 26
      const joy = m.fed ? Math.max(0, 1 - (s.tick - m.fed) / 900) : 0
      const far = Math.hypot(cx - shot.at[0], cz - shot.at[2])
      const has = !!s.rider && s.rider === 'cake'
      seats.forEach(({ o, yaw }, i) => {
        // Eleven pairs of eyes on the table. When somebody comes they all look at him: cake?
        const to = near && !m.fed ? Math.atan2(o[2] - him[2], him[0] - o[0]) : yaw
        const hop = m.fed ? Math.max(0, Math.sin(t * 7 + i * 0.9)) * (0.25 + joy) : has && near ? Math.max(0, Math.sin(t * 9 + i)) * 0.5 : 0
        const g = turned(o, to)
        cone(sink, g, { jump: hop, roll: near && !m.fed ? 0 : Math.sin(t * 0.7 + i) * 0.05, far: Number(far > 55) })
        lathe(sink, at(g, [0, 1.3 + hop * 0.91, 0], 0, 0, 0.12 * (i % 3 - 1)), [[0, 0.24], [0.16, 0.17, white], [0.3, 0.1], [0.52, 0.01]], [teal, pink, gold, violet][i % 4], 9)
      })
      if (m.fed && s.tick - m.fed < 160) confetti(sink, [cx, f.o[1] + 2.6, cz], (s.tick - m.fed) / 160, m.fed, 90)
    },
  }
  site.actor(me)
}
