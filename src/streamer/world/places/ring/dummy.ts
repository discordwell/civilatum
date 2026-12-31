import { kraft as card } from '../../things/packing'
import { atIn, box, hex, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, puff, sides } from '../../../roll/props/kit'
import { dummy } from '../../cast'
import { drawBoards, isOut, points, type Points } from '../../isle/home/signpost'
import { brought, lift } from '../../isle/lift'
import { say } from '../../ride'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { along, whereOn } from './road'

// The dummy slides about the ring with his arms out, for ever. Beside the road stands the carton he came in, foam inside, in the
// foam a hole in the shape of somebody with his arms out. His arms point both ways, as always. In the carton he fits: clack.

const BOX = 985
const DUMMY_ = {}
interface DummyMe { way: number; spin: number; v: number }

export function dummies(site: Site): void {
  const home = along(BOX, -8)
  const f = turned([home.x, site.land(home.x, home.z), home.z], along(BOX).yaw + Math.PI * 1.5)
  site.draw((s) => carton(s, f), { solid: true, floor: 'card' })
  site.spot('carton', home.x, home.z, home.yaw)
  const from = along(860, 1.5)
  site.actor(lift({
    id: 'dummy', awake: true, at: [from.x, from.z, from.yaw + Math.PI / 2], to: [f.o[0], f.o[1], f.o[2]], near: 9.5, tall: 2.5, weight: 1, size: 0.94, bubble: 3,
    stays: [atIn(f, [0.15, 0, 0])[0], atIn(f, [0.15, 0, 0])[2], along(BOX).yaw + Math.PI * 1.5],
    want: package_, lives: points,
    step(me, s, w) {
      const own = (me.own ??= { way: 1, spin: 0, v: 0 }) as DummyMe
      own.spin *= 0.985
      me.yaw += own.spin / 60
      if (me.does === 'rides') {
        // A side wind turns him, and he turns the whole tower a little.
        if (s.ride.kind === 'wheel') s.ride.leanV += Math.sin(s.tick * 0.021) * 0.004
        return
      }
      if (me.does !== 'waits') return
      const here = whereOn(me.at[0], me.at[2])
      const p = along(here.s + own.way * (2 / 60), here.side + (1.5 - here.side) * 0.01)
      me.at = [p.x, w.solid.under(p.x, me.at[1] + 2, p.z)?.y ?? me.at[1], p.z]
      me.yaw = p.yaw + Math.PI / 2
      // At the cartons and at his own box he turns round, stiff as he is.
      if ((own.way > 0 && Math.abs(here.s - 960) < 2) || (own.way < 0 && Math.abs(here.s - 650) < 2)) own.way *= -1
    },
    heard(me, s) {
      const own = me.own as DummyMe | undefined
      if (me.does !== 'waits' || !own) return
      own.way = -own.way
      say(s, 'slide', 1, me.at, 1, 'dummy')
    },
    draw(s, p) {
      const own = p.own as DummyMe | undefined
      if (p.does === 'there') drawBoards(s, turned([0, 0, 0], 0), (p.own ?? {}) as Partial<Points>, p.now)
      const stiff = p.does === 'flies' || p.does === 'hops' ? p.now * 1.2 : 0
      dummy(s, turned([0, 0, 0], p.does === 'rides' ? Math.sin(p.now * 0.7) * 0.25 : 0), { spin: stiff + (own?.spin ?? 0) * 0.02, bonk: p.does === 'cross' || p.does === 'sits' ? 1 : 0, live: { now: p.now, seed: 0, him: p.does === 'rides' ? null : p.him ?? null, me: p.me ?? DUMMY_ } })
    },
  }))
  site.actor({
    id: 'dummy-lid', at: f.o, wakes: 90, seen: 140, begin: () => ({ shut: 0 }),
    step(m: { shut: number }, s) {
      if (!m.shut && brought(s, 'dummy')) {
        m.shut = s.tick
        say(s, 'clack', 4, f.o, 1, 'dummy')
      }
    },
    draw(m: { shut: number }, sink, s) {
      if (!m.shut || isOut(s)) return
      // Cellophane, and a bow, until he has seen that he is needed elsewhere (isle/home/signpost.ts).
      const u = Math.min(1, (s.tick - m.shut) / 14)
      const g = at(f, [0.86, 1.62, 0])
      for (const k of sides) puff(sink, at(g, [0.02, 1.2 * u, k * 0.3]), [0.05, 0.16 * u, 0.28 * u], gold, 8, 1)
      box(sink, at(g, [0, 0, 0]), [0.008, 1.5 * u, 0.05], gold)
      box(sink, at(g, [0, 0.9, 0]), [0.008, 0.05, 1.55 * u], gold)
    },
  })
}

const foam = hex(0xf7f3e6)
/** 3.4 m high, open to +x. */
function carton(s: Sink, f: Frame): void {
  box(s, at(f, [-0.5, 1.7, 0]), [0.06, 1.7, 1.75], card, STUFF.card)
  for (const k of sides) {
    box(s, at(f, [0.15, 1.7, k * 1.75]), [0.7, 1.7, 0.06], card, STUFF.card)
    // Its two doors stand open.
    box(s, at(f, [1.2, 1.7, k * 2.15], k * -0.75), [0.6, 1.7, 0.05], card, STUFF.card)
  }
  for (const y of [0.04, 3.4]) box(s, at(f, [0.15, y, 0]), [0.7, 0.05, 1.8], card, STUFF.card)
  // The foam, with a hole like him: a round one for the head, one for the arms, one for body and legs.
  const back = at(f, [-0.38, 0, 0], Math.PI / 2)
  const pad = (x: number, y: number, w: number, h: number): void => block(s, at(back, [x, y, 0.36]), [w, h, 0.36], foam, 0.05, STUFF.cloth)
  for (const k of sides) {
    pad(k * 1.02, 0.66, 0.64, 0.6)
    pad(k * 1.1, 2.62, 0.58, 0.72)
  }
  pad(0, 3.16, 0.5, 0.2)
  box(s, at(back, [0, 1.7, 0.03]), [1.6, 1.6, 0.02], ink, STUFF.flat)
  write(s, at(f, [0.89, 3.2, 0], Math.PI / 2, -0.02), '1x HUMAN', { high: 0.3, fat: 0.6 })
  for (const k of sides) {
    const g = at(f, [0.15, 2.2, k * 1.82], k > 0 ? 0 : Math.PI)
    write(s, g, '1x HUMAN', { high: 0.26, wide: 1.2, fat: 0.6, seed: 3 + k })
  }
}

/** A carton with its doors open, and in it a hole for somebody with a head, two legs and his arms out. (A stranger had read it as a "+", 2026-12-31.) */
function package_(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  block(s, at(f, [0, 0, -0.2]), [0.4, 0.56, 0.2], card, 0.03)
  for (const k of sides) block(s, at(f, [k * 0.53, 0, 0.05], k * 0.55), [0.14, 0.54, 0.02], card, 0.01)
  block(s, at(f, [0, 0, 0.1]), [0.35, 0.5, 0.05], foam, 0.02)
  puff(s, at(f, [0, 0.32, 0.3]), [0.125, 0.135, 0.05], ink, 14)
  block(s, at(f, [0, 0.12, 0.3]), [0.3, 0.045, 0.04], ink, 0.02)
  block(s, at(f, [0, 0.02, 0.3]), [0.1, 0.15, 0.04], ink, 0.02)
  for (const k of sides) block(s, at(f, [k * 0.085, -0.25, 0.3], 0, 0, k * 0.16), [0.045, 0.18, 0.04], ink, 0.02)
}
