import { add, atIn, box, hex, rod, type Sink, turned } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride'
import { clamp, G, TURN, wrap } from '../../../ride/tuning'
import { STUFF, type Actor, type Frame, type Site, type State, type V3 } from '../../../types'
import { onTrack } from '../ball'
import { ACTS, hard, refereeOf } from './acts'
import { beside, ROUTE, yawOf } from './route'

// Four canvases from the stunt lot, and nothing in between. They hang crooked, one to this side and the next to that: each throws him to the next one and over to the side
// on which it hangs low, and he has as long as he flies to put that right. Whoever comes down flat is thrown off.

export const K = ACTS.findIndex((a) => a.id === 'bounce')
export const BOUNCE = 'heap.way.bounce'
const ID = BOUNCE
export const T = { first: 190.6, apart: 7.6, half: 2.7, broad: 3.6, up: 9.4, more: 1.22, sinks: 9, jolt: 0.5, kick: 4.6, tips: 1.6, saves: 11, past: 0.2, keeps: 0.3, turns: 0.6, off: 0.2, flat: 1.45, flops: 0.9, saved: 0.7, carries: 4.6, drifts: 1.5, within: 1.9 }
export const N = 4
const HIGH = 0.12
/** How crooked each hangs: its right side low, in radians. */
const HANGS = [-0.07, 0.2, -0.2, 0.2]
export const centre = (i: number): number => T.first + i * T.apart
const PADS: readonly Frame[] = Array.from({ length: N }, (_, i) => turned(beside(centre(i), 0, HIGH), yawOf(onTrack(ROUTE, centre(i)).go), HANGS[i]))
/** On the canvas next to this, for whoever lies in it. */
export const onCanvas = (d: number, aside: number): V3 => {
  const i = clamp(Math.round((d - T.first) / T.apart), 0, N - 1), f = PADS[i]!
  return add(add(f.o, f.x, clamp(d - centre(i), -1, 1)), f.z, clamp(aside, -0.4, 0.4))
}
/** Half as wide as it is: the first is broad, so that one gets onto it. */
const wideOf = (i: number): number => (i ? T.half : T.broad)

interface Me {
  /** The one he is in or was in last, and since when; how far beside its middle he came down. */
  i: number
  tick: number
  x: number
  z: number
  /** He is down in it. */
  in: boolean
  /** To which side the last one has thrown him over. */
  over: number
  /** How far over he was on this flight; and he has brought himself back upright on it. */
  far: number
  still?: boolean
  /** Which one he is flying to. */
  to?: number
  /** He has come down flat on his side: 1 on his right. It throws him off, and not on. */
  flops: number
  /** Space came up while he was in it, or just before. */
  let: boolean
  was: boolean
  flies: boolean
}
/** How deep the canvas is, `t` ticks after he came down in it. */
const sag = (t: number): number => (t < 0 ? 0 : t < T.sinks ? Math.sin((t / T.sinks) * Math.PI * 0.5) : Math.cos((t - T.sinks) * 0.55) * Math.exp(-(t - T.sinks) * 0.07)) * 0.85
const inPad = (f: Frame, p: V3): [number, number, number] => {
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  return [f.x, f.y, f.z].map((a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) as [number, number, number]
}

const bounce: Actor<Me> = {
  id: ID, at: [18, 32, -42], wakes: 70, seen: 170,
  begin: () => ({ i: -1, tick: -1e4, x: 0, z: 0, in: false, over: 1, far: 0, flops: 0, let: false, was: false, flies: false }),
  step(me, s) {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const jump = s.input.jump
    if (me.was && !jump) me.let = true
    me.was = jump
    if (me.in) {
      if (s.fall || s.held !== ID) return void (me.in = false, s.held === ID && (s.held = null))
      const f = PADS[me.i]!
      const t = s.tick - me.tick
      // He sinks in, and is carried a little further.
      me.x += (r.v * 0.35) / 60
      r.at = add(add(add(f.o, f.x, me.x), f.z, me.z), [0, 1, 0], -sag(t))
      r.turn += (r.v * 0.35) / 60
      // It straightens him before it throws him over to the other side: else one sees him hang to the side of the last one, and it asks for the wrong key.
      if (me.flops) r.lean += (me.flops * T.flat - r.lean) * 0.4
      else r.lean *= 0.72
      if (t < T.sinks) return
      if (!me.flops) return throws(me, s)
      s.held = null
      const ref = refereeOf(s)
      if (ref) ref.lost = me.flops as 1 | -1
      return void Object.assign(me, { in: false, flies: false, far: 0 })
    }
    if (me.flies) {
      if (!r.air || s.fall || s.held) me.flies = false
      else {
        // In the air he does not come upright by himself up here: on he goes to the side to which it has thrown him. As long as the other key is down it brings him back, a little past
        // upright and no farther; and it does not carry him off beside the next one.
        // Once he is upright it is won: whoever had only tapped the right key, and let go of it as he stood straight, had fallen all the same (off the second canvas 52 of 140 taps).
        const against = clamp(-r.shift * me.over * 1.3), own = 4 * r.shift - 9 * r.lean
        if (against > 0.2 || me.far > 0.25) me.still ||= r.lean * me.over <= 0.03
        if (!me.still) r.leanV += (against * T.saves * (-T.past * me.over - r.lean) + (1 - against) * r.lean * T.tips * (1 + Math.max(0, r.shift * me.over)) - own - against * 4 * r.leanV) / 60
        // And one sees what a key does: it carries him across. Nobody could tell whether A did anything up there (a stranger, 2026-12-31). But never past the canvas he is flying to, by the straight line
        // from the last one to it: by the road, which bends under him, the very key that saves him had carried him off beside it.
        const [a, b] = [beside(centre(me.i)), beside(centre(me.to ?? me.i + 1))], way = Math.atan2(a[2] - b[2], b[0] - a[0])
        const z = (r.at[0] - b[0]) * Math.sin(way) + (r.at[2] - b[2]) * Math.cos(way), goes = r.shift * T.carries + (me.still ? 0 : me.over * T.drifts * (1 - against))
        const drifts = r.v * Math.sin(wrap(way - r.yaw))
        r.yaw += (r.shift * TURN.air) / 60
        r.side += (clamp(goes, (-T.within - z) * 3, (T.within - z) * 3) - drifts - r.side) * 0.16
      }
      me.far = Math.max(me.far, Math.abs(r.lean))
      // Farther than flat he does not go: head down he hung through the canvas. And whoever cannot fall (games/bigCheese/odd.ts) not so far.
      const most = s.odd?.sure ? 0.6 : T.flat
      if (Math.abs(r.lean) > most) [r.lean, r.leanV] = [Math.sign(r.lean) * most, 0]
    }
    if (s.fall || s.held || r.vy > 1.5) return
    const i = PADS.findIndex((f, j) => {
      const [x, y, z] = inPad(f, r.at)
      return Math.abs(x) < T.half + 0.1 && Math.abs(z) < wideOf(j) + 0.15 && y < 0.12 && y > -1
    })
    if (i < 0) return
    const [x, , z] = inPad(PADS[i]!, r.at)
    Object.assign(me, { i, tick: s.tick, x, z, in: true, flops: Math.abs(r.lean) > T.flops ? Math.sign(r.lean) : 0 })
    if (me.far > T.saved && Math.abs(r.lean) < 0.4) say(s, 'save', 3, r.at, clamp(me.far / T.flat))
    me.let &&= !!r.late && s.tick - r.late.tick < 14
    Object.assign(r, { vy: 0, air: 0, side: 0, crouch: 0, wait: null, late: null })
    s.held = ID
    say(s, me.flops ? 'canvas' : 'trampoline', 2, r.at, 0.7)
  },
  draw(me, sink, s) { PADS.forEach((f, i) => pad(sink, f, i === me.i ? sag(s.tick - me.tick) : 0, me.x, me.z, i)) },
}

const kicks = ({ i, z }: Me): number => (HANGS[i]! / 0.2) * T.kick + z * T.jolt
/** To which side it has thrown him over, or is about to: in the canvas he still hangs over to the side of the last one, and there a stranger had pressed the wrong key (2026-12-31). 0: he is upright. */
export function leansTo(s: State): number {
  const me = bounceOf(s)
  return !me ? 0 : me.in ? Math.sign(kicks(me)) : me.flies && !me.still ? me.over : 0
}

/** To the next one, or to where the road goes on. */
function throws(me: Me, s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const f = PADS[me.i]!
  const back = Math.cos(wrap(r.yaw - Math.atan2(-f.x[2], f.x[0]))) < 0
  const high = me.let || s.input.jump
  const up = T.up * (high ? T.more : 1)
  const next = me.i + (back ? -1 : 1)
  const to = beside(centre(next), 0, HIGH)
  const rise = to[1] - r.at[1]
  const time = (up + Math.sqrt(Math.max(1, up * up - 2 * G * rise))) / G
  const far = Math.hypot(to[0] - r.at[0], to[2] - r.at[2])
  s.held = null
  const kick = kicks(me) * (back ? -1 : 1) * (hard(s, K) / 1.2)
  me.over = Math.sign(kick) || 1
  Object.assign(r, { vy: up, air: 14, v: far / time, side: 0, crouch: 0, help: 0, soft: undefined,
    lean: r.lean * T.keeps, leanV: kick })
  // It helps him round the bend, but not all the way.
  const there = Math.atan2(r.at[2] - to[2], to[0] - r.at[0])
  r.yaw = there + clamp(wrap(r.yaw - there) * (1 - T.turns), -T.off, T.off)
  Object.assign(me, { in: false, let: false, flies: true, far: 0, still: false, to: next })
  say(s, 'boing', high ? 4 : 3, r.at, high ? 0.95 : 0.6, ID)
}

const blue = hex(0x2f7be0), deep = hex(0x2563bd), red = hex(0xef273a), white = hex(0xfff5d7), ink = hex(0x302035)
function pad(s: Sink, f: Frame, dip: number, x0: number, z0: number, i: number): void {
  const n = 6, R = T.half, W = wideOf(i)
  const y = (x: number, z: number): number => -dip * Math.max(0, 1 - (x / R) ** 2) * Math.max(0, 1 - (z / W) ** 2) * (0.45 + 0.55 * Math.exp(-((x - x0) ** 2 + (z - z0) ** 2) / 1.8)) - 0.03
  const at = (a: number, b: number): V3 => { const [x, z] = [(a / n) * 2 * R - R, (b / n) * 2 * W - W]; return atIn(f, [x, y(x, z), z]) }
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const mid = a > 1 && a < 4 && b > 1 && b < 4
    s.quad(at(a, b), at(a, b + 1), at(a + 1, b + 1), at(a + 1, b), f.y, mid ? deep : blue, STUFF.cloth)
    const low = (p: V3): V3 => add(p, f.y, -0.06)
    s.quad(low(at(a, b)), low(at(a + 1, b)), low(at(a + 1, b + 1)),
      low(at(a, b + 1)), [-f.y[0], -f.y[1], -f.y[2]], deep, STUFF.cloth)
  }
  for (const k of [-1, 1]) {
    box(s, { ...f, o: atIn(f, [0, 0, k * (W + 0.12)]) }, [R + 0.3, 0.14, 0.2], i % 2 ? white : red, STUFF.cloth)
    box(s, { ...f, o: atIn(f, [k * (R + 0.12), 0, 0]) }, [0.2, 0.13, W + 0.3], i % 2 ? red : white, STUFF.cloth)
    for (const x of [-1, 1]) rod(s, atIn(f, [x * R, 0, k * W]),
      atIn(f, [x * (R + 0.2), -5, k * (W + 0.4)]), 0.13, ink, STUFF.metal, 6)
  }
}
export const canvases = (site: Site): void => site.actor(bounce)
export const bounceOf = (s: State): Me | undefined => s.cast[ID] as Me | undefined
