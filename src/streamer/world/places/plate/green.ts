import { atIn, box, clamp, hex, mul, rod, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { green as paint, tri } from '../../../roll/props/kit'
import { greenPad } from '../../../roll/props/summit'
import { jelly } from '../../cast/figures'
import { bubble } from '../../isle/bubble'
import { answers } from '../../isle/home/answers'
import { outNow } from '../../isle/home/out'
import { lift, type LiftMe } from '../../isle/lift'
import { say } from '../../ride/moments'
import { STUFF, type Site, type State, type World } from '../../types'
import { TOP } from './ground'

// The green thing on its pad: a cube of jelly, two metres each way, no face. Its one idea: somebody is coming. It is afraid of anything fast.
// It wants to the top of the mountain, for the light up there is green too, and gets on only with somebody who comes slowly and waits.

const SIDE = 2, PAD_TOP = 0.65
/** Metres and metres a second: what frightens it, and what does not. */
const FEAR = { near: 11, fast: 4 } as const, TRUST = { near: 4.2, slow: 3, waits: 1.5 } as const
const FAINTS = 10

interface Own {
  /** Its hop: from where to where, the tick it left, how long, how high; and how often it has fled. */
  from: V3
  to: V3
  left: number
  long: number
  high: number
  fled: number
  /** The tick at which it fainted, 0 for not; which way over. */
  faint: number
  way: number
  /** Ticks he has stood by it, slowly. */
  trust: number
  side: 1 | -1
  /** He was away and has come back: it hides behind the pole. */
  hides: boolean
  gone: boolean
  y: number
}

/** The mountain and the light on its top, as it has them in its head. */
export function mountain(s: Sink): void {
  const p = (x: number, y: number, z = 0.02): V3 => [x, y, z]
  tri(s, p(-0.46, -0.36), p(0.46, -0.36), p(0.05, 0.22), [0, 0, 1], hex(0x9aa3bd), STUFF.flat)
  tri(s, p(-0.12, -0.0, 0.03), p(0.2, 0, 0.03), p(0.05, 0.22, 0.03), [0, 0, 1], hex(0xffffff), STUFF.flat)
  box(s, turned([0.05, 0.3, 0.05], 0), [0.09, 0.09, 0.03], paint, STUFF.flat)
}

export function greenThing(site: Site, x: number, z: number): void {
  const [px, pz] = [x + 2.1, z + 1.6]
  site.draw((s) => {
    greenPad(s, turned([x, TOP, z], 0))
    // The pole it hides behind, ten centimetres thick.
    rod(s, [px, TOP + PAD_TOP, pz], [px, TOP + PAD_TOP + 5.6, pz], 0.05, hex(0xf4efe4), STUFF.gloss, 7)
  }, { solid: true, floor: 'plate' })
  const y = TOP + PAD_TOP
  const edge = 1.35
  const actor = lift({
    id: 'green', at: [x + 1, z, Math.PI], y: 0, to: 'heap.gate', tall: SIDE, weight: 2, bubble: 2.9, want: mountain,
    // Up there it shakes all the more the nearer they are to going over, and its top is always a little behind.
    draw: (s, p) => jelly(s, turned([0, 0, 0], 0), p.does === 'rides' ? clamp(p.danger * 0.4 + p.high * -0.2 + 0.03 * Math.sin(p.now * 7), -0.3, 0.4) : 0,
      [0.06 * Math.sin(p.now * 5.1) - 0.012 * p.v + 0.05 * p.danger * Math.sin(p.now * 47), 0.05 * Math.sin(p.now * 6.3) - 0.8 * p.lean, 0.03 * Math.sin(p.now * 3.7)]),
    boards: (me) => own(me).trust > TRUST.waits * 60,
    step(me, s, w) { if (me.does === 'waits') alone(me, s, w) },
    heard(me, s) {
      const o = own(me)
      if (me.does !== 'waits' || o.faint || s.tick - o.left < o.long) return
      hop(me, o, s, me.at, 20, 1)
    },
  })
  const drawn = actor.draw.bind(actor)
  let top: V3 | null = null
  const stepped = actor.step.bind(actor)
  actor.step = (me, s, w) => {
    top ??= w.spots['heap.top']?.at ?? null
    stepped(me, s, w)
  }
  actor.draw = (me, sink, s, shot) => {
    // Brought to the gate it goes on by itself, and sits up there beside the button for good.
    if (me.does === 'there' && outNow(s, 'green')) return
    if (me.does === 'there' && top && s.tick - me.since > 70) {
      const f = turned([top[0] - 2.1, top[1] + 0.12, top[2] - 2], 0.25)
      return jelly(sink, { ...f, x: mul(f.x, 0.72), y: mul(f.y, 0.72), z: mul(f.z, 0.72) }, 0.05 * Math.sin(s.tick / 40), [0.05 * Math.sin(s.tick / 31), 0.04 * Math.sin(s.tick / 23)])
    }
    if (me.does !== 'waits' || me.at[1] < -900) return drawn(me, sink, s, shot)
    const o = own(me)
    const u = clamp((s.tick - o.left) / Math.max(1, o.long))
    // Drawn out as it leaves, flat as it lands, and a shiver when somebody is near.
    const far = Math.hypot(s.ride.at[0] - me.at[0], s.ride.at[2] - me.at[2])
    const land = s.tick - o.left - o.long
    const squash = u < 1 ? -0.3 * Math.sin(u * Math.PI) : 0.42 * Math.exp(-land * 0.16) * Math.cos(land * 0.42)
    const shiver = o.faint ? 0 : 0.045 * clamp((16 - far) / 6)
    // Its foot goes ahead and the rest comes after, overtakes it as it lands, and swings on for a while; and as long as somebody is near it leans away from him.
    const [gx, gz] = [o.to[0] - o.from[0], o.to[2] - o.from[2]], way = 1 / (Math.hypot(gx, gz) || 1), after = Math.max(0, land) / 60
    const lags = o.faint ? 0 : u < 1 ? -0.34 * Math.cos(Math.PI * u) * Math.min(1, u * 5) : 0.4 * Math.exp(-after * 2.7) * Math.cos(after * 12.5)
    const shy = o.faint ? 0 : (-0.26 * clamp((13 - far) / 9)) / (far || 1), t = s.tick / 60
    const [ax, az] = [gx * way * lags + (s.ride.at[0] - me.at[0]) * shy + Math.sin(t * 71) * shiver * 0.8 + 0.018 * Math.sin(t * 2.3), gz * way * lags + (s.ride.at[2] - me.at[2]) * shy + Math.cos(t * 59) * shiver * 0.8 + 0.015 * Math.sin(t * 1.9)]
    const [cs, sn] = [Math.cos(me.yaw), Math.sin(me.yaw)]
    const over = o.faint ? Math.PI / 2 * Math.min(1, ((s.tick - o.faint) / 26) ** 2) * (s.tick - o.faint > FAINTS * 60 - 24 ? Math.max(0, (FAINTS * 60 - (s.tick - o.faint)) / 24) : 1) : 0
    const base = turned([me.at[0] + Math.sin(s.tick * 1.9) * shiver, me.at[1], me.at[2] + Math.cos(s.tick * 2.3) * shiver], me.yaw)
    let f = base
    if (over) {
      // Over the edge on that side, stiff as a board.
      const g = turned(me.at, o.way)
      const pivot = atIn(g, [SIDE / 2, 0, 0])
      const lean = turned(pivot, o.way, 0, -over)
      f = { ...lean, o: atIn(lean, [-SIDE / 2, 0, 0]) }
    }
    const flop = o.faint && s.tick - o.faint > 24 ? (s.tick - o.faint - 24) / 60 : 9
    jelly(sink, f, squash + 0.2 * Math.exp(-flop * 7.2), flop < 9 ? [0.3 * Math.exp(-flop * 2.4) * Math.sin(flop * 13), 0.1 * Math.exp(-flop * 2) * Math.sin(flop * 9)] : [ax * cs - az * sn, ax * sn + az * cs, 0.06 * lags])
    if (far < 60 && !o.faint && !o.hides) bubble(sink, [me.at[0], me.at[1] + 2.5, me.at[2]], shot, mountain, clamp((60 - far) / 12), s.tick / 60)
  }
  site.actor(actor)
  answers(site)

  function own(me: LiftMe): Own {
    return (me.own ??= { from: me.at, to: me.at, left: -99, long: 1, high: 0, fled: 0, faint: 0, way: 0, trust: 0, side: 1, hides: false, gone: false, y } satisfies Own) as Own
  }
  function hop(me: LiftMe, o: Own, s: State, to: V3, long: number, high: number): void {
    Object.assign(o, { from: me.at, to, left: s.tick, long, high })
    say(s, 'hop', 1, me.at, clamp(high / 2), 'green')
  }

  /** What it does as long as nobody carries it. */
  function alone(me: LiftMe, s: State, w: World): void {
    const o = own(me)
    const r = s.ride
    if (me.at[1] < y - 3) me.at = [x + edge, y, z]
    const [dx, dz] = [r.at[0] - me.at[0], r.at[2] - me.at[2]]
    const far = Math.hypot(dx, dz)
    const fast = s.fall ? 0 : Math.abs(r.v)
    if (far > 80) Object.assign(o, { gone: true, fled: 0 })
    else if (o.gone && far < 48) Object.assign(o, { gone: false, hides: true, faint: 0 })
    const u = (s.tick - o.left) / o.long
    if (u <= 1) {
      me.at = [o.from[0] + (o.to[0] - o.from[0]) * u, o.from[1] + (o.to[1] - o.from[1]) * u + o.high * 4 * u * (1 - u), o.from[2] + (o.to[2] - o.from[2]) * u]
      if (s.tick - o.left === o.long) say(s, 'plop', 1, me.at, 0.4, 'green')
      return
    }
    if (o.faint) {
      if (s.tick - o.faint > FAINTS * 60) Object.assign(o, { faint: 0, fled: 0 })
      return
    }
    // Slowly, and he waits: that is somebody one can trust.
    o.trust = far < TRUST.near && fast < TRUST.slow ? o.trust + 1 : Math.max(0, o.trust - 3)
    const comes = (dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw)) * r.v < 0
    if (far < FEAR.near && fast > FEAR.fast && comes) {
      const away = Math.atan2(-dz, -dx)
      if (o.fled >= 2 || far < 3) {
        Object.assign(o, { faint: s.tick, way: -away, hides: false })
        say(s, 'plop', 4, me.at, 1, 'green')
        return
      }
      o.fled++
      o.hides = false
      const to: V3 = [clamp(me.at[0] + Math.cos(away) * 7, x - 14, x + 30), 0, clamp(me.at[2] + Math.sin(away) * 7, 193, 209)]
      const g = w.solid.under(to[0], y + 1, to[2])?.y ?? TOP
      return hop(me, o, s, [to[0], g, to[2]], 34, 2.4)
    }
    const still = far < 24 && fast > 1
    if (o.hides) {
      // Exactly behind the pole, as seen from him. It sticks out by 95 cm on both sides.
      const a = Math.atan2(pz - r.at[2], px - r.at[0])
      const to: V3 = [px + Math.cos(a) * 1.5, y, pz + Math.sin(a) * 1.5]
      const off = Math.hypot(to[0] - me.at[0], to[2] - me.at[2])
      if (off > 0.35) hop(me, o, s, to, off > 2 ? 22 : 12, off > 2 ? 1.1 : 0.3)
      if (o.trust > 40) o.hides = false
      me.yaw = -a
      return
    }
    if (still || o.trust > 10 || s.tick - o.left < o.long + 26) return
    // Home first, and then from one side of its pad to the other and back.
    const home = Math.hypot(me.at[0] - x, me.at[2] - z) > 3
    o.side = me.at[0] > x ? -1 : 1
    const to: V3 = [x + o.side * edge, y, z]
    const d = Math.hypot(to[0] - me.at[0], to[2] - me.at[2])
    const k = Math.min(1, 5 / d)
    const next: V3 = home && k < 1 ? [me.at[0] + (to[0] - me.at[0]) * k, TOP, me.at[2] + (to[2] - me.at[2]) * k] : to
    hop(me, o, s, next, home ? 30 : 26, home ? 1.6 : 1.3)
  }
}
