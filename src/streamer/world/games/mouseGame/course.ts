import { add, atIn, clamp, hex, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { bricks } from '../../places/plate/bricks'
import { TOP } from '../../places/plate/ground'
import { shark } from '../../places/plate/shark'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Actor, Input, State } from '../../types'
import { follow, sendTo, tk } from './arrow'
import { coloured } from './colour'
import { BITE, GAP, GREEN, MID } from './plan'
import type { Rules } from './rules'
import { shy, stepShy } from './shy'

// The rest of round one: a cylinder that nobody has bitten yet, a shark, a jump that is a metre too short without the thunk, and the
// first thing in the world that has a colour.

const at = (x: number): V3 => [x, TOP, MID]
export const greensOf = (): Rules['greens'] => [shy(at(GREEN[0]), GREEN.slice(1).map(at))]

/** Seconds: it comes up, it bites, it chews, it goes. */
const S = { up: 0.3, bite: 0.42, holds: 0.95, chews: 2.4, gone: 3.2 }

export function step(r: Rules, s: State): void {
  const ride = s.ride
  bites(r, s)
  if (ride.kind !== 'wheel') return
  const x = ride.at[0]
  if (Math.abs(s.input.lean) < 0.1 && !s.fall && ride.v > 1 && x < GAP.to) ride.yaw += clamp(wrap(Math.atan2(ride.at[2] - MID, 12) - ride.yaw) * 0.06, -0.014, 0.014)
  // Down there is nothing: he comes back to where he can take a run at it.
  if (!s.fall && !ride.air && ride.at[1] > TOP - 0.2 && x > 0 && x < GREEN[0]) s.safe = { at: at(x < GAP.to ? 2 : GAP.to + 3), yaw: 0 }
  // Eased round over the last ten metres, so that the thunk comes at the edge.
  const rest = GAP.from - 0.35 - x
  if (!ride.air && !s.fall && ride.v > 3 && rest > 0.3 && rest < 10.5 && Math.abs(wrap(ride.yaw)) < 0.6) ride.turn += wrap(-(ride.turn + rest / Math.cos(ride.yaw))) * clamp(ride.v / 60 / rest)
  // Down there is nothing. After the second time somebody has seen enough.
  if (s.lost === s.tick) {
    r.missed++
    // The ride sends him to the very beginning when he is lost twice in a row; here the run-up is the right place each time.
    s.lost = undefined
  }
  if (r.missed >= 2 && !r.helped) {
    r.helped = s.tick
    r.arrow.tip = [GAP.from + 4, TOP + 22, MID - 12]
    sendTo(r.arrow, s, 0.7)
  }
  plank(r, s)
  for (const g of r.greens) if (stepShy(g, s, 7) && !r.won) r.won = s.tick
}

/** What he presses, as the wheel gets it: whoever holds Space at the edge has jumped. */
export function keys(s: State, input: Input): Input {
  const x = s.ride.at[0]
  return input.jump && !s.ride.air && x > GAP.from - 0.5 && x < GAP.from + 0.6 ? { ...input, jump: false } : input
}

function bites(r: Rules, s: State): void {
  const m = r.shark
  const ride = s.ride
  if (!m.since) {
    if (ride.kind !== 'wheel' || !ride.whole || s.fall || ride.air || ride.at[0] < BITE - 2 || ride.at[0] > BITE + 1.6 || Math.abs(ride.at[2] - MID) > 7) return
    m.since = s.tick
    s.held = 'shark'
    say(s, 'flap', 2, ride.at, 1)
  }
  const t = (s.tick - m.since) / 60
  m.up += ((t < S.chews ? 1 : -0.4) - m.up) * (t < S.up ? 0.24 : 0.06)
  if (t < S.up) m.mouth += (1 - m.mouth) * 0.3
  else if (t < S.bite) m.mouth += (1.25 - m.mouth) * 0.4
  else m.mouth = t < S.bite + 0.35 ? 0 : t < S.chews ? 0.28 * Math.abs(Math.sin((t - S.bite) * 9)) : 0
  if (!m.done && ride.kind === 'wheel') {
    // It has stopped him. He looks at it. The rest goes quickly.
    if (t < S.bite) ride.v = 0
    else {
      m.done = true
      ride.whole = false
      // The wedge is gone where it had it: in front. A quarter of a turn, and it goes thunk.
      ride.turn = Math.ceil(ride.turn / (2 * Math.PI)) * 2 * Math.PI - Math.PI / 2 - 0.25
      say(s, 'nom', 5, ride.at, 1)
      s.act = { kind: 'look', tick: s.tick }
    }
  }
  if (s.held === 'shark' && t > S.holds) {
    s.held = null
    s.act = null
    ride.v = 4.5
    if (ride.kind === 'wheel') ride.help = 60
  }
}
export function drawShark(r: Rules, k: Sink, s: State): void {
  const m = r.shark
  const t = (s.tick - m.since) / 60
  if (!m.since || t > S.gone) return
  // It comes up in front of him, a little to one side, throws itself at the wheel, and swims off to the other side with what it has.
  const lunge = Math.sin(clamp((t - S.up) / (S.bite - S.up + 0.12)) * Math.PI)
  const off = clamp((t - S.holds) / 1.6)
  const o: V3 = [BITE + 4 - lunge * 0.95 + off * 0.5, TOP - 2 + m.up * 1.9 - off * 0.5, MID + 0.15 - off * off * 4.6]
  const from = k.n
  const f = turned(o, Math.PI - 0.12 + off * -1.15, 0, 0.16 * lunge + 0.06 * Math.sin(t * 7))
  shark(k, f, m.mouth)
  if (m.done && t < S.chews + 0.4) stamp(k, wedge(), turned(atIn(f, [2.05, 0.2 + m.mouth * -0.1, 0]), Math.PI - 0.2, 0, 0.4))
  coloured(k, from)
}
let bit: Sink | null = null
/** What it has bitten out. */
function wedge(): Sink {
  if (bit) return bit
  bit = new Sink()
  const y = hex(0xffcf33), d = hex(0xf0b41e)
  const p = (a: number, q: number, z: number): V3 => [Math.cos(a) * q, Math.sin(a) * q, z]
  for (const z of [-0.42, 0.42]) {
    bit.room(3)
    for (const q of [p(0, 0, z), p(-0.42, 0.9, z), p(0.42, 0.9, z)]) bit.corner(q[0], q[1], q[2], 0, 0, Math.sign(z), y, 0)
  }
  for (const a of [-0.42, 0.42]) bit.quad(p(0, 0, -0.42), p(a, 0.9, -0.42), p(a, 0.9, 0.42), p(0, 0, 0.42), [0, Math.sign(a), 0], d, 0)
  bit.quad(p(-0.42, 0.9, -0.42), p(0.42, 0.9, -0.42), p(0.42, 0.9, 0.42), p(-0.42, 0.9, 0.42), [1, 0, 0], y, 0)
  return bit
}

// ---- the plank

export const PLANK = 'mouse.plank'
interface Plank { y: number; there: boolean }
/** A piece of floor the arrow pastes over the gap for whoever has fallen into it twice. */
export const plankActor: Actor<Plank> = {
  id: PLANK, at: [(GAP.from + GAP.to) / 2, TOP, MID], wakes: 300,
  begin: () => ({ y: 30, there: false }),
  step() {},
  body: (me) => (me.there && me.y < 0.05 ? [{ shape: 'box', floor: 'plate', f: turned([(GAP.from + GAP.to) / 2, TOP - 0.25, MID], 0), half: [(GAP.to - GAP.from) / 2 + 0.1, 0.25, 2.5] }] : []),
  draw(me, sink) {
    if (!me.there) return
    if (!laid) {
      laid = new Sink()
      const s = laid
      // As if from a box of bricks.
      const w = (GAP.to - GAP.from) / 2
      bricks({ draw: (shape: (k: Sink) => void, how?: { solid?: unknown }) => { if (!how?.solid) shape(s) } } as never, [-w, -0.5, -2.5], [w, 0, 2.5], [0.8, 0.83, 0.88])
    }
    stamp(sink, laid, turned([(GAP.from + GAP.to) / 2, TOP + me.y, MID], 0))
  },
}
let laid: Sink | null = null
function plank(r: Rules, s: State): void {
  const me = s.cast[PLANK] as Plank | undefined
  if (!r.helped || !me) return
  const t = (s.tick - r.helped) / 60
  const mid: V3 = [(GAP.from + GAP.to) / 2, TOP, MID]
  if (t < 0.7) follow(r.arrow, s, add(mid, [0, 9, 0]))
  else if (!me.there) {
    me.there = true
    me.y = 8
    tk(r.arrow, s)
    sendTo(r.arrow, s, 0.4)
  } else if (me.y > 0) {
    me.y = Math.max(0, me.y - 0.55)
    follow(r.arrow, s, add(mid, [0, me.y + 0.8, 0]))
    if (!me.y) {
      tk(r.arrow, s)
      sendTo(r.arrow, s, 0.8)
    }
  } else if (t < 3.2) follow(r.arrow, s, add(mid, [20, 26, -26]))
  else r.arrow.shown = false
}
