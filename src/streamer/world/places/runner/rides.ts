import { cursorOf } from '../../isle/cursor'
import { waitsFor } from '../../isle/first/state'
import { putBack, say } from '../../ride'
import { press } from '../../ride/body'
import { flow, gentle } from '../../ride/flow'
import { G, DT, clamp, wrap } from '../../ride/tuning'
import { strays } from '../../ride/pull'
import type { Actor, State, V3, Wheel, World } from '../../types'
import { find, FROM, HALF, HOLLOWS, LIPS, LONG, on, rimAt } from './line'
import { AGAIN, IN } from './ways'

// What the road does for him: its banks carry him round, it leads whoever only holds W, and before each crest it eases the wheel so that the thunk falls on the lip of it, for whoever has
// kept his speed. All of it beside the ride's own rules, which know nothing of it.

/** So much of what the slope across is worth turns him; and how much of a bank's push over is taken off him again. */
const BANK = 0.95, HOLDS = 9
/** With no key held it turns him along itself, at most so fast: radians a second. */
const LEADS = 0.9, FIRM = 2.1, FLIES = 0.8
/** What he makes of the road is his pace, 0 to 1: a push in a hollow, a crest taken on the thunk, the cheese kicked round in the air, and a bend a little. It is gone again after `LASTS` seconds.
 * As long as he has it the rug does not brake him, as cloth does (FLOOR in ride/tuning.ts), and on a clean line it carries him on: m/s more a second. */
const PACE: Readonly<Record<string, number>> = { pump: 0.55, thunk: 0.45, twirled: 0.45, carve: 0.1 }, LASTS = 7
const SMOOTH = 0.26, GLIDES = 1.7
/** From so fast on the thunk meets each lip: whoever has kept his speed. Slower than that it falls where it falls. */
const KEEPS = [11.3, 11.7] as const
/** From a lip he flies the way the ground sent him, and whoever jumps there higher by so many metres a second, but never so high that he comes down too hard: he lands on the slope behind it. */
const HOPS = 1.6, THUNK = 3.2
/** How firmly he is brought back who points off it; and how firmly a rim does it, at most so many radians a second, by where he will be in so many seconds. */
const KIND = 3.6, COSTS = 17
const BACK = 3.4, CATCHES = 6, SOON = 0.32

interface Rides { /** The tick at which he was on it last, how far along, and how far beside its middle. */ tick: number; s: number; u: number; /** The first bend tips him over: since when. */ tips: number; pace: number; /** He has pressed right at the end of it: when. */ again: number; /** Ticks he has been in the water. */ wet?: number; /** He hops on the belt: how high, and how fast up. */ hop?: { y: number; v: number } | null }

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

/** In the air over it: the thread with the flags holds him, however he has jumped; and he never comes down harder than on a slope he can roll on from. */
const DOWN = 13, THREAD = 0.55
function holds(r: Wheel, p: ReturnType<typeof on>, u: number, down: boolean): void {
  const c = 1 / Math.sqrt(1 + p.up * p.up)
  r.vy = Math.max(r.vy, ((r.v * p.up * c) * (down ? 1 : -1) - DOWN) / c)
  const side = Math.sign(p.wall), out = u * side, rim = HALF + rimAt(find(r.at[0], r.at[2])?.s ?? 0) + THREAD
  if (Math.abs(p.wall) < 0.3 || r.at[1] > p.y + 9) return
  const way = p.yaw + (down ? 0 : Math.PI), back = wrap(way - r.yaw), left = side * (down ? 1 : -1), goes = Math.sin(back) * left * r.v
  // By where he will be when he is down.
  if (out + goes * 0.6 > rim - 1.1 && goes > -1) r.yaw = wrap(r.yaw + left * Math.min(CATCHES, 1.5 + (out + goes * 0.6 - rim + 1.1) * 2.4) * DT)
  if (out > rim) {
    const by = Math.min(out - rim, 0.14) * side
    r.at = [r.at[0] - Math.sin(p.yaw) * by, r.at[1], r.at[2] - Math.cos(p.yaw) * by]
  }
}

/** So long after a fall he may still have to be turned round: whoever only holds W does not ride back up it. */
const TURNS = 60 * 7
/** So long after he was on it last the sea gives him back: a mistake costs him a moment, and not the ride. */
const GONE = 60 * 14, SOAKED = 25

/** Whoever points far off the road at speed has only held his key too long: it brings him back, somebody new twice as firmly. He who wants to leave it brakes. */
function kept(s: State, r: Wheel, off: number): void {
  const far = Math.abs(off) - 0.42
  if (far <= 0) return
  r.yaw = wrap(r.yaw - Math.sign(off) * Math.min(far, 0.8) * KIND * (1 + gentle(s)) * clamp((r.v - 5) / 4) * DT)
  // It costs him: whoever rides across it is slower than whoever rides along it.
  if (r.v > 8) r.v -= COSTS * Math.min(far, 0.8) * DT
}

/** The rim of a bend catches him: by where he will be in a moment, and the harder the farther over it that is. `out`: how far up he is; `left`: 1 where that is on his right, and he has to come round to
 * the left; `back`: how far to the left the way of the road is. */
function caught(r: Wheel, out: number, left: number, back: number, rim: number): void {
  const goes = Math.sin(back) * left * Math.abs(r.v), over = out + goes * SOON - rim
  if (over <= 0 || back * left <= -0.3) return
  r.yaw = wrap(r.yaw + left * Math.min(CATCHES, over * BACK) * DT)
  if (r.v > 8) r.v -= COSTS * Math.min(over, 1) * DT
}

/** To the right, radians a second, for whoever does not steer. */
function leads(r: Wheel, yaw: number, u: number, bend: number, lean: number): void {
  const side = -Math.atan2(u, 8)
  const by = clamp(wrap(yaw - side - r.yaw) * FIRM, -LEADS, LEADS) + bend * r.v * 0.25
  if (by * lean <= 0) r.yaw = wrap(r.yaw + by * DT)
}

/** On the way to the belt: off the ring where the singing road ends; or from the end of the road back to it, for whoever has pressed right there: for so many ticks after that he means it. */
const FIRST = { line: IN, wide: 3.6, turned: 0.9 }, ONCE_MORE = { line: AGAIN, wide: 7, turned: 1.5 }, MEANS = 60 * 9
/** Nobody has him in hand, nobody is after him, he has brought the first one home and seen the window (isle/first), and nobody on his hats points somewhere else. */
const free = (s: State): boolean => !s.auto && !waitsFor(s, 'window') && !cursorOf(s)?.chase
/** Where one is on the way to the belt once one has left the ring. */
const comes: V3 = [IN[Math.floor(IN.length / 2)]!.x, 0, IN[Math.floor(IN.length / 2)]!.z]
function led(r: Wheel, { line, wide, turned }: typeof FIRST, lean: number): boolean {
  let [best, at, u]: [number, number, number] = [wide, -1, 0]
  for (let i = 1; i < line.length; i++) {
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
  const by = clamp(off * 3.4 + bend * r.v * 0.8, -1.9, 1.9)
  if (by * lean <= 0) r.yaw = wrap(r.yaw + by * DT)
  return true
}

function eased(r: Wheel, s: number): void {
  const i = LIPS.findIndex((l) => l > s && l - s < 9), lip = LIPS[i]
  if (lip === undefined || r.v < KEEPS[i]!) return
  const beat = lip - s
  const off = Math.atan2(Math.sin(r.turn + beat), Math.cos(r.turn + beat))
  r.turn -= off * 0.08
}

/**
 * Whoever does not lean into the first bend is thrown over by it, outward, to where he all but falls: that is what leaning is for. With no key held he finds his feet again, and has saved
 * himself; any key, and it is his own doing.
 */
const TIPS = { from: FROM[1]! + 4, to: FROM[1]! + 9, much: 0.93, ticks: 32 } as const
function tipped(me: Rides, s: State, r: Wheel, side: number): void {
  const since = s.tick - me.tips
  if (since > 90 && me.s > TIPS.from && me.s < TIPS.to && r.v > 7 && !r.trouble && Math.abs(r.lean) < 0.3) me.tips = s.tick
  else if (since < TIPS.ticks) r.leanV += ((side * TIPS.much - r.lean) * 210 - r.leanV * 19) * DT
}

/** Space let go where a hollow rises again pushes him on, up its other side: here on all of the rise. The ride knows it only in the pipe of the lot, and lets him jump. */
const PUSH = 2.5
function pushed(s: State, r: Wheel, at: number): boolean {
  if (!HOLLOWS.some(([a, b]) => at > a && at < b)) return false
  const waits = r.wait, jump = r.leapt && r.air ? s.moments.find((m) => m.tick === s.tick && m.kind === 'jump') : undefined
  const much = waits?.crouch ?? jump?.power ?? 0
  if (much < 0.2) return false
  // It has said that he jumps, and on the thunk too: he does not.
  const thunk = s.moments.some((m) => m.tick === s.tick && m.kind === 'thunk' && m.weight > 3)
  s.moments = s.moments.filter((m) => m.tick < s.tick || (m.kind !== 'jump' && m.kind !== 'thunk'))
  Object.assign(r, { wait: null, air: 0, leapt: undefined, vy: 0, v: r.v + PUSH * much * clamp((17 - r.v) / 4) })
  say(s, 'pump', 2, r.at, much)
  if (!thunk) flow(s, r)
  return true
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

/** The belt does the rolling, but his feet are his own: Space makes him hop on it, higher the longer he held it; over the bar that rides before him, if he likes. */
function hops(me: Rides, s: State): void {
  const r = s.ride as Wheel, rail = s.rail!
  if (s.input.jump) r.crouch = Math.min(1, r.crouch + DT * 2.4)
  else if (r.crouch > 0 && !me.hop) {
    me.hop = { y: 0, v: 5 + 4 * r.crouch }
    say(s, 'jump', 1, r.at, r.crouch)
    r.crouch = 0
  } else r.crouch = 0
  if (!me.hop) return
  me.hop.v -= G * 1.15 * DT
  me.hop.y += me.hop.v * DT
  if (me.hop.y <= 0) {
    press(r, 0.5)
    say(s, 'land', 1, r.at, 0.35)
    me.hop = null
  }
  // The rail lets go of whatever keeps him beside its line, bit by bit: so it is said anew every tick.
  rail.off = [rail.off[0], me.hop?.y ?? 0, rail.off[2]]
}

/** He has gone over the edge of it into the sea: he is put back where he was on it last, a little before that. */
function soaked(me: Rides, s: State, w: World): void {
  const r = s.ride as Wheel, wet = s.fall ? s.fall.wet || s.fall.him.at[1] < 0.5 : r.kind === 'wheel' && r.wet > 0.4
  me.wet = wet && s.tick - me.tick < GONE && !s.held && !s.rail ? (me.wet ?? 0) + 1 : 0
  if (me.wet < SOAKED) return
  const at = Math.max(4, me.s - 6), p = on(at)
  me.wet = 0
  s.safe = { at: [p.x, p.y + 0.1, p.z], yaw: p.yaw, sure: true }
  putBack(w, s)
  s.safe = { at: s.safe.at, yaw: s.safe.yaw }
}

/** Up on the belt the wind comes over the hill, from the sea on his right: his hats lean away from it, the upper ones the most. */
function blown(s: State): void {
  const t = s.tick / 60, gust = 13 + 8 * Math.sin(t * 1.9) + 5 * Math.sin(t * 4.7 + 1)
  s.swayV.forEach((v, i) => { v[1] -= gust * (0.6 + Math.min(i, 5) * 0.12) * DT })
}

export const rides: Actor<Rides> = {
  id: 'runner', at: [-120, 12, 190], wakes: 120, seen: 1,
  begin: () => ({ tick: -1e6, s: 0, u: 0, tips: 0, pace: 0, again: -1e6 }),
  step(me, s: State, w: World) {
    const r = s.ride
    if (s.rail?.id === 'runner.belt') blown(s)
    if (s.rail?.id === 'runner.belt') hops(me, s)
    else me.hop = null
    soaked(me, s, w)
    if (r.kind !== 'wheel' || s.fall || s.held || s.rail || s.odd?.sure) return void (me.pace = 0)
    me.pace = Math.max(0, me.pace - DT / LASTS)
    for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) if (s.moments[i]!.kind !== 'thunk' || s.moments[i]!.weight > 3) me.pace = Math.min(1, me.pace + (PACE[s.moments[i]!.kind] ?? 0))
    // A thumb a little aside is as good as none, but it is not turned the other way.
    const { lean } = s.input, hands = Math.abs(lean) < 0.12 && s.input.drive > 0
    const here = find(r.at[0], r.at[2])
    if (here && here.s > 0 && here.s < LONG && Math.abs(here.u) < HALF + 1.6 && Math.abs(r.at[1] - on(here.s).y) < 6) {
      const p = on(here.s)
      if (here.s > LONG - 7 && s.input.lean > 0.3) me.again = s.tick
      const was = s.tick - me.tick < 3 ? me.s : here.s, down = Math.cos(p.yaw - r.yaw) > 0
      Object.assign(me, { tick: s.tick, s: here.s, u: here.u })
      if (down && pushed(s, r, here.s)) return void (me.pace = Math.min(1, me.pace + PACE.pump!))
      if (r.air) {
        if (r.leapt && down) hopped(r, here.s, s.moments.some((m) => m.kind === 'thunk' && m.weight > 3 && s.tick - m.tick < 3))
        // In the air he comes round to where it goes on.
        holds(r, p, here.u, down)
        if (down) r.yaw = wrap(r.yaw + clamp(wrap(p.yaw + Math.atan2(here.u, 9) - r.yaw) * 2.4, -FLIES, FLIES) * DT)
        return
      }
      if (down && thrown(r, was, here.s)) return
      if (hands && !down && s.tick - (r.fell ?? -1e6) < TURNS && Math.abs(r.v) < 9) return void (r.yaw = wrap(r.yaw + clamp(wrap(p.yaw - r.yaw) * 4, -2.8, 2.8) * DT))
      const off = wrap(r.yaw - p.yaw)
      if (hands && down) tipped(me, s, r, Math.sign(p.wall))
      else me.tips = 0
      if (!me.tips || s.tick - me.tips > TIPS.ticks) carried(r, down ? off : 0)
      if (down) {
        kept(s, r, off)
        r.v += me.pace * (SMOOTH * Math.max(0, r.v - 7) + GLIDES * clamp(1.25 - Math.abs(off) / 0.28) * (r.trouble ? 0 : 1)) * clamp((17 - r.v) / 2) * DT
      }
      const out = here.u * Math.sign(p.wall)
      caught(r, out, (down ? 1 : -1) * Math.sign(p.wall), wrap(p.yaw + (down ? 0 : Math.PI) - r.yaw), Math.abs(p.wall) > 0.3 ? HALF - 0.5 + rimAt(here.s) * 0.6 : Infinity)
      if (hands && down) leads(r, p.yaw, here.u - p.wall * clamp((r.v * r.v * Math.abs(p.bend)) / (G * 0.22) - 1.2, -1, 2.8), p.bend, lean)
      if (down) eased(r, here.s)
      return
    }
    const [x, z] = [r.at[0] - AGAIN[0]!.x, r.at[2] - AGAIN[0]!.z]
    if (s.input.lean > 0.3 && Math.hypot(x, z) < 11 && Math.cos(r.yaw - AGAIN[0]!.yaw) > 0) me.again = s.tick
    if (!hands || r.air || r.v < 2 || !free(s)) return
    // Whoever sits on his hats and points along the ring has him on the ring; who presses right there has the belt all the same.
    if ((strays(r, s.aim?.to, comes) || !led(r, FIRST, lean)) && s.tick - me.again < MEANS) led(r, ONCE_MORE, lean)
  },
  draw() {},
}
