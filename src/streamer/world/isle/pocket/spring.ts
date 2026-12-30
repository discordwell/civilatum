import { along, atIn, hex, tube, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, lathe, tau } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { G, clamp } from '../../ride/tuning'
import { STUFF, type Sink } from '../../types'
import { bottom, type Kind } from './kind'

// A spring out of something large. The jump on the thunk goes half as high again, and whoever comes down on it goes up once more.

/** As long as it is by itself, how far down it goes under him, and how long it shoots out. */
const LONG = 1.42, FLAT = 1.06, OUT = 2.5
/** A landing harder than this while it is at the bottom throws him back up with so much of it. */
const BACK = { from: 5, gives: 0.62, reach: 0.75 }

const steel = hex(0xdbe4ee), dark = hex(0x8fa0b8), plate = hex(0x18a7a0), rim = hex(0x0b7f7d)

/** Ticks since it threw him, 1e9 if it did not. */
const shot = (m: { g: { tick: number; n: number }; s: { tick: number } }): number => (m.g.n > 0 ? m.s.tick - m.g.n : 1e9)

export const spring: Kind = {
  id: 'spring', says: 'sproing', foot: 0.36, mid: 0.9,
  // It gives: what stands out is only what is left of it when it is pressed flat.
  rim: [[-0.3, 1.1], [0, 1.14], [0.3, 1.1]],
  rides(g, s, _w, r, c) {
    c.thunk = 1.5
    const now = (kind: string, weight = 0) => s.moments.find((m) => m.tick === s.tick && m.kind === kind && m.weight >= weight && !m.what)
    if (now('thunk', 4)) return boing(g, s, r.at, 1)
    // He has come down on it.
    const hard = (r.air ? 0 : now('land')?.power ?? 0) * 12
    if (hard < BACK.from || Math.abs(bottom(r)) > BACK.reach) return
    r.vy = Math.min(9, hard * BACK.gives)
    r.air = 14
    boing(g, s, r.at, clamp(r.vy / 9))
  },
  draw(sink, f, m) {
    const age = shot(m)
    // Shot out it swings, and is itself again after a second.
    const swing = age < 70 ? Math.exp(-age / 17) * Math.cos(age / 5.2) : 0
    let long = LONG + 0.05 * Math.sin(m.t * 9) + (OUT - LONG) * swing
    let bent = 0.05 * Math.sin(m.t * 13)
    if (m.stuck) {
      const { down, high, air, v } = m.stuck
      if (!air && Math.cos(down) > 0.2) {
        const room = high / Math.cos(down)
        // Pressed flat, and let go behind him: it whips after.
        if (long > room) [long, bent] = [Math.max(FLAT * 0.9, room), 0]
        else if (down < 0) bent -= 0.3 * Math.exp(down * 2.2) * clamp(Math.abs(v) / 8)
      }
    } else long -= 0.16 * Math.abs(Math.sin(m.t * 7)) * (0.35 + m.glad)
    coil(sink, f, long, bent)
  },
}

function boing(g: { n: number }, s: Parameters<typeof say>[0], at: V3, power: number): void {
  g.n = s.tick
  say(s, 'boing', 3, at, power, 'spring')
}

const FROM = 0.4, TURNS = 4.5, STEPS = 46
/** From its foot in the corner of the gap to the plate at `long`; `bent` to one side, along x. */
function coil(s: Sink, f: Frame, long: number, bent: number): void {
  const high = long - FROM
  const mid = (u: number): V3 => [bent * u * u * high * 1.3, FROM + high * u, 0]
  const points: V3[] = []
  for (let i = 0; i <= STEPS; i++) {
    const u = i / STEPS, a = u * TURNS * tau
    const wide = 0.24 + 0.17 * Math.min(1, u * 2.2)
    const [x, y, z] = mid(u)
    points.push(atIn(f, [x + Math.cos(a) * wide, y, z + Math.sin(a) * wide]))
  }
  const rings = along(points, () => 0.062, f.y)
  rings.forEach((r, i) => { r.c = i % 12 < 6 ? steel : dark; r.stuff = STUFF.metal })
  tube(s, rings, { c: steel, segs: 7, stuff: STUFF.metal })
  const [x, y, z] = mid(1)
  const top = at(f, [x, y, z], 0, 0, -bent * 1.6)
  lathe(s, top, [[-0.05, 0.4, rim], [-0.03, 0.47, plate], [0.05, 0.47, plate], [0.08, 0.42, plate], [0.08, 0.2, rim], [0.06, 0.18, rim], [0.06, 0.001]], plate, 22, 1, 'none')
  lathe(s, top, [[-0.05, 0.001], [-0.05, 0.4]], rim, 22, 0, 'none')
}
