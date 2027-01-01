import { add, along, box, ball, cross, stamp, dice, mul, sub, tube, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, mix, rise } from '../../../land/noise'
import { gentle } from '../../../ride/flow'
import { say } from '../../../ride/moments'
import { lineOf, onLine } from '../../../ride/rails'
import { wrap } from '../../../ride/tuning'
import type { Body, Many, Prop, Rail, Site, State, Wheel, World } from '../../../types'
import { littleBell, bellsOf, TWELVE } from '../../bells'
import { rang, wireFree } from '../../now'
import { ALP } from '../../stuff'
import { NEEDLE, TIED } from './needle'
import { beam, TIMBER } from './timber'

// The little cableway by which they send the milk down: a deck of planks over the edge, a frame of beams, an iron wheel, a crate on two rollers, a lever; and a wire that goes out over the clouds until one does not see it any more.

/** From the end of the path outwards: which way the wire goes, seen from above. */
const TO = unit([NEEDLE.x - 256, 0, NEEDLE.z + 246]) as V3, RIGHT: V3 = [-TO[2], 0, TO[0]]
/** For whoever looks at all of it (eyes.ts): a point so many metres out from where the deck begins, to its right, and over it. */
export const byTheDeck = (d: number, side: number, up: number): V3 => on(d, side, DECK.y + up)
/** Where the deck begins, how high it lies, how long and how wide it is. */
const DECK = { x: 260.2, z: -244.2, y: 92.3, long: 13, wide: 4.6 } as const
const on = (d: number, side: number, y: number): V3 => [DECK.x + TO[0] * d + RIGHT[0] * side, y, DECK.z + TO[2] * d + RIGHT[2] * side]
/** The wire: from the outer end of the deck to the sill before the chapel, and how far it hangs through in its middle. */
const A = on(DECK.long - 1.2, 0, DECK.y + 0.12), B: V3 = [NEEDLE.x - TO[0] * 8.6, NEEDLE.y + 0.5, NEEDLE.z - TO[2] * 8.6], SAG = 4.4
export const WIRE_LONG = Math.hypot(B[0] - A[0], B[2] - A[2])
const hangs = (u: number, by = SAG): V3 => [mix(A[0], B[0], u), mix(A[1], B[1], u) - by * 4 * u * (1 - u), mix(A[2], B[2], u)]
export const WIRE: Rail = { id: 'rocks.wire', kind: 'wire', points: Array.from({ length: 15 }, (_, i) => hangs(i / 14)), reach: 2.3, keen: 0.32, both: true, floor: 'metal' }

const OLD: RGB = [0.52, 0.49, 0.44], IRON: RGB = [0.17, 0.15, 0.14]
const nail = (s: Sink, p: V3, n: V3): void => ball(s, { o: p, x: unit(cross(n, [0.3, 1, 0.2])), y: n, z: unit(cross(unit(cross(n, [0.3, 1, 0.2])), n)) }, [0.09, 0.05, 0.09], IRON, ALP.iron, 6, 0, 0.5)
/** An iron wheel with a groove round it: its axle along `f.z`. */
function wheel(s: Sink, f: Frame, r: number, turn: number, spokes = 6): void {
  const ring = (d: number, k: number): { o: V3; x: V3; z: V3; rx: number; rz: number } => ({ o: add(f.o, f.z, d), x: f.x, z: f.y, rx: k, rz: k })
  tube(s, [ring(-0.24, r * 0.9), ring(-0.3, r), ring(-0.2, r * 1.03), ring(-0.05, r * 0.93), ring(0.05, r * 0.93), ring(0.2, r * 1.03), ring(0.3, r), ring(0.24, r * 0.9), ring(-0.24, r * 0.9)], { c: IRON, stuff: ALP.iron, segs: 36, caps: false })
  for (let i = 0; i < spokes; i++) {
    const a = turn + (i / spokes) * Math.PI * 2, d = add(mul(f.x, Math.cos(a)), f.y, Math.sin(a))
    tube(s, along([f.o, add(f.o, d, r * 0.5), add(f.o, d, r * 0.93)], (u) => 0.13 + 0.05 * Math.abs(u - 0.5)), { c: IRON, stuff: ALP.iron, segs: 7, caps: false })
  }
  tube(s, [ring(-0.55, 0.2), ring(-0.5, 0.36), ring(0.5, 0.36), ring(0.55, 0.2)], { c: [0.25, 0.22, 0.2], stuff: ALP.iron, segs: 12 })
}
const PULLEY: Prop = { id: 'pulley', seen: 260, draw: (s) => wheel(s, WORLD, 0.8, 0, 4) }, WINCH: Prop = { id: 'winch', seen: 400, draw: (s) => wheel(s, WORLD, 2.7, 0) }
/** How high the posts are, and how far to either side. */
const FRAME = { d: 9.8, side: 5.6, high: 15.6 } as const

export function* station(site: Site): Generator<void> {
  // The deck: planks across on two long beams, and out over the edge on two props.
  site.draw((s) => {
    for (let i = 0; i * 2.35 < DECK.long; i++) {
      const d = 1.1 + i * 2.35, k = dice(i + 40), f = turned(on(d, 0.25 * (k - 0.5), DECK.y - 0.22 + 0.05 * (dice(i + 60) - 0.5)), Math.atan2(-RIGHT[2], RIGHT[0]) + 0.02 * (k - 0.5), 0, 0.008 * (dice(i + 50) - 0.5)), c = 0.86 + 0.25 * dice(i + 41)
      box(s, f, [DECK.wide + 0.5 * k, 0.21, 1.1], [OLD[0] * c, OLD[1] * c, OLD[2] * c], ALP.board)
      for (const side of [-3.6, 3.6]) for (const q of [-0.5, 0.5]) nail(s, add(add(add(f.o, f.x, side), f.z, q), f.y, 0.21), f.y)
    }
  }, { solid: true, floor: 'wood', seen: 700 })
  yield
  const timber = (s: Sink): void => {
    for (const k of [-1, 1]) {
      beam(s, on(-0.6, k * 3.4, DECK.y - 1.2), on(DECK.long + 0.6, k * 3.4, DECK.y - 1.2), 1.5, 1.5, 3 + k)
      // Down to where the rock still holds something.
      const foot = on(3.4, k * 4.4, 0), y = site.land(foot[0], foot[2])
      beam(s, [foot[0], (Number.isFinite(y) ? y : 80) - 2, foot[2]], on(DECK.long - 1.5, k * 3.6, DECK.y - 1.6), 1.6, 1.6, 7 + k)
    }
    // The frame: two posts, a beam over them, and what holds them.
    for (const k of [-1, 1]) {
      const p = on(FRAME.d, k * FRAME.side, 0), y = site.land(p[0], p[2])
      beam(s, [p[0], (Number.isFinite(y) ? Math.min(y, DECK.y - 6) : 78), p[2]], on(FRAME.d, k * FRAME.side, DECK.y + FRAME.high + 1.2), 2.2, 2.2, 11 + k, TIMBER, TO)
      beam(s, on(FRAME.d, k * FRAME.side, DECK.y + FRAME.high - 5.2), on(FRAME.d, k * 1.4, DECK.y + FRAME.high - 0.6), 1.2, 1.2, 15 + k, TIMBER, TO)
      const back = on(-1.5, k * (FRAME.side + 0.6), 0)
      beam(s, [back[0], site.land(back[0], back[2]) - 1, back[2]], on(FRAME.d - 0.6, k * FRAME.side, DECK.y + FRAME.high - 3), 1.5, 1.5, 19 + k)
    }
    beam(s, on(FRAME.d, -FRAME.side - 2.2, DECK.y + FRAME.high), on(FRAME.d, FRAME.side + 2.2, DECK.y + FRAME.high), 2.2, 2.4, 23)
  }
  site.draw(timber, { seen: 900 })
  site.draw(timber, { solid: 'only', floor: 'wood', airy: true })
  // Along the edges a beam lies, so that nothing rolls off; and at its end two more lead to where the wire begins.
  const kerbs = (s: Sink): void => {
    for (const k of [-1, 1]) {
      beam(s, on(0.4, k * 4.3, DECK.y + 0.3), on(9.4, k * 4.3, DECK.y + 0.33), 0.75, 0.8, 61 + k)
      beam(s, on(9.1, k * 4.4, DECK.y + 0.34), on(DECK.long - 0.3, k * 1.55, DECK.y + 0.32), 0.75, 0.8, 64 + k)
    }
  }
  site.draw(kerbs, { seen: 500 })
  site.draw(kerbs, { solid: 'only', floor: 'wood' })
  yield
  // Two stones and a ramp of three boards up to it.
  site.draw((s) => {
    for (const [i, side] of [-2.7, 0, 2.7].entries()) {
      const a = on(-6.6 - 0.6 * dice(i + 70), side, 0), b = on(0.7, side, DECK.y - 0.02), g: V3 = [a[0], site.land(a[0], a[2]) + 0.05, a[2]], x = unit(sub(b, g)), z = unit(cross(x, [0, 1, 0])), y = cross(z, x), l = Math.hypot(...sub(b, g)) / 2
      box(s, { o: add(add(g, x, l), y, -0.2), x, y, z }, [l + 0.3, 0.2, 1.28], mul(OLD, 0.95 + 0.12 * dice(i + 80)) as unknown as RGB, ALP.board)
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  site.way({ id: 'deck', points: [on(-6.4, 0, DECK.y - 0.7), on(-3, 0, DECK.y - 0.35), on(0.7, 0, DECK.y), on(DECK.long - 1.4, 0, DECK.y)], pull: 4.4 })
  site.rail(WIRE)
  yield
  wire(site)
}

/** `free`: the tick at which the crate has begun to go up, 0: it stands before the wire. `shakes`: he has run against it. `gust`: when the next one comes, and from which side. */
export interface WireMe { free: number; shake: number; shakeV: number; gust: { at: number; side: number; hard: number }; /** He has gone over and hangs by his tail: since when, where on the wire, to which side, which way he went. */ tail: { tick: number; along: number; side: number; back: boolean } | null; /** Once on each way over. */ used: boolean; tick: number; /** Since when he has been near the door, 0: he is not; and when the dull ones have rattled last. */ near?: number; rattled?: number }
/** Seconds it takes to hoist the crate out of the way, and how high; a gust says so with a sound so many ticks before, and lasts so many. */
const HOISTS = 6, HIGH = 6.8, WARNS = 85, BLOWS = 110
const lifted = (me: WireMe, tick: number): number => (me.free ? HIGH * rise(0, 1, (tick - me.free) / 60 / HOISTS) : 0)

function wire(site: Site): void {
  site.actor<WireMe>({
    id: 'rocks.cable', at: [A[0], A[1], A[2]], wakes: 420, seen: 1200, stops: true,
    begin: (roll) => ({ free: 0, shake: 0, shakeV: 0, gust: { at: 600 + Math.floor(roll() * 300), side: 1, hard: 1 }, tail: null, used: false, tick: 0 }),
    step(me, s, w) {
      me.tick = s.tick
      doorbells(me, s, w)
      if (!me.free && wireFree(s)) { me.free = s.tick; say(s, 'knock', 2, A, 0.8, 'wood') }
      me.shakeV += (-60 * me.shake - 2.2 * me.shakeV) / 60
      me.shake += me.shakeV / 60
      const r = s.ride, there = s.rail?.id === WIRE.id
      if (r.kind !== 'wheel') return
      if (me.tail) return hangsOn(me, s, r)
      if (!there) {
        me.gust.at = Math.max(me.gust.at, s.tick + 260)
        const falls = s.moments.find((m) => m.kind === 'off' && m.what === WIRE.id && m.tick === s.tick)
        if (falls && s.fall && !me.used) {
          const l = lineOf(WIRE), d = sub(falls.at, l.at.slice(0, 3) as unknown as V3), along_ = clamp(Math.hypot(d[0], d[2]) / WIRE_LONG) * l.long
          me.tail = { tick: s.tick, along: along_, side: Math.sign(r.lean) || 1, back: Math.cos(r.yaw) * TO[0] - Math.sin(r.yaw) * TO[2] < 0 }
          me.used = true
          s.fall = null
          s.held = 'rocks.tail'
          say(s, 'topples', 2, falls.at, 1)
          return
        }
        if (!s.fall && !r.air) me.used = false
        return leads(s, r, me)
      }
      // Uphill on the way back he leans into it.
      if (s.input.drive > 0 && s.rail!.v > 0 && s.rail!.v < 3.4) s.rail!.v += 2.2 / 60
      // A gust says that it comes, and he who leans into it feels nothing but wind.
      const { gust } = me, t = s.tick - gust.at
      if (t === -WARNS) say(s, 'gust', 1, add(r.at, RIGHT, -9 * gust.side), 0.7)
      if (t >= 0 && t < BLOWS) r.leanV += gust.side * gust.hard * (gentle(s) ? 1.5 : 2.5) * Math.sin((t / BLOWS) * Math.PI) / 60
      if (t > BLOWS) me.gust = { at: s.tick + 300 + ((s.tick * 7919) % 240), side: (s.tick * 31) % 2 ? 1 : -1, hard: 0.8 + ((s.tick * 13) % 50) / 100 }
    },
    draw(me, sink, s, shot) {
      const u = s.rail?.id === WIRE.id ? s.rail.along / lineOf(WIRE).long : -1, t = s.tick / 60
      wires(sink, u, t, shot.at)
      ropes(sink, crateFrame(me, s.tick))
      hooks(me, sink, s, shot.at)
      if (me.tail) {
        // His tail, twice round the wire and down to him.
        const o = onLine(lineOf(WIRE), me.tail.along + (me.tail.back ? 0.5 : -0.5)).at, { up } = s.ride as Wheel, side = unit(cross(up, TO)), hold = Array.from({ length: 22 }, (_, i): V3 => { const a = i * 0.62; return i < 18 ? add(add(add(o, TO, (i - 9) * 0.035), up, 0.24 * Math.cos(a)), side, 0.24 * Math.sin(a)) : add(add(o, up, (i - 17) * 0.55), side, 0.55 + 0.1 * (i - 17)) })
        tube(sink, along(hold, (u) => 0.085 + 0.03 * u, TO), { c: [0.86, 0.5, 0.42], stuff: ALP.skin, segs: 7 })
      }
    },
    // The crate; a pulley under the beam, and at the right post the iron wheel with which one winds.
    copies(me): Many[] {
      const turn = lifted(me, me.tick) * 1.1, at = (prop: Prop, f: Frame): Many => ({ prop, n: 1, at: Float32Array.from([...f.o, ...f.x, ...f.y, ...f.z]) }), turning = (o: V3, a: number): Frame => ({ o, x: add(mul(TO, Math.cos(a)), [0, 1, 0], Math.sin(a)), y: add(mul(TO, -Math.sin(a)), [0, 1, 0], Math.cos(a)), z: RIGHT })
      return [at(CRATE, crateFrame(me, me.tick)), at(PULLEY, turning(on(FRAME.d, 0, DECK.y + FRAME.high - 1.9), turn)), at(WINCH, turning(on(FRAME.d - 0.2, FRAME.side + 1.9, DECK.y + 4.4), 0.3 + turn * 0.6))]
    },
    // Up under the beam it is in nobody's way.
    body: (me): Body[] => { if (me.free) return []; const f = crateFrame(me, 0); return [{ shape: 'box', f: { ...f, o: add(f.o, f.y, 2.9) }, half: [3.1, 2.9, 2.7], floor: 'wood' }] },
    hit(me, _i, hard, s) { if (hard < 1 || Math.abs(me.shakeV) > 0.4) return; me.shakeV += Math.min(2.6, hard * 0.5); rattles(me, s); say(s, 'knock', 1, on(8, 0, DECK.y + 3), clamp(hard / 8, 0.2, 1), 'wood') },
  })
}
/** Seconds: he goes round under it, hangs there and thinks, and swings himself up again on the other side. */
const TAIL = { down: 0.55, hangs: 1.5, up: 0.7 } as const
/** How far round the wire he is, in radians: 0 on top of it. */
function roundIt(me: WireMe, tick: number): number {
  const t = (tick - me.tail!.tick) / 60, { down, hangs, up } = TAIL
  if (t < down) return mix(0.95, Math.PI * 1.06, rise(0, 1, t / down) ** 0.8)
  if (t < down + hangs) return Math.PI + 0.32 * Math.exp(-(t - down) * 1.1) * Math.cos((t - down) * 5.2)
  return mix(Math.PI + 0.32 * Math.exp(-hangs * 1.1) * Math.cos(hangs * 5.2), Math.PI * 2, rise(0, 1, (t - down - hangs) / up))
}
function hangsOn(me: WireMe, s: State, r: Wheel): void {
  const { along: at, side, back, tick } = me.tail!, l = lineOf(WIRE), p = onLine(l, at), a = roundIt(me, s.tick), right = back ? -side : side
  r.at = p.at
  r.up = unit(add(mul(p.up, Math.cos(a)), RIGHT, Math.sin(a) * right))
  r.yaw = back ? Math.atan2(p.go[2], -p.go[0]) : Math.atan2(-p.go[2], p.go[0])
  Object.assign(r, { v: 0, vy: 0, side: 0, lean: 0, leanV: 0, danger: 0, air: 0, trouble: 0 })
  if ((s.tick - tick) / 60 < TAIL.down + TAIL.hangs + TAIL.up) return
  me.tail = null
  s.held = null
  r.up = [0, 1, 0]
  s.rail = { id: WIRE.id, along: at, v: 0, back, since: s.tick, off: [0, 0, 0] }
  say(s, 'save', 4, r.at, 1, 'tail')
}
/** Over the planks hands off he comes to where the wire begins, at a walk. */
function leads(s: State, r: Wheel, me: WireMe): void {
  if (Math.hypot(r.at[0] - NEEDLE.x, r.at[2] - NEEDLE.z) < 11 && r.at[1] > NEEDLE.y - 2 && !r.air) {
    if (r.v > 2.6) r.v += (2.6 - r.v) * 0.08
    const to = Math.cos(r.yaw) * TO[0] - Math.sin(r.yaw) * TO[2] > 0 ? [NEEDLE.x - TO[0] * 1.6, NEEDLE.z - TO[2] * 1.6] : [B[0], B[2]], want = wrap(Math.atan2(r.at[2] - to[1]!, to[0]! - r.at[0]) - r.yaw)
    if (Math.abs(s.input.lean) < 0.1 && r.v > 0.4 && Math.abs(want) < 1.4 && Math.hypot(r.at[0] - to[0]!, r.at[2] - to[1]!) > 1.5) r.yaw += clamp(want * 0.1, -0.03, 0.03)
    return
  }
  const d = (r.at[0] - DECK.x) * TO[0] + (r.at[2] - DECK.z) * TO[2], side = (r.at[0] - DECK.x) * RIGHT[0] + (r.at[2] - DECK.z) * RIGHT[2], going = Math.cos(r.yaw) * TO[0] - Math.sin(r.yaw) * TO[2]
  // Before the door he stands for as long as somebody holds W, and looks at it (ride/onward.ts).
  if (!me.free && d > 2.2 && d < 6.4 && Math.abs(side) < 3.4 && Math.abs(r.at[1] - DECK.y) < 2 && going > 0.25 && !r.air && r.v < 2.5 && s.input.drive > 0) r.stop = s.tick
  if (d < -11 || d > DECK.long || Math.abs(side) > 9 || Math.abs(r.at[1] - DECK.y) > 3 || going < 0.25 || r.air || r.v < 0.5) return
  const most = d > 2 ? 3.6 : 5.4
  if (r.v > most) r.v += (most - r.v) * 0.07
  // Before the crate he pulls up and stands there with his paws on it, for as long as somebody holds W.
  if (!me.free && d > 2.6 && Math.abs(side) < 3.4) {
    r.v *= 0.82
    r.stuck = 0
    r.stop = s.tick
    r.help = Math.max(r.help, 4)
    if (s.input.drive > 0 && s.tick % 80 === 0) { me.shakeV += 0.9; rattles(me, s); say(s, 'knock', 1, on(6, 0, DECK.y + 2), 0.35, 'wood') }
    if (s.input.lean) return
  }
  if (Math.abs(s.input.lean) > 0.1) return
  const to = on(Math.min(DECK.long - 1, Math.max(d + 4.5, -4)), 0, 0), want = wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw)
  r.yaw += clamp(want * 0.1, -0.03, 0.03) * clamp(r.v / 2)
}
/** The two ropes: as thin as they are, but never thinner than one can see; he presses the lower one down where he is. */
function wires(sink: Sink, u: number, t: number, eye: V3): void {
  const N = 56, low: V3[] = [], high: V3[] = [], ends = on(FRAME.d, 0, DECK.y + FRAME.high - 1.7)
  // Under his weight it runs straight down to him from both its ends, and where he is it is where he rolls: it had hung a metre under his wheel (2027-01-01). Near its ends it hangs as it does by itself.
  const his = u < 0 ? null : hangs(u), taut = his ? 0.9 * rise(0, 0.14, Math.min(u, 1 - u)) : 0
  const height = (v: number, y: number): number => (his ? mix(y, v < u ? mix(A[1], his[1], v / u) : mix(B[1], his[1], (1 - v) / (1 - u || 1)), taut) : y)
  for (let i = 0; i <= N; i++) {
    const v = i / N, p = hangs(v), sway = 0.16 * Math.sin(Math.PI * v) * Math.sin(t * 1.7 + v * 5)
    low.push(add([p[0], height(v, p[1]) - 0.1, p[2]], RIGHT, sway * 0.5))
    high.push(add([mix(ends[0], B[0] + 2 * TO[0], v), mix(ends[1], B[1] + 7.5, v) - 3 * 4 * v * (1 - v) + 0.1 * Math.sin(t * 2.3 + v * 9), mix(ends[2], B[2] + 2 * TO[2], v)], RIGHT, sway))
  }
  const far = (p: V3): number => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])
  tube(sink, along(low, () => 1, RIGHT).map((r) => ({ ...r, rx: Math.max(0.12, far(r.o) * 0.0017), rz: Math.max(0.12, far(r.o) * 0.0017) })), { c: [0.86, 0.82, 0.74], stuff: ALP.tin, segs: 7 })
  tube(sink, along(high, () => 1, RIGHT).map((r) => ({ ...r, rx: Math.max(0.07, far(r.o) * 0.0013), rz: Math.max(0.07, far(r.o) * 0.0013) })), { c: [0.8, 0.76, 0.68], stuff: ALP.tin, segs: 5 })
}
function crateFrame(me: WireMe, tick: number): Frame {
  const up = lifted(me, tick), free = clamp(up), swing = me.shake * (0.35 + 0.65 * free) + 0.035 * free * Math.sin(tick / 37), y = unit(add(add([0, 1, 0], RIGHT, swing), TO, 0.02 * free * Math.sin(tick / 51) + me.shake * 0.4)), x = unit(cross(y, RIGHT)), top = on(8.3, 0, DECK.y + up + 9)
  return { o: add(top, y, -9), x, y, z: unit(cross(x, y)) }
}
/** An open box of boards that has seen more milk than rain, on four irons, and over them the two rollers on which it goes over; it hangs from the pulley under the beam. */
const CRATE: Prop = { id: 'crate', seen: 900, plain: 300, draw(sink) {
  const f = WORLD, p = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z)
  for (const x of [-1, 1]) {
    wheel(sink, { ...f, o: p(x * 1.3, 7.7, 0) }, 0.6, x, 4)
    for (const z of [-1, 1]) tube(sink, along([p(x * 1.3, 7.7, z * 0.45), p(x * 1.5, 6.9, z * 0.9), p(x * 2.7, 5.6, z * 2.5), p(x * 2.7, 0.3, z * 2.5)], () => 0.11), { c: IRON, stuff: ALP.iron, segs: 6 })
  }
  tube(sink, along([p(-1.6, 8.5, 0), p(0, 8.75, 0), p(1.6, 8.5, 0)], () => 0.15), { c: IRON, stuff: ALP.iron, segs: 7 })
  for (const z of [-2.65, 2.65]) for (let i = 0; i < 3; i++) box(sink, { ...f, o: p(0, 1.15 + i * 1.75, z) }, [3.1, 0.78, 0.15], mul(OLD, 0.9 + 0.2 * dice(i + z)) as unknown as RGB, ALP.board)
  for (const x of [-2.95, 2.95]) for (let i = 0; i < 3; i++) box(sink, { ...f, o: p(x, 1.15 + i * 1.75, 0) }, [0.15, 0.78, 2.5], mul(OLD, 0.85 + 0.2 * dice(i + x)) as unknown as RGB, ALP.board)
  box(sink, { ...f, o: p(0, 0.22, 0) }, [3, 0.16, 2.6], OLD, ALP.board)
  // A can is always in it.
  tube(sink, ([[0.4, 1.5], [4.6, 1.5], [5.4, 0.85], [6.2, 0.85], [6.3, 1.05], [6.6, 1.05], [6.7, 0.4]] as const).map(([y, r]) => ({ o: p(-0.8, y, 0.3), x: f.x, z: f.z, rx: r, rz: r })), { c: [0.6, 0.62, 0.64], stuff: ALP.tin, segs: 20 })
} }
/** On its door hang twelve small bells on twelve hooks, two rows of six: as he comes near, as many of them swing and shine as he has rung, and the others hang there dull and do not move; and when he bumps against it, it is the dull ones that rattle (the lead, 2027-01-01: the crate was shut and did not say so). So high
 * they are, in metres; so far before the boards they hang; and so near he has to be. */
const SMALL = 0.66, OUT = 0.24, NEAR = 21
const hook = (i: number): V3 => [-3.1 - OUT, i < 6 ? 5.12 : 3.38, ((i % 6) - 2.5) * 0.83 + (i < 6 ? 0 : 0.1)]
function doorbells(me: WireMe, s: State, w: World): void {
  const r = s.ride, near = Math.hypot(r.at[0] - A[0], r.at[2] - A[2]) < NEAR && Math.abs(r.at[1] - DECK.y) < 6
  if (!near) return void (me.near = 0)
  me.near ||= s.tick
  // Those he has rung say so, one after the other, very softly.
  const t = s.tick - me.near - 20, i = t / 9
  if (t < 0 || t % 9 || i >= 12) return
  const b = bellsOf(w).find((a) => a.bell.id === TWELVE[i])?.bell
  if (b && rang(s, b.id)) say(s, 'bell-small', 1, on(5, 0, DECK.y + 4), b.note, b.id)
}
const rattles = (me: WireMe, s: State): void => { if (TWELVE.some((id) => !rang(s, id))) { me.rattled = s.tick; say(s, 'bells-rattle', 1, on(5, 0, DECK.y + 4), 0.8) } }
function hooks(me: WireMe, sink: Sink, s: State, eye: V3): void {
  const f = crateFrame(me, s.tick)
  if (Math.hypot(f.o[0] - eye[0], f.o[2] - eye[2]) > 90) return
  const near = me.near ? clamp((s.tick - me.near) / 40) : 0, shaken = me.rattled ? Math.exp(-(s.tick - me.rattled) / 26) : 0, t = s.tick / 60
  TWELVE.forEach((id, i) => {
    const q = hook(i), had = rang(s, id), o = add(add(add(f.o, f.x, q[0]), f.y, q[1]), f.z, q[2]), wall = add(o, f.x, OUT + 0.05)
    tube(sink, along([add(wall, f.y, 0.1), add(o, f.y, 0.12), add(o, f.y, 0.02), add(add(o, f.x, -0.1), f.y, 0.08)], () => 0.035), { c: IRON, stuff: ALP.iron, segs: 5 })
    // They swing along the door, each a little late after the one before.
    const a = had ? near * 0.42 * Math.sin(t * 5.2 - i * 0.55) : shaken * 0.5 * Math.sin(s.tick * 1.9 + i * 2.3), c = Math.cos(a), n = Math.sin(a), y = add(mul(f.y, c), f.z, n), z = add(mul(f.z, c), f.y, -n)
    stamp(sink, littleBell(!had), { o, x: f.x, y, z }, SMALL)
    if (!had || !near) return
    // And the sun runs over them.
    const k = Math.max(0, Math.sin(t * 2.6 - i * 0.9)) ** 14 * near * (1 - 0.7 * (s.night ?? 0))
    if (k < 0.04) return
    const m = add(add(o, y, -0.45 * SMALL), f.x, -0.42 * SMALL - 0.06), to = unit(sub(eye, m)), right = unit(cross([0, 1, 0], to)), up = cross(to, right), point = (j: number): V3 => { const b = (j * Math.PI) / 4, l = (j % 2 ? 0.05 : j % 4 ? 0.3 : 0.46) * k; return add(add(m, right, Math.sin(b) * l), up, Math.cos(b) * l) }
    for (let j = 0; j < 8; j++) sink.quad(m, point(j + 1), point(j), m, to, [3.2, 2.9, 2.2], ALP.glow)
  })
}
/** The rope from the crate over the pulley and down to the wheel with which one winds. */
function ropes(sink: Sink, f: Frame): void {
  const hook = add(f.o, f.y, 8.7), over = on(FRAME.d, 0.8, DECK.y + FRAME.high - 1.9)
  tube(sink, along([hook, add(hook, sub(over, hook), 0.5), over], () => 0.1), { c: [0.6, 0.53, 0.42], stuff: ALP.rope, segs: 6 })
  const winch = on(FRAME.d - 0.2, FRAME.side + 1.9, DECK.y + 4.4)
  tube(sink, along([on(FRAME.d, -0.8, DECK.y + FRAME.high - 1.9), on(FRAME.d, 2.6, DECK.y + FRAME.high - 1.6), on(FRAME.d, FRAME.side + 1.9, DECK.y + FRAME.high - 2.2), winch], () => 0.1), { c: [0.6, 0.53, 0.42], stuff: ALP.rope, segs: 6 })
}
