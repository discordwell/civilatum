import { atIn, cross, hex, mix3, Sink, stamp, tube, type Frame } from '../../../../deadwatch/ending/mesh'
import { mouths } from '../../../isle/mouth'
import { say } from '../../../ride'
import { delight, poise } from '../../../ride/body'
import { throwHim } from '../../../ride/fling'
import { hills } from '../../../land/noise'
import type { Actor, Eye, Prop, RGB, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { lid, skin } from '../yard/form'
import { ACROSS, add, along, BOARD, clamp, dot, FLIES, GREAT, mul, PIVOT, ROPE, sub, swingAt, unit, type V3 } from './plan'
import { shake } from './shaken'
import { rings } from './wood'

// The swing on the great limb. He rolls onto the board and it goes: out over the bank, over the valley, into the sun; and back up into the leaves. W drives it on as it goes out, leaning with it does a little, and S brings it to rest and him back to where he got on; whoever holds nothing but
// W has it at its highest the second time. Space, and he flies from wherever he is just then; and at the very top it throws him.

export const SWING = 'tree.swing'
/** How it goes: a clock's weight. Seconds there and back, a little slower than a rope of forty metres would be for a mouse and a little quicker than it would be here. */
const PERIOD = 8.8, PULL = ROPE * (2 * Math.PI / PERIOD) ** 2
const RAD = Math.PI / 180
const T = {
  /** Metres from the board at which it has him, and the ticks in which he gets onto it. */
  near: 3.4, gets: 22,
  /** What rolling onto it is worth, in metres a second; and how hard W, S and a lean drive it. */
  push: 9.5, drives: 6.3, leans: 1.9,
  /** It goes no higher than that, and there it throws him; and from this angle on he flies best. */
  top: 68 * RAD, throws: 47 * RAD,
  /** How it comes to rest: with him, without, and when he holds S. */
  drag: 0.02, rests: 0.62, stops: 1.15,
  /** Ticks after which it will have him again. */
  again: 150,
}
export interface SwingMe {
  /** How far out it hangs, in radians, forward above 0; and how fast that changes. */
  a: number
  v: number
  /** The tick at which he got on, 0: nobody is on it; and from where. */
  since: number
  from: V3
  /** How high it has been, this time; how often it has come to an end; when he left it. */
  high: number
  ends: number
  left: number
  /** Space was pressed before he stood on it. */
  jumps: boolean
  /** The board turns a little on its ropes. */
  tilt: number
  tiltV: number
}
const swingOf = (s: State): SwingMe | undefined => s.cast[SWING] as SwingMe | undefined

/** The board as it hangs now: x the way it flies, y along the ropes, z across. */
export function boardAt(a: number, tilt = 0): Frame {
  const up = unit(sub(PIVOT, swingAt(a))), z = unit(add(ACROSS, up, tilt)), x = cross(up, z)
  return { o: swingAt(a), x, y: cross(z, x), z }
}

function gets(me: SwingMe, s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || s.tick - me.left < T.again || Math.abs(me.a) > 0.16) return
  const d = sub(r.at, swingAt(me.a)), flat = Math.hypot(d[0], d[2]), v: V3 = [Math.cos(r.yaw) * r.v, 0, -Math.sin(r.yaw) * r.v]
  // From wherever he comes; whoever runs into it from the front pushes it back first.
  const goes = dot(v, FLIES)
  if (flat > T.near || d[1] > 2.4 || d[1] < -3.6 || Math.abs(r.v) < 1.2) return
  s.held = SWING
  Object.assign(me, { since: s.tick, from: r.at, high: 0, ends: 0, jumps: false, v: me.v + (goes * 0.35 + (goes < -2 ? -1 : 1) * T.push * 0.65) / ROPE })
  say(s, 'swing-on', 3, r.at, 0.7, SWING)
}

/** He goes on with what the board has just then; and `up` more, if he has jumped. */
function leaves(me: SwingMe, s: State, up: number): void {
  const f = boardAt(me.a), v = me.v * ROPE
  me.left = s.tick
  me.since = 0
  s.held = null
  throwHim(s, add(mul(f.x, v), [0, up, 0]), true)
  if (s.ride.kind === 'wheel') Object.assign(s.ride, { yaw: Math.atan2(-FLIES[2], FLIES[0]), up: [0, 1, 0], lean: 0, leanV: 0 })
  // Let go at speed there is nothing better, and one shall see it.
  if (s.ride.kind === 'wheel' && Math.abs(v) > 10) delight(s.ride, 1)
  say(s, 'swing-off', 4, s.ride.at, clamp(Math.abs(v) / 24), SWING)
}

const swing: Actor<SwingMe> = {
  id: SWING, at: swingAt(0), wakes: 170, seen: 420,
  begin: () => ({ a: 0.012, v: 0, since: 0, from: [0, 0, 0], high: 0, ends: 0, left: -1000, jumps: false, tilt: 0, tiltV: 0 }),
  step(me, s) {
    const DT = 1 / 60, on = me.since > 0 && s.held === SWING, r = s.ride, was = me.v
    if (me.since && !on) { me.since = 0; me.left = s.tick }
    let push = -(PULL / ROPE) * Math.sin(me.a)
    if (on) {
      const { drive, lean, jump } = s.input, goes = Math.sign(me.v) || 1, energy = 1 - Math.cos(me.a) + (me.v * me.v * ROPE) / (2 * PULL), room = clamp((1 - Math.cos(T.top) - energy) / 0.12)
      // W helps it as it goes out, and does nothing to it as it comes back. S stops it, both ways.
      push += ((drive > 0 && goes > 0 ? drive * T.drives * room : 0) + goes * Math.abs(lean) * T.leans * room) / ROPE
      me.v += (push - (drive < 0 ? T.stops : T.drag) * me.v) * DT
      me.a += me.v * DT
      me.tiltV += (-9 * me.tilt - 1.4 * me.tiltV + lean * 0.5) * DT
      ride(me, s)
      const t = s.tick - me.since
      if (was && Math.sign(was) !== Math.sign(me.v) && t > 40) {
        me.ends++
        say(s, 'swing-end', Math.abs(me.a) > 0.7 ? 2 : 1, r.at, clamp(Math.abs(me.a)), SWING)
        if (Math.abs(me.a) > 0.4) shake(s, add(PIVOT, [0, 1.5, 0]), 0.16 + 0.2 * Math.abs(me.a))
      }
      me.high = Math.max(me.high, me.a)
      const top = me.a > T.throws && me.v > 0 && drive > 0 && room < 0.6
      me.jumps ||= jump
      if (t > T.gets && me.jumps) leaves(me, s, 5.5)
      else if (top) leaves(me, s, 1.5)
      // Whoever holds it back gets off where he got on.
      else if (drive < 0 && Math.abs(me.a) < 0.12 && Math.abs(me.v) < 0.12 && t > 40) {
        leaves(me, s, 4)
        throwHim(s, add(mul(FLIES, -5), [0, 4.6, 0]), true)
      }
    } else {
      // By itself it hardly moves: what little wind there is.
      const calm = s.tick - me.left > 600 && Math.abs(me.a) < 0.03
      me.v += (push - (calm ? 0 : T.rests) * me.v + (calm ? 0.0011 * Math.sin(s.tick / 60 * 2 * Math.PI / PERIOD) * (Math.abs(me.a) < 0.017 ? 1 : 0) : 0)) * DT
      me.a += me.v * DT
      me.tiltV += (-9 * me.tilt - 1.4 * me.tiltV) * DT
      gets(me, s)
    }
    me.tilt += me.tiltV * DT
  },
  // The board lies there as the other wood does, with its grain; the ropes throw the long shadow that one sees from the path.
  copies(me) { const f = boardAt(me.a, me.tilt); return [{ prop: plank, at: Float32Array.of(...f.o, ...f.x, ...f.y, ...f.z), n: 1 }, { prop: strands, at: ropesOf(f), n: PIECES * 2 }] },
  draw(me, sink) { stamp(sink, cordsOf(), boardAt(me.a, me.tilt)) },
}

/** He stands on it, and his weight does what a weight does there: at the lowest point he is pressed into his cheese, at the top he has none. */
function ride(me: SwingMe, s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const f = boardAt(me.a, me.tilt), t = s.tick - me.since, u = clamp(t / T.gets), k = u * u * (3 - 2 * u), heavy = Math.cos(me.a) + (me.v * me.v * ROPE) / PULL, p = poise(r)
  const at = add(f.o, f.y, 0.02)
  r.at = u < 1 ? add(add(mul(me.from, 1 - k), at, k), [0, 1, 0], 1.3 * 4 * u * (1 - u)) : at
  r.up = u < 1 ? unit(add(mul([0, 1, 0], 1 - k), f.y, k)) : f.y
  const yaw = Math.atan2(-FLIES[2], FLIES[0]), off = Math.atan2(Math.sin(yaw - r.yaw), Math.cos(yaw - r.yaw))
  r.yaw += off * (u < 1 ? 0.18 : 0.4)
  r.turn += r.v * (1 - u) / 60
  Object.assign(r, { v: r.v * 0.9, side: 0, vy: 0, air: 0, floor: 'wood', wait: null, crouch: 0, danger: 0, trouble: 0 })
  r.leanV += (-20 * r.lean - 6 * r.leanV + s.input.lean * 1.6) / 60
  r.lean += r.leanV / 60
  const spring = (now: number, to: number, soft: number): number => now + (to - now) * soft
  p.squash = spring(p.squash, clamp((heavy - 1) * 0.55, -0.7, 0.85), 0.2)
  p.squashV = 0
  // Drives it as everybody does: back with the shoulders going out, forward coming back.
  p.fore = spring(p.fore, clamp(-me.v * 1.5 * (s.input.drive ? 1 : 0.4), -1, 1), 0.08)
  p.foreV = 0
  p.over = spring(p.over, s.input.lean * 0.8, 0.1)
  if (heavy < 0.45 && me.a > 0.5) p.glee = Math.max(p.glee, 0.9)
  p.look = 0
}

// ---- how it looks

const WOOD: RGB = hex(0xa08566), PALE: RGB = hex(0xc4a87f), HEMP: RGB = hex(0xa88f63)
/** One plank, hewn and not sawn, a little crooked, and hollow and pale where they have all sat. Its grain runs along it. */
const plank: Prop = { id: 'swing board', solid: true, seen: 420, draw(s) {
  const [bx, by, bz] = BOARD, at = (u: number, v: number): V3 => {
    const a = (u + 0.5 / 20) * 2 * Math.PI, w = v * 2 - 1, round = (k: number): number => Math.sign(k) * Math.abs(k) ** 0.22
    const x = round(Math.cos(a)) * bx * (1 - 0.05 * w * w + 0.015 * hills(v * 9, round(Math.cos(a)), 4)), up = round(Math.sin(a)), sat = Math.exp(-((w / 0.42) ** 2)) * (1 - 0.35 * (x / bx) ** 2)
    return [x, -by + up * by * (1 + 0.1 * hills(v * 6, x * 1.4, 7)) - (up > 0 ? 0.17 * sat : 0.02 * hills(v * 5, x, 2)) + 0.05 * w * w, w * bz]
  }
  skin(s, 40, 36, at, { c: (_u, v, [x]) => { const w = (v * 2 - 1) / 0.5, k = Math.exp(-w * w) * (1 - 0.4 * (x / bx) ** 2); return mix3(WOOD, PALE, k) as RGB }, stuff: ALP.board, flip: false })
  for (const v of [0, 1]) lid(s, Array.from({ length: 40 }, (_, i) => at(v ? i / 40 : 1 - i / 40, v)), [0, 0, v ? 1 : -1], PALE, ALP.cut)
  // Where the ropes go through they have worn themselves a hole, and lie in it with a turn round themselves.
  for (const k of [-1, 1]) rope(s, Array.from({ length: 15 }, (_, i): V3 => { const q = (i / 14) * Math.PI * 2; return [Math.cos(q) * 0.3, 0.12, k * HOLE_ + Math.sin(q) * 0.3] }), 0.13)
} }
/** So far from the middle of the board its ropes go through it. */
const HOLE_ = BOARD[2] - 0.75
/** One turn of a rope, of three strands with dark between them: thirty of them one behind the other are as long as it is. */
const TURN_ = 1.3, PIECES = 30
const strands: Prop = { id: 'swing rope', seen: 150, plain: 17, far: (s) => tube(s, rings([[0, 0, 0], [0, TURN_, 0]], [0.2, 0.2]), { c: HEMP, stuff: ALP.rope, segs: 6, caps: false }), draw: (s) => skin(s, 15, 30, (u, v) => {
  const a = u * 2 * Math.PI, r = 0.19 + 0.045 * Math.abs(Math.cos(a * 1.5 + v * 3 * Math.PI)) ** 0.7
  return [Math.cos(a) * r, v * TURN_, Math.sin(a) * r]
}, { c: (u, v) => { const k = 0.42 + 0.66 * Math.abs(Math.cos(u * 3 * Math.PI + v * 3 * Math.PI)) ** 0.6; return [HEMP[0] * k, HEMP[1] * k, HEMP[2] * k] }, stuff: ALP.rope, flip: false }) }
/** From the board up, in its frame: where a rope is, `u` of its length from the knot; it hangs through a little. */
const ropeAt = (k: number, u: number): V3 => [-0.14 * 4 * u * (1 - u), ROPE * u, k * (HOLE_ - 0.35 * u)]
/** What of them throws the shadow one sees from afar, a core inside of those strands; and the knots under the board. In the frame of the board, made once. */
let cords: Sink | null = null
const cordsOf = (): Sink => {
  if (cords) return cords
  const s = new Sink()
  for (const k of [-1, 1]) {
    tube(s, rings([0, 0.25, 0.5, 0.75, 1].map((u) => ropeAt(k, u)), [0.17, 0.17, 0.17, 0.17, 0.17]), { c: HEMP, stuff: ALP.rope, segs: 5, caps: false })
    // The knot: round, its three strands turned about it, and under it a frayed end. (Of five rings with nine corners it had been a lamp of cardboard: a stranger, 2027-01-01.)
    const KNOT = [0.3, 0.27, 0.21, 0.17, 0.25, 0.38, 0.45, 0.48, 0.47, 0.42, 0.33, 0.24, 0.2] as const, high = (i: number): number => -1.55 + (1.12 * i) / (KNOT.length - 1)
    tube(s, rings(KNOT.map((_, i) => [0, high(i), k * HOLE_] as V3), [...KNOT]), { c: HEMP, stuff: ALP.rope, segs: 18, wave: (a, i) => 0.11 * Math.sin(a * 3 + i * 0.75) * (i > 3 ? 1 : 0.5) })
  }
  return (cords = s)
}
const pieces = new Float32Array(PIECES * 2 * 12)
/** All their turns, where they are now. */
function ropesOf(f: Frame): Float32Array {
  let i = 0
  for (const k of [-1, 1]) for (let n = 0; n < PIECES; n++) {
    const o = atIn(f, ropeAt(k, n / PIECES)), y = sub(atIn(f, ropeAt(k, (n + 1) / PIECES)), o), l = Math.hypot(...y), up = mul(y, 1 / l), x = unit(cross(up, f.z)), z = cross(x, up)
    pieces.set([...o, ...x, ...mul(up, l / TURN_), ...z], i++ * 12)
  }
  return pieces
}
/** A rope of three strands that go round one another: in the light one sees them, and dark between. */
const STRANDS: readonly RGB[] = [hex(0xbda273), hex(0x94794f), hex(0xa88c5e)]
export function rope(s: Sink, line: readonly V3[], r: number): void {
  tube(s, rings(line, line.map(() => r)).map((o, i) => ({ ...o, c: STRANDS[i % 3] })), { c: HEMP, stuff: ALP.rope, segs: 6, caps: false, wave: (a, i) => 0.24 * Math.sin(a * 3 + i * 2.1) })
}

/** The eye goes with him, and stays level: as he goes up the land falls away under him, and one sees what is behind it. */
function eye(s: State, shape: number): Eye | null {
  const me = swingOf(s)
  if (!me || s.held !== SWING) return null
  const [x, y, z] = s.ride.at, out = me.a, side = shape < 1 ? 0.6 : 5.4
  // Behind him and thirty degrees to his side, for the label of his wheel (from right behind it was a red block, two art directors, 2027-01-02); going out it comes after him, high over the valley it stands over him and looks past him down onto the clouds, but not so high that one sees nothing but his helmet.
  const back = 9.6 + 1.6 * clamp(Math.abs(me.v) * 1.5), up = 2.6 + 2.1 * clamp(out / T.top) - 0.6 * clamp(-out / T.top)
  const at = add(add([x, y + up, z], FLIES, -back), ACROSS, -side), aim = add([x, y + 1.7 - 2.6 * clamp(out / T.top) - 3 * clamp(-out / T.top), z], FLIES, 5)
  return { at, aim, up: [0, 1, 0], wide: 0.92, on: [x, y + 2, z] }
}

export function hang(site: Site): void {
  site.actor(swing)
  const at = swingAt(0)
  mouths(site, 'tree.swing.mouth', [{ at: add(at, FLIES, -2.4), yaw: Math.atan2(-FLIES[2], FLIES[0]), seen: at, deep: 47, run: 14, least: 5 }], (s) => { const me = swingOf(s); return !me || (s.tick - me.left > T.again && Math.abs(me.a) < 0.2) })
  site.lens({ id: SWING, at: PIVOT, half: [52, 60, 52], blend: 0.9, eye })
  // Where it is tied on: three times round the limb, over a rag that has gone hard, so that it does not cut into the bark.
  site.draw((s) => {
    for (const k of [-1, 1]) {
      const to = add(PIVOT, ACROSS, k * (BOARD[2] - 1.1)), bit = along(GREAT).reduce((a, b) => (Math.hypot(...sub(a.at, to)) < Math.hypot(...sub(b.at, to)) ? a : b)), x = unit(cross(bit.go, [0, 1, 0])), y = cross(x, bit.go)
      const turns: V3[] = []
      for (let i = 0; i <= 42; i++) { const q = (i / 14) * Math.PI * 2 - Math.PI / 2, r = bit.r * 1.12 + 0.2; turns.push(add(add(add(bit.at, x, Math.cos(q) * r), y, Math.sin(q) * r), bit.go, (i / 42 - 0.5) * 1.5)) }
      rope(s, turns, 0.27)
      tube(s, rings([-1.1, -0.7, 0.7, 1.1].map((d) => add(bit.at, bit.go, d)), [1.02, 1.12, 1.12, 1.02].map((q) => bit.r * q + 0.03)), { c: hex(0x7d7461), stuff: ALP.wool, segs: 18, caps: false, wave: (a, i) => 0.03 * Math.sin(a * 6 + i) })
      rope(s, [to, add(to, unit(sub(bit.at, to)), Math.max(0.1, Math.hypot(...sub(bit.at, to)) - bit.r))], 0.29)
    }
  }, { seen: 500 })
}
