import { cursorOf } from '../../isle/cursor'
import { flowing, gentle } from '../../ride/flow'
import { G, DT, clamp, wrap } from '../../ride/tuning'
import type { Actor, State, Wheel } from '../../types'
import { find, HALF, LIPS, LONG, on, rimAt } from './line'
import { AGAIN, IN } from './ways'

// What the road does for him: its banks carry him round, it leads whoever only holds W, and before each crest it eases the wheel so that the thunk falls on the lip of it, for whoever has
// kept his speed. All of it beside the ride's own rules, which know nothing of it.

/** So much of what the slope across is worth turns him; and how much of a bank's push over is taken off him again. */
const BANK = 0.95, HOLDS = 9
/** With no key held it turns him along itself, at most so fast: radians a second. */
const LEADS = 0.9, FIRM = 2.1, FLIES = 0.8
/** One good move after another, and it glides: so many m/s more a second for four of them, and next to nothing for one. */
const GLIDES = 1.5
/** From so fast on the thunk meets the lip. */
export const KEEPS = 9.6
/** From a lip he flies the way the ground sent him, and whoever jumps there higher by so many metres a second, but never so high that he comes down too hard: he lands on the slope behind it. */
const HOPS = 1.6, THUNK = 3.2
/** How firmly he is brought back who points off it; and from so far up a wall it turns him back, so fast. */
const KIND = 3.6
const BACK = 3.2

interface Rides { /** The tick at which he was on it last, how far along, and how far beside its middle. */ tick: number; s: number; u: number }

const upAcross = (r: Wheel): number => {
  // How much higher it is to his right, for a metre.
  const [x, y, z] = r.up
  return -(x * Math.sin(r.yaw) + z * Math.cos(r.yaw)) / Math.max(0.4, y)
}

/** `off`: how far to the left of the way it runs he points. */
function carried(r: Wheel, off: number): void {
  const v = Math.abs(r.v), c = upAcross(r)
  if (v < 2.5 || Math.abs(c) < 0.04) return
  // On a bank he goes round by himself, the faster the higher up; but not beyond the way the road goes.
  r.yaw = wrap(r.yaw + ((G * BANK * c * DT) / Math.max(5, v)) * clamp(1.15 - (off * Math.sign(c)) / 0.4))
  // And it holds him: he lies in it, but it does not throw him down it.
  const to = -Math.atan(c) * 0.8, out = Math.sign(to)
  const deep = r.lean * out
  if (Math.abs(c) > 0.16) r.leanV += (deep > 0.62 ? -60 * (deep - 0.62) * out - r.leanV * 6 : HOLDS * (to - r.lean) * Math.min(1, Math.abs(c) * 2)) * DT
}

/** Whoever points far off the road at speed has only held his key too long: it brings him back, somebody new twice as firmly. He who wants to leave it brakes. */
function kept(s: State, r: Wheel, off: number): void {
  const far = Math.abs(off) - 0.42
  if (far > 0) r.yaw = wrap(r.yaw - Math.sign(off) * Math.min(far, 0.8) * KIND * (1 + gentle(s)) * clamp((r.v - 5) / 4) * DT)
}

/** To the right, radians a second, for whoever does not steer. */
function leads(r: Wheel, yaw: number, u: number, bend: number): void {
  const side = -Math.atan2(u, 8)
  const off = wrap(yaw - side - r.yaw)
  r.yaw = wrap(r.yaw + (clamp(off * FIRM, -LEADS, LEADS) + bend * r.v * 0.25) * DT)
}

/** On the way to the belt: off the ring where the singing road ends, or from the end of the road back to it. That one only takes whoever has turned to it. */
const WAYS = [{ line: IN, from: 0, wide: 3.6, turned: 0.9 }, { line: AGAIN, from: 3, wide: 2.6, turned: 0.45 }] as const
/** Nobody has him in hand, nobody is after him, and nobody sits on his hats who wants to be somewhere else. */
const free = (s: State): boolean => !s.auto && !s.rider && !cursorOf(s)?.chase
function led(r: Wheel, { line, from, wide, turned }: (typeof WAYS)[number]): boolean {
  let [best, at, u]: [number, number, number] = [wide, -1, 0]
  for (let i = from + 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!], [dx, dz] = [b.x - a.x, b.z - a.z], l = Math.hypot(dx, dz)
    const k = ((r.at[0] - a.x) * dx + (r.at[2] - a.z) * dz) / (l * l)
    if (k < 0 || k > 1) continue
    const side = ((r.at[2] - a.z) * dx - (r.at[0] - a.x) * dz) / l
    if (Math.abs(side) < best) [best, at, u] = [Math.abs(side), i, side]
  }
  if (at < 0) return false
  const [a, b] = [line[at - 1]!, line[at]!], bend = wrap(b.yaw - a.yaw) / Math.hypot(b.x - a.x, b.z - a.z)
  const off = wrap(b.yaw + Math.atan2(u, 7) - r.yaw)
  if (Math.abs(off) > turned) return false
  // Firmly: the ring's own middle pulls him the other way.
  r.yaw = wrap(r.yaw + clamp(off * 3.4 + bend * r.v * 0.8, -1.9, 1.9) * DT)
  return true
}

function eased(r: Wheel, s: number): void {
  const lip = LIPS.find((l) => l > s && l - s < 9)
  if (lip === undefined || r.v < KEEPS) return
  const beat = lip - s
  const off = Math.atan2(Math.sin(r.turn + beat), Math.cos(r.turn + beat))
  r.turn -= off * 0.08
}

/** Over the edge of a crest he goes on the way he was going, up. The ride would hold him down on it. */
function thrown(r: Wheel, was: number, s: number): boolean {
  const lip = LIPS.find((l) => l > was && l <= s && s - was < 2)
  if (lip === undefined || r.v < 5) return false
  const m = on(lip - 0.3).up
  Object.assign(r, { air: 1, vy: (r.v * m) / Math.sqrt(1 + m * m), v: r.v / Math.sqrt(1 + m * m), carried: null, crouch: 0 })
  return true
}
/** He has jumped off it himself. */
function hopped(r: Wheel, s: number, thunk: boolean): void {
  const lip = LIPS.find((l) => Math.abs(l - s) < 3.2)
  if (lip === undefined || !r.leapt) return
  const m = on(lip - 0.3).up
  r.vy = Math.min(r.vy, (r.v * m) / Math.sqrt(1 + m * m) + (thunk ? THUNK : HOPS))
  r.leapt = undefined
}

export const rides: Actor<Rides> = {
  id: 'runner', at: [-120, 12, 190], wakes: 120, seen: 1,
  begin: () => ({ tick: -1e6, s: 0, u: 0 }),
  step(me, s: State) {
    const r = s.ride
    if (r.kind !== 'wheel' || s.fall || s.held || s.rail || s.odd?.sure) return
    const hands = s.input.lean === 0 && s.input.drive > 0
    const here = find(r.at[0], r.at[2])
    if (here && here.s > 0 && here.s < LONG && Math.abs(here.u) < HALF + 1.6 && Math.abs(r.at[1] - on(here.s).y) < 6) {
      const p = on(here.s)
      const was = s.tick - me.tick < 3 ? me.s : here.s, down = Math.cos(p.yaw - r.yaw) > 0
      Object.assign(me, { tick: s.tick, s: here.s, u: here.u })
      if (r.air) {
        if (r.leapt && down) hopped(r, here.s, s.moments.some((m) => m.kind === 'thunk' && m.weight > 3 && s.tick - m.tick < 3))
        // In the air he comes round to where it goes on.
        if (down) r.yaw = wrap(r.yaw + clamp(wrap(p.yaw + Math.atan2(here.u, 9) - r.yaw) * 2.4, -FLIES, FLIES) * DT)
        return
      }
      if (down && thrown(r, was, here.s)) return
      const off = wrap(r.yaw - p.yaw)
      carried(r, down ? off : 0)
      if (down) {
        kept(s, r, off)
        r.v += GLIDES * flowing(r) ** 3 * clamp((16 - r.v) / 3) * DT
      }
      const out = here.u * Math.sign(p.wall)
      const rim = HALF - 0.35 + rimAt(here.s) * 0.6
      if (Math.abs(p.wall) > 0.3 && out > rim) r.yaw = wrap(r.yaw + clamp(wrap(p.yaw + (down ? 0 : Math.PI) + (down ? 1 : -1) * Math.sign(p.wall) * 0.35 - r.yaw), -1, 1) * BACK * (out - rim + 0.3) * 2 * DT)
      if (hands && down && Math.abs(r.lean) < 0.6) leads(r, p.yaw, here.u - p.wall * clamp((r.v * r.v * Math.abs(p.bend)) / (G * 0.22) - 1.2, -1, 2.8), p.bend)
      if (down) eased(r, here.s)
      return
    }
    if (hands && !r.air && r.v > 2 && free(s)) for (const line of WAYS) if (led(r, line)) return
  },
  draw() {},
}
