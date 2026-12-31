import { add, atIn, box, hex, mul, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, blue, gold, ink, lathe, line, metal, puff, red, sides, tau, white } from '../../../roll/props/kit'
import { toEye } from '../../isle/bubble'
import { topOf } from '../../isle/tower'
import { say } from '../../ride'
import { narrow } from '../../ride/narrow'
import { write } from '../../signs'
import { STUFF, type Actor, type RGB, type Shot, type Site, type State, type V3 } from '../../types'
import { washed } from './last/wash'
import { along, whereOn } from './road'

// The car wash, CARS ONLY. Two brushes as high as a house: the first shoves him to the right, the second to the left. He comes out
// with foam on everything he has on his head, and a cheese that sparkles.

const FROM = 447, TO = 463, HALF = 4.3, HIGH = 6.4
/** Where each brush stands along the way and beside its middle, and which way it shoves whoever goes clockwise. */
const BRUSHES = [{ s: 451.5, side: -2.15, shove: 1 }, { s: 457.5, side: 2.15, shove: -1 }] as const
const FOAM = 20 * 60, SHINE = 60 * 60
interface WashMe { foam: number; shine: number; inside: boolean; spin: number; fast: number }

export function wash(site: Site): void {
  const mid = along((FROM + TO) / 2)
  const y = site.land(mid.x, mid.z)
  const ground = (s: number, side: number): Frame => {
    const p = along(s, side)
    return turned([p.x, site.land(p.x, p.z), p.z], p.yaw)
  }
  const ends = [ground(FROM, 0), ground(TO, 0)]
  narrow({ x: mid.x, z: mid.z, yaw: mid.yaw, wide: 8.6, long: TO - FROM + 14, low: 4.4 })
  site.draw((s) => {
    for (const f of ends) for (const k of sides) block(s, at(f, [0, HIGH / 2 - 0.4, k * HALF]), [0.42, HIGH / 2 + 0.4, 0.34], blue, 0.08)
    // Walls of glass to both sides, so that one sees him in there.
    for (const k of sides) {
      const [a, b] = ends.map((f) => atIn(f, [0, 0, k * HALF]))
      line(s, turned([0, 0, 0], 0), add(a, [0, 1, 0], 0.55), add(b, [0, 1, 0], 0.55), 0.3, blue, 6)
      for (const u of [0.33, 0.66]) {
        const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
        line(s, turned([0, 0, 0], 0), p, add(p, [0, 1, 0], HIGH), 0.09, white, 6)
      }
    }
  }, { solid: true, floor: 'metal' })
  site.draw((s) => {
    // The roof in stripes, a big sign to both ends, three drops of water over each.
    const [a, b] = ends
    for (let i = 0; i < 8; i++) {
      const [u, v] = [i / 8, (i + 1) / 8]
      const p = (w: number, k: number): V3 => {
        const [q, r] = [atIn(a, [0, HIGH, k * (HALF + 0.3)]), atIn(b, [0, HIGH, k * (HALF + 0.3)])]
        return [q[0] + (r[0] - q[0]) * w, q[1] + (r[1] - q[1]) * w, q[2] + (r[2] - q[2]) * w]
      }
      s.quad(p(u, -1), p(u, 1), p(v, 1), p(v, -1), [0, 1, 0], i % 2 ? white : blue, STUFF.gloss)
      s.quad(p(u, 1), p(u, -1), p(v, -1), p(v, 1), [0, -1, 0], mul(i % 2 ? white : blue, 0.8), 0)
    }
    for (const [f, k] of [[a, -1], [b, 1]] as const) {
      const face = within(f, turned([k * 0.5, HIGH + 0.75, 0], (k * Math.PI) / 2))
      block(s, face, [4.1, 0.95, 0.1], white, 0.12)
      block(s, at(face, [0, 0, -0.06]), [4.3, 1.12, 0.08], blue, 0.14)
      write(s, at(face, [0, 0, 0.1]), 'CARS ONLY', { high: 1.05, colour: red, fat: 0.75, seed: 5 + k })
    }
  }, { seen: 400 })

  const me: Actor<WashMe> = {
    id: 'wash', at: [mid.x, y, mid.z], wakes: 420, seen: 420,
    begin: () => ({ foam: -1e6, shine: -1e6, inside: false, spin: 0, fast: 0.4 }),
    step(m, s) {
      const r = s.ride
      const near = Math.hypot(r.at[0] - mid.x, r.at[2] - mid.z) < 24
      m.fast += ((near ? 6 : 0.4) - m.fast) * 0.03
      m.spin += m.fast / 60
      if (!near || s.fall) {
        m.inside = false
        return
      }
      const { s: here, side } = whereOn(r.at[0], r.at[2])
      const inside = here > FROM && here < TO && Math.abs(side) < HALF
      if (inside && !m.inside) say(s, 'wash', 3, r.at, 1, 'in')
      if (!inside && m.inside) {
        m.foam = s.tick
        m.shine = s.tick
        say(s, 'wash', 3, r.at, 1, 'out')
      }
      m.inside = inside
      if (!inside || r.kind !== 'wheel') return
      const forth = Math.cos(along(here).yaw - r.yaw) > 0 ? 1 : -1
      for (const b of BRUSHES) {
        const d = Math.abs(here - b.s)
        if (d > 1.9 || r.at[1] > y + 4) continue
        // A soft big shove, stronger in the middle of it, and the tower nods.
        const u = 1 - (d / 1.9) ** 2
        const p = along(here)
        const by = (b.shove * 1.5 * u) / 60
        r.at = [r.at[0] + Math.sin(p.yaw) * by, r.at[1], r.at[2] + Math.cos(p.yaw) * by]
        r.leanV += b.shove * forth * u * 0.028
        r.v *= 1 - 0.004 * u
        if (s.tick % 7 === 0) say(s, 'brush', 1, r.at, u, 'wash')
      }
    },
    draw(m, sink, s, shot) {
      const far = Math.hypot(mid.x - shot.at[0], mid.z - shot.at[2])
      if (far < 260) BRUSHES.forEach((b, i) => brush(sink, ground(b.s, b.side), m.spin * (i ? -1 : 1), [red, gold][i], far))
      const foam = 1 - (s.tick - m.foam) / FOAM
      if (m.inside || foam > 0) froth(sink, s, m.inside ? 1 : foam)
      const shine = 1 - (s.tick - m.shine) / SHINE
      if (shine > 0 && !s.fall && s.ride.kind === 'wheel') sparkle(sink, s, shine, shot)
    },
  }
  site.actor(me)
  washed(site, [mid.x, y, mid.z])
}

/** Bristles in rings, a little crooked, so that one sees it turn. */
function brush(s: Sink, f: Frame, spin: number, c: RGB, far: number): void {
  line(s, f, [0, 0, 0], [0, HIGH, 0], 0.14, metal, 7)
  const n = far > 80 ? 8 : 14
  for (let j = 0; j < 6; j++) {
    const g = at(f, [0, 0.25 + j * 0.98, 0], spin + j * 0.5)
    const c1 = j % 2 ? c : white
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau
      const leaf = at(g, [Math.cos(a) * 0.62, 0.45, Math.sin(a) * 0.62], -a + 0.35, 0, 0.14 * Math.sin(spin * 3 + i))
      box(s, leaf, [0.58, 0.44, 0.045], i % 2 ? c1 : mul(c1, 0.86))
    }
  }
  lathe(s, at(f, [0, 0, 0]), [[0, 0.5], [0.2, 0.42]], ink, 10)
}

/** As white as foam is in the shade too: it had looked like curlers. */
const SUDS: RGB = [1.35, 1.38, 1.44]
/** Foam on all he has on his head, and a beard. */
function froth(s: Sink, st: State, k: number): void {
  const top = topOf(st)
  const wobble = st.tick * 0.05
  const n = 12
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    const down = (i / n) * Math.max(0.5, st.hats.length * 0.3 + 0.7)
    const r = 0.24 + 0.4 * Math.sqrt(i / n)
    const o = add(add(add(top.o, top.y, 0.08 - down), top.x, Math.cos(a) * r), top.z, Math.sin(a) * r)
    const size = (0.2 + 0.09 * Math.sin(i * 5 + wobble)) * Math.min(1, k * 3 + 0.1)
    if (i / n < k * 1.4) puff(s, turned(o, a), [size, size * 0.9, size], SUDS, 7)
  }
  // Bubbles that come off.
  for (let i = 0; i < 6; i++) {
    const t = ((st.tick / 60) * 0.7 + i / 6) % 1
    const o = add(top.o, [Math.sin(i * 9 + st.tick * 0.03) * (0.5 + t), t * 2.6, Math.cos(i * 7) * (0.5 + t)])
    puff(s, turned(o, 0), [0.1 * (1 - t) * k + 0.02, 0.1 * (1 - t) * k + 0.02, 0.1 * (1 - t) * k + 0.02], hex(0xdaf6ff), 6, 1)
  }
}

/** Stars with four points that come and go round the cheese. */
function sparkle(s: Sink, st: State, k: number, shot: Shot): void {
  const o = st.ride.at
  for (let i = 0; i < 5; i++) {
    const t = (st.tick / 60) * 1.3 + i * 0.37
    const [n, u] = [Math.floor(t), t % 1]
    const a = (n * 2.4 + i * 1.7) % tau
    const p: V3 = [o[0] + Math.cos(a) * 0.95, o[1] + 1 + Math.sin(n * 3.1 + i) * 0.9, o[2] + Math.sin(a) * 0.95]
    const f = toEye(p, shot)
    const r = Math.sin(u * Math.PI) * 0.34 * Math.min(1, k * 4)
    const q = (b: number, l: number): V3 => add(add(add(p, f.z, 0.3), f.x, Math.cos(b) * l), f.y, Math.sin(b) * l)
    s.room(24)
    for (let j = 0; j < 8; j++) {
      const [l1, l2] = j % 2 ? [r * 0.2, r] : [r, r * 0.2]
      for (const v of [add(p, f.z, 0.3), q((j * tau) / 8, l1), q(((j + 1) * tau) / 8, l2)]) s.corner(v[0], v[1], v[2], f.z[0], f.z[1], f.z[2], hex(0xffffe6), STUFF.glow)
    }
  }
}
