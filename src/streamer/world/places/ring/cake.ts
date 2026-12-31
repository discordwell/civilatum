import { box, hex, Sink, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, line, oak, pink, puff, red, sides, tau, teal, violet, white } from '../../../roll/props/kit'
import { confetti } from '../../isle/finds'
import { twoFeet } from '../../isle/first/box'
import { lift } from '../../isle/lift'
import { topOf } from '../../isle/tower'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { along } from './road'

// A cake on a small table, its candle lit, and three hundred metres on the long table (isle/home) with eleven cones round it and nothing on it. The
// flame points the way. Each jolt shifts the tiers and they stay so; each fall leaves the print of a helmet. Nobody minds.

const PARTY = 'ring.party'
const cream = hex(0xfff0d8), rose = hex(0xff9db4), jam = hex(0xe0364a), sponge = hex(0xf0c070)

/** `slip` 0 to 1 how far it has come apart, `dents` how many falls it has seen. */
function cake(s: Sink, o: V3, slip: number, dents: number, flame: { lean: number; tall: number }, now: number): void {
  const tiers = [[0.86, 0.5, rose], [0.62, 0.46, cream], [0.4, 0.42, teal]] as const
  let f: Frame = turned([o[0], o[1] + 0.06, o[2]], 0)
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

/** The party as a cake has it in its head: a table, somebody in a paper hat on each side, and in the middle of it all the cake. (It had been three cones, and a stranger took it to the stands
 * of the race, where a hundred of them sit: "three cones on a bench is exactly what it thinks of! ... but nothing happens", 2026-12-31.) */
function wanted(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  box(s, at(f, [0, -0.3, 0]), [0.62, 0.05, 0.2], white)
  for (const x of [-0.5, 0.5]) box(s, at(f, [x, -0.45, 0]), [0.04, 0.14, 0.1], oak)
  // Itself, larger than anybody.
  for (const [r, y, h, c] of [[0.25, -0.25, 0.17, rose], [0.18, -0.08, 0.15, cream], [0.11, 0.07, 0.12, teal]] as const) lathe(s, at(f, [0, y, 0.16]), [[0, r], [h, r * 0.97], [h + 0.01, r * 0.9]], c, 16)
  line(s, f, [0, 0.19, 0.16], [0, 0.34, 0.16], 0.025, white, 5)
  puff(s, at(f, [0, 0.4, 0.16]), [0.045, 0.075, 0.045], gold, 7)
  for (const [i, x] of [-0.46, 0.46].entries()) {
    const g = at(f, [x, -0.12, -0.2])
    lathe(s, g, [[0, 0.19], [0.17, 0.13, white], [0.26, 0.1], [0.42, 0.03]], hex(0xff6018), 9)
    for (const k of sides) {
      puff(s, at(g, [k * 0.055, 0.2, 0.14]), [0.05, 0.06, 0.05], white, 6)
      puff(s, at(g, [k * 0.055, 0.2, 0.2]), [0.02, 0.03, 0.02], ink, 5)
    }
    lathe(s, at(g, [0, 0.38, 0]), [[0, 0.09], [0.2, 0.01]], [teal, pink, gold][i], 7)
  }
}

interface CakeMe { slip: number; was: number; /** The tick at which it had been shaken enough. */ went?: number; at?: V3 }

export function cakes(site: Site): void {
  const { x, z } = along(925, 5.6)
  const y = site.land(x, z)
  const kept: CakeMe = { slip: 0, was: 0 }
  site.draw((s) => table(s, turned([x, y, z], 0.4), 0.95, 0.95), { solid: true, floor: 'wood' })
  site.actor(lift({
    id: 'cake', awake: true, at: [x, z, 0.4], y: 0.02, to: PARTY, near: 16, tall: 1.9, reach: 1, weight: 1.5, size: 0.82, bubble: 2.2, want: wanted,
    stays: [32, -179.5, 0], almost: (s) => s.place === 'rally', waits: { high: 1.12, draw: (s) => table(s, turned([0, 0, 0], 0), 0.95, 0.95) },
    step(me, s) {
      const own = (me.own ??= { ...kept }) as CakeMe
      if (me.does !== 'rides') return
      const hard = Math.abs(s.ride.vy - own.was)
      own.was = s.ride.vy
      if (hard <= 2.5) return
      own.slip = Math.min(1, own.slip + hard * 0.035)
      // DO NOT SHAKE: it is a party popper with icing on.
      if (own.slip < 1) return
      Object.assign(own, { slip: 0.35, went: s.tick, at: topOf(s).o })
      say(s, 'cakeGoes', 3, own.at!, 1, 'cake')
    },
    draw(s, p) {
      const own = (p.own ?? kept) as CakeMe
      // On its way after somebody it has feet, as the box has.
      const walks = p.does === 'runs' || p.does === 'walks', step = p.now * 17
      if (walks) twoFeet(s, turned([0, 0, 0], 0), step)
      cake(s, [0, walks ? 0.78 + 0.12 * Math.abs(Math.sin(step)) : 0, 0], own.slip, p.falls, { lean: p.point === null ? (p.wrong ? -1.1 : 0.1 * Math.sin(p.now * 7)) : 1.15, tall: p.point === null ? 1 : 1.5 }, p.now)
      // DO NOT SHAKE
      if (p.does === 'waits') label(s)
      const went = own.went === undefined ? 1 : (p.now - own.went / 60) / 1.5
      if (went >= 0 && went < 1) for (const k of [0, 1, 2]) confetti(s, [0, 1.6 + k * 0.7, 0], went, 7 + k * 31, 40)
    },
  }))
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
