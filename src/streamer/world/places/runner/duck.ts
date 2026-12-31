import { add, along, box, clamp, cross, hex, smooth, tube, turned, unit } from '../../../deadwatch/ending/mesh'
import { at as turnedAt, lathe } from '../../../roll/props/kit'
import { duck as bird } from '../../cast'
import { hash } from '../../land/noise'
import { say } from '../../ride'
import { wrap } from '../../ride/tuning'
import { STUFF, type Actor, type Frame, type Sink, type State, type V3, type Wheel } from '../../types'
import { behind, LINE } from './finish'
import { across, find, LIPS, LONG, on } from './line'

// A rubber duck on a soap dish. It is always a little in front of him, and looks round whether he still comes; whoever gets past it hears what it thinks of that. The next time it is
// waiting at the top again. If it was down first it sits under the washing already and dries itself; and whoever was faster than it gets its dish thrown after him.

const ID = 'runner.duck'
/** `under`: it is under the rug and pushes somebody on cardboard, who rides in its place (rival/puts.ts). */
type Does = 'waits' | 'rides' | 'done' | 'under'
export interface Duck {
  does: Does
  since: number
  /** How far along the road and beside its middle, how fast, and over it. */
  s: number
  u: number
  v: number
  y: number
  vy: number
  /** How it leans, how far round it is, how far it has turned its head. */
  lean: number
  spin: number
  look: number
  /** He is past it: since when; and how often that has happened. */
  passed: number
  beaten: number
  quack: number
  shoved: number
  /** Beyond the end of the road it slides out onto the meadow: where it is there, and which way it looks. */
  out: { at: V3; yaw: number } | null
  /** Its dish, on its way after him: since when, from where, to where. */
  dish?: { tick: number; from: V3; to: V3 } | null
  /** Bubbles it has lost: where, and when. */
  suds: { at: V3; tick: number; k: number }[]
}
/** It waits so far down the road, beside its middle. So far before him it likes to be, and no faster nor slower than this. */
const WAITS = { s: 3.5, u: 1.9 }, AHEAD = 10, FAST = 11.5, SLOW = 5
/** Once he is past it, it falls back so far, behind the eye, and on the side on which nobody looks through it. */
const BEHIND = -15, ASIDE = -2.7
const G = 14.5, DT = 1 / 60, LIVES = 80
/** Where it sits down, under the right end of the line; and ticks its dish is in the air, and rocks until it lies. */
const SEAT = behind(LINE.far - 1.6, 4.7), FLIES = 46, ROCKS = 70

const placeOf = (me: Duck): Frame => {
  if (me.out) return turned([me.out.at[0], me.out.at[1] + 0.06, me.out.at[2]], me.out.yaw)
  const p = on(me.s), e = 0.5
  const at = (s: number, u: number): V3 => { const q = on(s); return [q.x + Math.sin(q.yaw) * u, q.y + across(q.wall, u), q.z + Math.cos(q.yaw) * u] }
  const o = at(me.s, me.u)
  let y = unit(cross(add(at(me.s, me.u + e), at(me.s, me.u - e), -1), add(at(Math.min(LONG, me.s + e), me.u), at(Math.max(0, me.s - e), me.u), -1)))
  if (y[1] < 0) y = [-y[0], -y[1], -y[2]]
  if (me.y > 0.05) y = unit([y[0] * 0.3, 1, y[2] * 0.3])
  const a = p.yaw + me.spin, ahead: V3 = [Math.cos(a), 0, -Math.sin(a)], x = unit(add(ahead, y, -(ahead[0] * y[0] + ahead[1] * y[1] + ahead[2] * y[2])))
  return { o: add(o, [0, 1, 0], me.y + 0.06), x, y, z: cross(x, y) }
}

const to = (me: Duck, s: State, does: Does): void => void Object.assign(me, { does, since: s.tick })
const begins = (tick: number): Duck => ({ does: 'waits', since: tick, ...WAITS, v: 0, y: 0, vy: 0, lean: 0, spin: 0.9, look: 0, passed: 0, beaten: 0, quack: 0, shoved: -99, out: null, suds: [] })

/** Where he is on the road; up on the belt it is the last stretch before it, below 0. */
function his(s: State): number | null {
  const r = s.ride
  if (s.rail?.id === 'runner.belt') return s.rail.along - 82
  const h = s.fall || s.held ? null : find(r.at[0], r.at[2])
  return h && Math.abs(h.u) < 8 && Math.abs(r.at[1] - on(h.s).y) < 8 ? h.s : null
}

export const duck: Actor<Duck> = {
  id: ID, at: [-120, 15, 210], wakes: 110, seen: 150, sudden: true,
  begin: () => begins(0),
  step(me, s, w) {
    if (me.does === 'under') return
    const him = his(s), r = s.ride as Wheel, f = placeOf(me)
    me.quack = Math.max(0, me.quack - 0.05)
    me.suds = me.suds.filter((b) => s.tick - b.tick < LIVES)
    // It looks round at him, over the shoulder that is nearer.
    const d: V3 = [r.at[0] - f.o[0], 0, r.at[2] - f.o[2]], ahead = d[0] * f.x[0] + d[2] * f.x[2], right = d[0] * f.z[0] + d[2] * f.z[2], far = Math.hypot(d[0], d[2])
    const turn = far < 60 ? Math.atan2(-right, ahead) : 0
    const looks = me.does !== 'rides' || me.passed > 0 || (s.tick - me.since) % 170 < 70
    me.look += (Math.max(-2.5, Math.min(2.5, looks ? turn : 0)) - me.look) * 0.13
    if (me.does === 'waits') {
      if (him === null || him < -9 || him > 30) return
      to(me, s, 'rides')
      say(s, 'quack', 2, f.o, 0.8, 'runner')
      me.quack = 1
      me.v = 8
      return
    }
    if (me.does === 'done') {
      const o = me.out
      const t = s.tick - me.since, gone = o ? Math.hypot(SEAT[0] - o.at[0], SEAT[2] - o.at[2]) : 0
      if (me.passed && !me.dish && t === 26 && o && r.kind === 'wheel' && !s.fall) {
        const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], ahead = 5 + r.v * FLIES * DT, x = r.at[0] + c * ahead - n * 2.3, z = r.at[2] + n * ahead + c * 2.3
        me.dish = { tick: s.tick, from: [o.at[0], o.at[1] + 1, o.at[2]], to: [x, (w.solid.under(x, r.at[1] + 3, z)?.y ?? r.at[1]) + 0.02, z] }
        me.quack = 1
        say(s, 'quack', 3, o.at, 1, 'runner')
      }
      if (me.dish && s.tick === me.dish.tick + FLIES) say(s, 'lid', 3, me.dish.to, 1)
      if (o && !me.passed && t % 24 === 0 && me.v < 0.3 && far < 18) say(s, 'brush', 1, o.at, 0.6)
      if (o && me.v > 0.05) {
        // Under the line it sits down and turns to the road; or the grass has stopped it.
        if (me.passed) me.v = Math.max(0, me.v - (5 + me.v * 1.5) * DT), (o.yaw -= 0.9 * Math.min(1, me.v / 4) * DT)
        else {
          me.v = gone < 0.35 ? 0 : Math.min(me.v, 0.5 + gone * 2.6)
          o.yaw += clamp(wrap(Math.atan2(o.at[2] - SEAT[2], SEAT[0] - o.at[0]) - o.yaw), -0.07, 0.07)
        }
        const [x, z] = [o.at[0] + Math.cos(o.yaw) * me.v * DT, o.at[2] - Math.sin(o.yaw) * me.v * DT]
        o.at = [x, w.solid.under(x, o.at[1] + 1.5, z)?.y ?? o.at[1], z]
      }
      // Nobody sees how it gets up there again.
      if (s.tick - me.since > 240 && (far > 70 || s.rail?.id === 'runner.belt')) Object.assign(me, begins(s.tick), { beaten: me.beaten })
      return
    }
    // So fast that it stays a little in front of him, but no faster than it can; and once he is past it, it is his turn.
    const gap = him === null ? 40 : me.s - him, want = me.passed ? BEHIND : AHEAD
    const goal = him === null ? 9 : Math.max(SLOW, Math.min(FAST, Math.abs(r.v) + (want - gap) * (me.passed ? 1 : 0.55)))
    me.v += (goal - me.v) * 0.05
    if (!me.passed && him !== null && gap < -1.5) {
      Object.assign(me, { passed: s.tick, quack: 1, beaten: me.beaten + 1 })
      say(s, 'quack', 3, f.o, 1, 'runner')
    }
    // It is no wall: whoever comes too close shoves it on.
    if (far < 2.4 && gap > -1 && s.tick - me.shoved > 40) {
      me.shoved = s.tick
      me.v = Math.min(FAST + 3, me.v + 5)
      me.quack = 1
      say(s, 'quack', 2, f.o, 1, 'runner')
    }
    const p = on(me.s), was = me.s, out = Math.sign(p.wall)
    me.s = Math.min(LONG, me.s + me.v * DT)
    // It rides up the walls as he does, and keeps out of his way.
    const up = p.wall * Math.min(2.6, Math.max(0, (me.v * me.v * Math.abs(p.bend)) / 3.4 - 1)), his_ = s.ride.at && him !== null ? find(r.at[0], r.at[2])?.u ?? 0 : 0
    const dodge = Math.abs(gap) < 5 ? (his_ > 0 ? -1.5 : 1.5) : Math.sin(me.s / 7) * 0.7
    me.u += ((me.passed ? his_ + ASIDE : up + dodge * (1 - Math.abs(p.wall) * 0.6)) - me.u) * (me.passed ? 0.09 : 0.045)
    me.u = Math.max(-3, Math.min(3, me.u))
    me.lean += (-out * Math.min(0.5, me.v * me.v * Math.abs(p.bend) * 0.05) - me.lean) * 0.1
    me.spin += (-me.spin + Math.sin(me.s / 5) * 0.12) * 0.08
    const lip = LIPS.find((l) => was < l && me.s >= l)
    if (lip !== undefined) me.vy = me.v * on(lip - 0.2).up - me.v * on(lip + 0.2).up * 0.15
    if (me.vy || me.y > 0) {
      // Over the road under it, that falls away.
      me.vy -= G * DT
      me.y += (me.vy - me.v * on(me.s).up) * DT
      if (me.y <= 0) {
        if (me.vy < -3) say(s, 'land', 1, f.o, 0.5, 'duck')
        me.y = me.vy = 0
      }
    }
    if (s.tick % 6 === 0 && me.v > 5 && !me.y) me.suds = [...me.suds, { at: add(add(f.o, f.x, -1.3), f.z, (hash(s.tick, 1, 91) - 0.5) * 1.2), tick: s.tick, k: s.tick % 97 }].slice(-16)
    if (me.s >= LONG - 0.5) {
      to(me, s, 'done')
      me.out = { at: [f.o[0], f.o[1], f.o[2]], yaw: on(LONG).yaw }
      me.dish = null
      say(s, 'quack', 1, f.o, 0.5, 'runner')
    }
  },
  draw(me, sink, s, shot) {
    if (me.does === 'under') return
    const f = placeOf(me), far = Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2])
    const sits = me.does === 'done' && !me.passed && me.v < 0.3, dries = sits && far < 60 ? Math.sin(s.tick * 0.42) : 0
    const g = turnedAt(f, [0, me.dish ? -0.2 : 0, 0], sits ? 1.9 * smooth((s.tick - me.since - 60) / 40) + 0.06 * dries : 0, me.lean, me.does === 'rides' ? -0.06 : 0)
    if (!me.dish) dish(sink, g)
    else thrown(sink, me.dish, s.tick)
    const cross_ = me.passed > 0, flaps = cross_ && s.tick - me.passed < 80 ? 0.5 + 0.5 * Math.sin(s.tick * 0.7) : me.y > 0.4 ? 0.9 : 0
    bird(sink, turnedAt(g, [-0.1, 0.28, 0]), { look: me.look + (cross_ && s.tick - me.passed < 80 ? Math.sin(s.tick * 0.5) * 0.35 : 0), quack: me.quack > 0.15 ? Math.abs(Math.sin(me.quack * 14)) : 0, flap: flaps,  far: far > 55 ? 1 : 0, nod: me.does === 'rides' ? -0.1 : dries ? 0.12 : 0, mien: me.dish || cross_ ? { brow: -0.8 } : undefined })
    if (dries) towel(sink, turnedAt(g, [-0.1, 0.28, 0]), dries)
    if (far > 80) return
    for (const b of me.suds) {
      const t = (s.tick - b.tick) / LIVES, k = 0.05 + 0.09 * hash(b.k, 2, 92), size = k * Math.min(1, t * 9) * (t > 0.92 ? 1.35 : 1)
      const o: V3 = [b.at[0] + Math.sin(b.k + t * 4) * 0.3 * t, b.at[1] + 0.15 + t * (0.7 + k * 5), b.at[2] + Math.cos(b.k * 2 + t * 4) * 0.3 * t]
      sudsAt(sink, o, size)
    }
  },
}

/** Behind its neck, to and fro. */
function towel(s: Sink, f: Frame, u: number): void {
  const at = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z + 0.34 * u)
  for (const [k, c] of [[0, hex(0xfff3dc)], [0.13, hex(0xd8452f)], [0.26, hex(0xfff3dc)]] as const) tube(s, along([at(0.55, 0.62 + k, -0.86), at(0.1, 0.95 + k, -0.78), at(-0.32, 1.14 + k, -0.4), at(-0.42, 1.16 + k, 0), at(-0.32, 1.14 + k, 0.4), at(0.1, 0.95 + k, 0.78), at(0.55, 0.62 + k, 0.86)], () => 0.085, f.y), { c, stuff: STUFF.cloth, segs: 6 })
}
/** Through the air it turns like a plate, comes down on its edge, and rocks round and round until it lies. */
function thrown(s: Sink, { tick, from, to }: NonNullable<Duck['dish']>, now: number): void {
  const t = now - tick, u = Math.min(1, t / FLIES), v = clamp((t - FLIES) / ROCKS), tip = u < 1 ? 0.35 + 0.15 * Math.sin(t * 0.2) : 0.62 * (1 - v) ** 1.5, a = t * (u < 1 ? 0.55 : 0.5 + 0.5 * v), high = u < 1 ? 4 * 3.1 * u * (1 - u) : tip * 0.95
  const o: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + high, from[2] + (to[2] - from[2]) * u], y = unit([Math.cos(a) * Math.sin(tip), Math.cos(tip), Math.sin(a) * Math.sin(tip)]), x = unit(cross(y, [Math.sin(t * 0.3), 0, Math.cos(t * 0.3)]))
  dish(s, { o, x, y, z: cross(x, y) })
}

const PORCELAIN = hex(0xf3efe6), RIM = hex(0x7fc4c9)
/** A soap dish: oval, with ribs in it for the soap that is not there any more. */
function dish(s: Sink, f: Frame): void {
  const g: Frame = { ...f, x: [f.x[0] * 1.42, f.x[1] * 1.42, f.x[2] * 1.42] }
  lathe(s, g, [[0.02, 0.72], [0.05, 0.86], [0.26, 1.02], [0.33, 1.05, RIM], [0.36, 1, RIM], [0.3, 0.93], [0.14, 0.78], [0.13, 0]], PORCELAIN, 22, STUFF.gloss)
  for (let i = -2; i <= 2; i++) box(s, turnedAt(f, [i * 0.4, 0.17, 0]), [0.05, 0.05, 0.62 - Math.abs(i) * 0.08], PORCELAIN, STUFF.gloss)
}
function sudsAt(s: Sink, o: V3, r: number): void {
  const ring = (y: number, k: number) => ({ o: [o[0], o[1] + y * r, o[2]] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r * k, rz: r * k })
  tube(s, [ring(-1, 0.05), ring(-0.6, 0.8), ring(0, 1), ring(0.6, 0.8), ring(1, 0.05)], { c: [0.97, 0.98, 1], stuff: STUFF.gloss, segs: 6, caps: false })
}
