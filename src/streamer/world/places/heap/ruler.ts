import { add, box, cross, hex, mul, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { brick } from '../../../roll/props'
import { find } from '../../isle/finds'
import { say } from '../../ride'
import { STUFF, type Actor, type Body, type Eye, type Frame, type Site, type State, type V3 } from '../../types'
import { bear } from './shape'
import { beds } from './tape'

// Everybody has done this at the edge of a table. Twenty metres of ruler stick out over nothing, a brick on its other end. It
// bends under him, it swings; and when he turns round at its end it lets go.

const SIDE = 100, Y = 40.42
/** From where to where it is, and from where on it hangs free. */
const FROM = 24.4, EDGE = 33.4, TO = 53
const HALF = 0.6
const FREE = TO - EDGE
/** Metres it gives under him at its end; how it swings, in radians a second, and how soon it is calm. */
const GIVES = 3.1, SWING = 5.7, CALM = 0.85
const DT = 1 / 60, G = 14.5
/** Ticks it creaks before it lets go, and how long he flies. */
const CREAKS = 62, FLIES = 1.95
const BED: V3 = [24, 40.9, -14]
const RULER = 'heap.ruler'

const out = unit(bear(SIDE, 1, 0)), aside: V3 = [out[2], 0, -out[0]]

type Does = 'waits' | 'creaks' | 'flies' | 'hums'
interface Ruler {
  does: Does
  since: number
  /** How far its end is bent down, in metres, and how fast that goes. */
  bent: number
  v: number
  /** How far out on it he is, in metres from its edge; below 0 he is not on it. */
  his: number
  from: V3
  /** He steers in the air. */
  aim: number
  now: number
}

/** How far it hangs down `d` metres out. */
const sag = (me: Ruler, d: number): number => (d <= 0 ? 0 : me.bent * (d / FREE) ** 2 * (1.5 - 0.5 * (d / FREE)))
const PIECES = 10

const actor: Actor<Ruler> = {
  id: RULER, at: bear(SIDE, 40, Y), wakes: 90, seen: 320,
  begin: () => ({ does: 'waits', since: 0, bent: 0, v: 0, his: -1, from: [0, 0, 0], aim: 0, now: 0 }),
  step(me, s: State) {
    me.now = s.tick
    const r = s.ride
    const [d, side] = [r.at[0] * out[0] + r.at[2] * out[2], r.at[0] * aside[0] + r.at[2] * aside[2]]
    const age = s.tick - me.since
    const on = !s.fall && !s.held && r.kind === 'wheel' && !r.air && d > EDGE - 1 && d < TO + 0.6 && Math.abs(side) < 1.1 && Math.abs(r.at[1] - (Y - sag(me, d - EDGE))) < 1.2
    const was = me.his
    me.his = on ? d - EDGE : -1
    const u = Math.max(0, me.his) / FREE
    let rest = GIVES * u ** 1.4
    if (me.does === 'creaks') rest = GIVES + 3.2 * Math.min(1, age / CREAKS) ** 0.6
    if (on && was < 0) me.v += 0.6
    // A spring, and slower the more hangs on it.
    const w = me.does === 'creaks' ? 9 : on ? SWING * (1 - 0.35 * u) : SWING * 1.6
    me.v += ((rest - me.bent) * w * w - me.v * (me.does === 'creaks' ? 9 : CALM * 2)) * DT
    me.bent += me.v * DT
    if (r.kind !== 'wheel') return
    if (me.does === 'waits') {
      // At its end, and he looks back: or he has got what lies there.
      const back = Math.cos(r.yaw) * out[0] - Math.sin(r.yaw) * out[2]
      const got = s.moments.some((m) => m.kind === 'hat' && m.what === 'disco' && s.tick - m.tick < 4)
      if (!on || me.his < FREE - 2.6 || !(got || back < 0.2)) return
      Object.assign(me, { does: 'creaks', since: s.tick })
      say(s, 'creak', 3, r.at)
    } else if (me.does === 'creaks') {
      if (!on) return void Object.assign(me, { does: 'waits', since: s.tick })
      r.v *= 0.9
      if (age < CREAKS) return
      Object.assign(me, { does: 'flies', since: s.tick, from: r.at, aim: 0, v: -30 })
      s.held = RULER
      say(s, 'twang', 5, r.at)
    } else if (me.does === 'flies') {
      const t = Math.min(FLIES, age * DT)
      me.aim += (s.input.lean * 5 - me.aim) * 1.6 * DT
      // He faces the mountain: his right is the other way round.
      const to = add(BED, aside, me.aim)
      const k = t / FLIES
      r.at = [me.from[0] + (to[0] - me.from[0]) * k, me.from[1] + (to[1] - me.from[1]) * k + (G * FLIES * FLIES * k * (1 - k)) / 2 * 1.9, me.from[2] + (to[2] - me.from[2]) * k]
      r.yaw = Math.atan2(out[2], -out[0])
      r.air++
      r.turn += 0.14
      r.lean = me.aim * 0.05
      r.vy = 12 * (1 - 2 * k)
      r.up = [0, 1, 0]
      if (t < FLIES) return
      s.held = null
      Object.assign(r, { vy: 5, air: 9, v: 3, help: 60, lean: 0, leanV: 0, yaw: 1.9 })
      say(s, 'boing', 3, r.at)
      Object.assign(me, { does: 'hums', since: s.tick })
    } else if (age > 180) Object.assign(me, { does: 'waits', since: s.tick })
  },
  body(me) {
    const all: Body[] = []
    for (let i = 0; i < PIECES; i++) {
      const [a, b] = [(i / PIECES) * FREE, ((i + 1) / PIECES) * FREE]
      const [ya, yb] = [Y - sag(me, a), Y - sag(me, b)]
      const go = unit([out[0] * (b - a), yb - ya, out[2] * (b - a)])
      const mid = add(mul(out, EDGE + (a + b) / 2), [0, 1, 0], (ya + yb) / 2 - 0.06)
      const m = (a + b) / 2 / FREE
      all.push({ shape: 'box', f: { o: mid, x: go, y: unit(cross(aside, go)), z: aside }, half: [(b - a) / 2 + 0.08, 0.06, HALF], floor: 'wood', v: [0, -me.v * m * m * (1.5 - 0.5 * m), 0] })
    }
    return all
  },
  draw(me, sink, s) {
    // Behind him it goes drrrr, faster and faster, as less and less of it sticks out.
    const t = (s.tick - me.since) * DT
    const hum = me.does === 'flies' || me.does === 'hums' ? Math.exp(-t * 0.9) * Math.sin(t * (38 + t * 26)) * 1.9 : 0
    const slip = me.does === 'hums' ? Math.min(6, t * 2.2) : me.does === 'waits' && s.tick - me.since < 90 && me.since ? 6 * (1 - (s.tick - me.since) / 90) : 0
    strip(sink, { ...me, bent: hum ? hum : me.bent }, slip)
  },
}

const oak = hex(0xf0b060), pale = hex(0xffd08a), black = hex(0x302035), steel = hex(0x9ab0c9)
function strip(s: Sink, me: Ruler, slip: number): void {
  const at = (d: number, x: number, y = 0): V3 => {
    const r = d - slip
    return add(add(mul(out, r), aside, x), [0, 1, 0], Y + y - sag(me, r - EDGE))
  }
  const N = 28
  for (let i = 0; i < N; i++) {
    const [a, b] = [FROM + ((TO - FROM) * i) / N, FROM + ((TO - FROM) * (i + 1)) / N]
    const [p, q] = [at(a, 0), at(b, 0)]
    const n = unit(cross(aside, unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])))
    const up = n[1] < 0 ? mul(n, -1) : n
    s.quad(at(a, -HALF), at(a, HALF), at(b, HALF), at(b, -HALF), up, i % 2 ? oak : pale, STUFF.wood)
    s.quad(at(a, -HALF, -0.12), at(b, -HALF, -0.12), at(b, HALF, -0.12),
      at(a, HALF, -0.12), mul(up, -1), oak, STUFF.wood)
    for (const x of [-HALF, HALF]) s.quad(at(a, x, -0.12), at(b, x, -0.12), at(b, x),
      at(a, x), mul(aside, Math.sign(x)), x > 0 ? steel : oak, x > 0 ? STUFF.metal : STUFF.wood)
    // A stroke each metre, longer every five.
    const long = i % 5 === 0 ? 0.8 : 0.42
    s.quad(at(a + 0.02, HALF - long, 0.02), at(a + 0.02, HALF, 0.02), at(a + 0.1, HALF, 0.02), at(a + 0.1, HALF - long, 0.02), up, black, 3)
  }
}

export function ruler(site: Site): void {
  site.actor(actor)
  // The end that lies on the terrace, and what holds it down.
  site.draw((s) => box(s, { o: add(mul(out, (FROM + EDGE) / 2), [0, 1, 0], Y - 0.09), x: out, y: [0, 1, 0], z: aside }, [(EDGE - FROM) / 2 + 0.1, 0.06, HALF], hex(0xf0b060)), { solid: 'only', floor: 'wood' })
  const f: Frame = { o: add(mul(out, FROM + 0.6), [0, 1, 0], Y), x: mul(aside, 0.75), y: [0, 0.75, 0], z: mul(out, -0.75) }
  site.draw((s) => brick(s, f, 0), { solid: true, floor: 'plate', seen: 300 })
  beds(site, BED[0], BED[2], [[0, 0, 0, 0.4], [1.5, 4.6, 0, 1.2], [-2.6, -3.8, 0, 2.1], [0.5, 0.2, 1.1, 1]])
  find(site, 'disco', bear(SIDE, TO - 0.9, 0)[0], bear(SIDE, TO - 0.9, 0)[2], { y: Y + 0.05, abs: true })
  site.lens({ id: RULER, at: bear(SIDE, 44, Y + 3), half: [16, 26, 16], blend: 0.9, eye(s): Eye | null {
    const me = s.cast[RULER] as Ruler | undefined
    if (!me || s.fall || (me.his < 0.5 && me.does !== 'flies')) return null
    const p = s.ride.at
    if (me.does === 'flies') return { at: add(add(p, out, 12), [0, 1, 0], 3), aim: add(p, [0, 1, 0], 1.4), up: [0, 1, 0], wide: 0.95 }
    // From beside it: he, how it bends, and how far down it is.
    return { at: add(add(add(p, aside, 11.5), out, -7), [0, 1, 0], 4.6), aim: add(add(p, out, 3), [0, 1, 0], 0.4), up: [0, 1, 0], wide: 0.95 }
  } })
}
