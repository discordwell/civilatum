import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { heightAt } from '../../solid'
import { pileOf } from '../../isle/pile'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Cone, type RGB, type Shot, type Site, type State, type V3 } from '../../types'
import { atTheEdge, bored, BORED, brakes, cries, dust, falls, rolls, smear, type Seen } from './chalk/acts'
import { between, first, soft, type Thing } from './chalk/course'
import { Pen } from './chalk/hand'
import { calm, doing, draws, wipes } from './chalk/him'
import { second } from './chalk/more'
import { tower } from './chalk/wears'
import { boarded, ENDS, FAR, HIGH, isWall, laysOn, lieOf, looksAt, nearest, on, outOf, sizeAt, topAt, type Lie } from './chalk/wall'
import { edge, F, GATE } from './plan'
import { C } from './shapes'

// The rim from outside had been ten seconds of dark boards for whoever turned off too early (a stranger, 2026-12-31). Now somebody has drawn him on it in chalk, and it rides along: at his speed, a third
// of a second behind in all that he does, over whatever else stands on those boards. Whoever draws has twelve pictures a second (EACH), and between two of them it only slides.
//
// `log` is what he did in the last ticks; all that it does is worked out from that, from where it is, and from the tick. How the wall is a sheet to draw on: chalk/wall.ts. The pen: chalk/hand.ts.

const EACH = 5, LATE = 20
/** So many ticks are kept, and for each of them so many numbers: where along the wall in a wide window and in one that is held upright; how high, how fast up, how far down in his knees; how fast, near a fall, loud; and Seen.fall. */
const KEPT = 32, WHAT = 9
/** Metres from the wall at which it is there, at which it is gone, and from which on nobody pays for anything. */
const NEAR = 40, GONE = 47, NOTHING = 60
/** And so far along it to either side the other drawings are there, plain ones from the second on. */
const SEEN = 33, PLAIN = 13

export interface OutsideMe {
  log: number[]
  /** Where it is, and how far beside that because it has nothing to stand on there; the way it looks; and since which tick it is drawn, 0: not at all. */
  x: number
  tall: number
  aside: number
  dir: 1 | -1
  on: number
  /** The ticks at which he came to stand, and at which it came to the edge at the gate; 0: neither. */
  stood: number
  edge: number
  edgeTall: number
  /** How far ahead of him it is, so that he does not hide it: in a wide window, and in one held upright. */
  lead: number
  leadTall: number
  /** Which of the things it is in, from which side it has come in, and through which of them it has been. */
  in: number
  from: number
  done: number[]
}

/** On the near part from the gate back, on the far part from the gate on. */
const { loop, shark, holes, stairs, gap } = first, { cat, canvas, bricks, pipe, washing, piano, ramp, wiped, fan } = second
const ORDER: readonly (readonly Thing[])[] = [[shark, piano, loop, holes, cat, washing, bricks, canvas, ramp, pipe, gap, wiped, stairs, fan], [holes, bricks, cat, ramp, shark, canvas, loop, washing, piano, wiped, pipe, stairs]]
/** Where the first of them ends: before that it needs room for itself. In the size of what is drawn. */
const FREE = 3.6
/** Metres from one of them to the next: there it stands when he stands, and does what it likes. */
const ROOM = 1.5
interface Stands { it: Thing; x: number; size: number }
function placed(lie: Lie): Stands[] {
  const out: Stands[] = []
  let x = -FREE * sizeAt(lie, 0)
  for (const it of ORDER[0]!) {
    const size = sizeAt(lie, x - it.half * 0.7)
    x -= it.half * size
    if (x - it.half * size < ENDS.from) break
    out.push({ it, x, size })
    x -= it.half * size + ROOM
  }
  x = FAR + FREE * sizeAt(lie, FAR)
  for (const it of ORDER[1]!) {
    const size = sizeAt(lie, x + 3), half = it.half * size + ROOM / 2
    x += half
    if (x + half > ENDS.to) break
    out.push({ it, x, size })
    x += half
  }
  return out
}
/** Whatever it rides over is pressed so much less than it is itself: it is the one to look at (seen in the second hand's). */
const QUIET = 0.68
/** So near to the end of the wall it comes: its nose is there. */
const NOSE = 2.15

const place = (s: State): V3 => s.fall?.him.at ?? s.ride.at
/** From where one looks at him as a rule, behind him and to his right, and past him on his left: there the wall is free, and there it rides. The same for a window that is held upright. */
const LOOKS = { wide: { back: 5.4, right: 3.5, past: -1.95 }, tall: { back: 6, right: 1.5, past: -1.75 } } as const
/** Before the gate it runs on ahead, from so many metres on, by such a part of what is left: or it would only have come to the edge when he is past it, and wave to nobody. */
const AHEAD = { from: 20, by: 0.65 }
/** How far ahead of the nearest point of the wall that is. */
function ahead([x, , z]: V3, yaw: number, near: number, { back, right, past }: (typeof LOOKS)['wide' | 'tall']): number {
  const [c, n] = [Math.cos(yaw), -Math.sin(yaw)], [ex, ez] = [x - c * back - n * right, z - n * back + c * right]
  const hits = looksAt(ex, ez, x - n * past - ex, z + c * past - ez), out = outOf(near), along = Math.cos(yaw) * out[1] + Math.sin(yaw) * out[0] > 0 ? 1 : -1
  const left = near < 1 ? -near : near - FAR, comes = along === (near < 1 ? 1 : -1), none = hits === null || hits < 1 !== near < 1
  // He comes to the gate, and looks past the end of the wall already: then it is as far from there as he is, but for so much, and is there first.
  if (comes && (left < 7 || (none && left < 30))) {
    const [gx, gz] = near < 1 ? ENDS.near : ENDS.beyond
    return along * (left - Math.min(30, Math.max(-6, Math.hypot(x - gx, z - gz) - FIRST)))
  }
  // With the wall on his right the eye changes sides when he is near it: there it is free behind him.
  return none ? (along > 0 ? 4 : 2.6) : Math.min(18, Math.max(-6, hits! - near))
}
/** Metres that he has still to go when it is at the gate. */
const FIRST = 13

/** It is saved with the run: a millimetre is enough. */
const short = (n: number): number => Math.round(n * 1000) / 1000
const nums = (n: number): number[] => new Array<number>(n).fill(0)
const outside = (lie: Lie, all: readonly Stands[]): Actor<OutsideMe> => {
  const inAt = (x: number): number => all.findIndex((t) => Math.abs(x - t.x) < t.it.half * t.size)
  const limit = (x: number, near: number): number => (near < 1 ? Math.min(-NOSE * sizeAt(lie, 0), Math.max(ENDS.from + 2, x)) : Math.max(FAR + NOSE * sizeAt(lie, FAR), Math.min(ENDS.to - 2, x)))
  const d = doing()
  let sink: Sink
  const pen = new Pen(laysOn(lie, () => sink)), seen: Seen = { up: 0, vy: 0, crouch: 0, v: 0, danger: 0, squeak: 0, fall: 0 }
  return {
    id: 'flips.outside', at: [GATE.x, F, GATE.z], wakes: 190, sudden: true,
    begin: () => ({ log: nums(KEPT * WHAT), x: 0, tall: 0, aside: 0, dir: 1, on: 0, stood: 0, edge: 0, edgeTall: 0, lead: 0, leadTall: 0, in: -1, from: 0, done: all.map(() => 0) }),
    step(me, s, w) {
      const p = place(s), r = s.ride
      if (edge(p[0], p[2]) > NOTHING || edge(p[0], p[2]) < 0 || r.kind !== 'wheel') return void (me.on = 0)
      const near = nearest(p[0], p[2], me.x)
      if (near.far > (me.on ? GONE : NEAR)) return void (me.on = 0)
      const fresh = !me.on || me.x < 1 !== near.x < 1
      // So far ahead of him that one sees it; and that changes only while he rolls, and slowly.
      const goes = Math.min(1, Math.abs(r.v) / 5), k = fresh ? 1 : 0.13 * goes
      if (fresh || s.tick % 4 === 0) {
        me.lead += (ahead(p, r.yaw, near.x, LOOKS.wide) - me.lead) * k
        me.leadTall += (ahead(p, r.yaw, near.x, LOOKS.tall) - me.leadTall) * k
      }
      const to = near.x < 1 ? 1 : FAR - 1, runs = (x: number): number => { const left = near.x < 1 ? -x : x - FAR; return left > 0 && left < AHEAD.from ? x + Math.sign(to - x) * (AHEAD.from - left) * AHEAD.by * soft(left, 0, 1) : x }
      const comes = near.x < 1 === me.dir > 0, wants = (lead: number): number => (comes ? runs(near.x + lead) : near.x + lead)
      // Once it is at the edge it stays there until he is really on his way back.
      const holds = (w_: number, edge_: number): number => (!edge_ ? w_ : near.x < 1 ? (w_ > -4 ? 1 : w_) : w_ < FAR + 4 ? FAR - 1 : w_)
      const wide_ = holds(wants(me.lead), fresh ? 0 : me.edge), tall_ = holds(wants(me.leadTall), fresh ? 0 : me.edgeTall)
      // Not faster than he, but for the dash to the gate: it rolls, and is never simply somewhere else.
      const most = fresh ? Infinity : (Math.abs(r.v) * 1.9 + 3) / 60, goes_ = (was: number, to_: number): number => was + Math.min(most, Math.max(-most, to_ - was))
      const x = goes_(me.x, limit(wide_, near.x)), tall = goes_(me.tall, limit(tall_, near.x))
      const at = (s.tick % KEPT) * WHAT, { log } = me
      if (fresh) {
        for (let i = 0; i < KEPT; i++) { log.fill(0, i * WHAT, (i + 1) * WHAT); log[i * WHAT] = x; log[i * WHAT + 1] = tall }
        Object.assign(me, { on: s.tick, stood: 0, edge: 0, edgeTall: 0, aside: 0, in: -1, dir: 1 })
        me.done.fill(0)
        say(s, 'scribble', 1, on(lie, x, 1), 0.5, 'chalk')
      }
      const high = r.air > 3 && !s.fall ? Math.max(0, p[1] - heightAt(w.land, p[0], p[2])) : 0
      log[at] = short(x); log[at + 1] = short(tall); log[at + 2] = short(high * 0.8); log[at + 3] = short(r.vy); log[at + 4] = short(r.crouch); log[at + 5] = short(r.v)
      log[at + 6] = short(r.danger); log[at + 7] = s.input.squeak ? 1 : 0; log[at + 8] = short(fallOf(s))
      me.x = x
      me.tall = tall
      // It looks the way he looks, if that is along the wall at all.
      const out = outOf(x), along = Math.cos(r.yaw) * out[1] + Math.sin(r.yaw) * out[0]
      if (Math.abs(along) > 0.25) me.dir = along > 0 ? 1 : -1
      const stands = Math.abs(r.v) < 0.35 && !r.air && !s.fall && !r.crouch && !s.input.squeak
      me.stood = stands ? me.stood || s.tick : 0
      // At the end of the wall, and it would like to go on.
      const past = (at_: number, w_: number): boolean => (near.x < 1 ? w_ > at_ + 0.02 && at_ > -NOSE - 0.5 : w_ < at_ - 0.02 && at_ < FAR + NOSE + 0.5)
      me.edge = past(x, wide_) ? me.edge || s.tick : 0
      me.edgeTall = past(tall, tall_) ? me.edgeTall || s.tick : 0
      // Nobody stands about in the mouth of a shark: it goes on to where the road is free, and is back beside him as soon as he rolls.
      const now = log[((s.tick - LATE + KEPT * 9) % KEPT) * WHAT]!, i = inAt(now + me.aside), t = all[i]
      if (me.stood && s.tick - me.stood > LATE + 15) {
        const home = t && t.x + Math.sign(now + me.aside - t.x || 1) * (t.it.half * t.size + ROOM / 2) - now
        if (home !== undefined) me.aside += Math.sign(home - me.aside) * Math.min(Math.abs(home - me.aside), 0.05)
      } else me.aside -= Math.sign(me.aside) * Math.min(Math.abs(me.aside), 0.05)
      if (i !== me.in) {
        const was = all[me.in]
        if (was && Math.sign(now + me.aside - was.x) !== me.from) me.done[me.in] = 1
        me.in = i
        me.from = t ? Math.sign(now + me.aside - t.x) : 0
      }
      // Whoever comes back finds everything whole again.
      if (s.tick % 32 === 0) for (const [j, o] of all.entries()) if (Math.abs(o.x - x) > SEEN) me.done[j] = 0
    },
    draw(me, to, s, shot, w) {
      if (!me.on || s.tick < me.on) return
      sink = to
      const n = Math.floor(s.tick / EACH), late = s.tick - LATE, { log } = me, row = (tick: number): number => ((tick + KEPT * 9) % KEPT) * WHAT
      // Its place slides, and what it does changes with the picture.
      const its = row(late - (s.tick % EACH)), x = stands(me, s.tick, upright(shot))
      if (!isWall(x)) return
      const i = all.findIndex((t) => Math.abs(x - t.x) < t.it.half * t.size), th = all[i], t = s.tick / 60, { dir } = me
      Object.assign(seen, { up: log[its + 2], vy: log[its + 3], crouch: log[its + 4], v: log[its + 5], danger: log[its + 6], squeak: log[its + 7], fall: log[its + 8] })
      // As large as the wall is high there.
      const size = th ? th.size : sizeAt(lie, x), riders = s.load ? pileOf(w, s).map(({ a }) => a.id) : NOBODY
      const slow = calm(d), v = seen.v * dir * Math.sign(Math.cos(s.ride.yaw) * outOf(x)[1] + Math.sin(s.ride.yaw) * outOf(x)[0] || 1), on_ = th ? ((x - th.x) / th.size) * dir : 0
      rolls(slow, { ...seen, v }, (x * dir) / size, t)
      const still = me.stood ? (s.tick - me.stood) / 60 - BORED.from : -1, edge_ = upright(shot) > 0.5 ? me.edgeTall : me.edge, edges = edge_ ? (s.tick - edge_ - LATE) / 60 : -1
      const plain = seen.fall === 0 && seen.up < 0.12
      const broken = !!th && me.done[i] === 1 && !!th.it.once
      if (th && plain && !broken) th.it.rides(d, on_, dir, n)
      // With a tower on its head it is drawn smaller, for all of it has to go under the edge; and what still does not is pressed together (draws).
      const less = Math.max(0.55, Math.min(1, HIGH / (4.2 + tower(s.hats, riders))))
      d.wide *= less
      d.high *= less
      pen.begin(n, 1)
      pen.left = me.on === s.tick ? 0 : (s.tick - me.on) * 1.5
      // From far away, or where it is small, only the lines that make it what it is.
      const far = nearest(shot.at[0], shot.at[2], x).far
      pen.thick = bold(far)
      pen.plain = far / size > 48
      // First what it is in the middle of, and that keeps out of its way.
      if (th) {
        pen.push(x, 0, 0, dir * size, size)
        wipes(pen, d)
        pen.pop()
        pen.press = QUIET
        pen.push(th.x, 0, 0, th.size)
        th.it.draw(pen, (x - th.x) / th.size, dir, n, me.done[i] === 1)
        pen.pop()
        pen.wiped = 0
        pen.press = 1
      }
      pen.push(x, 0, 0, dir * size, size)
      const slows = !edge_ && Math.abs(v) - Math.abs(log[row(late + 14) + 5]!)
      if (seen.fall > 0) falls(pen, d, seen.fall, t)
      else if (edges > 0) atTheEdge(d, edges)
      else if (still > 0 && !th) bored(pen, d, still)
      else if (slows && slows > 1.6 && plain && !th) { brakes(d, Math.min(1, slows / 3)); dust(pen, 0, 1, n) }
      if (seen.squeak && plain) cries(pen, d, t)
      if (plain && !(edges > 0.4) && d.only === 'all') { smear(pen, (Math.abs(v) * 0.42) / size, n); if (Math.abs(v) > 2) dust(pen, -2.2, 0.3, n) }
      if (edges > 0 && edges < 0.5) dust(pen, 0, 1, n)
      if (th?.it.sinks) pen.low = 0
      draws(pen, d, s.hats, riders, Math.sin(t * 2.1) * 0.4 + Math.min(1, Math.abs(v) / 9), HIGH)
      pen.pop()
    },
  }
}
/** How thick the chalk is for whoever is so many metres away. */
const bold = (far: number): number => 1 + 0.9 * between(far, 11, 34)
/** Where it is in the picture of that tick, in a window that is held upright so much. */
const stands = (me: OutsideMe, tick: number, tall: number): number => { const i = ((tick - LATE + KEPT * 9) % KEPT) * WHAT; return me.log[i]! + (me.log[i + 1]! - me.log[i]!) * tall + me.aside }
const NOBODY: readonly string[] = []
/** How much of a window held upright this is, 0 to 1. */
const upright = ({ w, h }: Shot): number => between(-w / Math.max(1, h), -1.3, -0.8)
/** In which part of a fall he is, and how far through it: Seen.fall. */
function fallOf(s: State): number {
  const f = s.fall
  if (!f) return 0
  const part = (n: number, from: number, to: number): number => n + Math.min(0.99, Math.max(0, (s.tick - from) / Math.max(1, to - from)))
  if (s.tick < f.still) return part(1, f.tick, Math.min(f.still, f.tick + 50))
  if (s.tick < f.up) return part(2, f.still, Math.min(f.up, f.still + 60))
  return s.tick < f.heave ? part(3, f.up, Math.min(f.heave, f.up + 60)) : part(4, f.heave, Math.min(f.on, f.heave + 40))
}

/** So many drawings there are of whatever stands there by itself, and each is drawn once: a hand that shivers begins again with the first. */
const DRAWN = 4
/** What else stands on the boards: all but what it is in the middle of. The road is drawn there as well. */
const boards = (lie: Lie, all: readonly Stands[]): Actor<Record<string, never>> => {
  const desk = new Sink(), pen = new Pen(laysOn(lie, () => desk)), dots: number[] = nums(8), kept = new Map<number, Float32Array>()
  /** The road in pieces of so many metres, with a small gap where one has set down the chalk anew. */
  const LONG = 3, roads = Math.ceil((ENDS.to - ENDS.from) / LONG)
  function road(k: number): void {
    const a = ENDS.from + k * LONG, from = a < 1 ? a : Math.max(a, FAR), to = Math.min(a + LONG - 0.08, a < 1 ? -0.1 : ENDS.to)
    if (to - from < 0.4 || !isWall(from)) return
    dots[0] = from; dots[2] = from + (to - from) * 0.33; dots[4] = from + (to - from) * 0.66; dots[6] = to
    for (const t of all) for (const [g, h] of t.it.gaps ?? []) if (t.x + g * t.size < to && t.x + h * t.size > from) pen.gap = { from: t.x + g * t.size, to: t.x + h * t.size }
    pen.line(dots, 1.7, 0.8)
  }
  /** Puts it there: drawn now, or as it was drawn before, if nothing of it depends on anybody. */
  function lay(sink: Sink, key: number, draw: () => void): void {
    let one = key < 0 ? undefined : kept.get(key)
    if (!one) {
      desk.clear()
      draw()
      one = desk.data.slice(0, desk.n)
      if (key >= 0) kept.set(key, one)
    }
    sink.room(one.length / FLOATS)
    sink.data.set(one, sink.n)
    sink.n += one.length
  }
  return {
    id: 'flips.boards', at: [GATE.x, F, GATE.z], wakes: 190,
    begin: () => ({}), step() {},
    draw(_me, sink, s, shot) {
      const [ex, , ez] = shot.at, far = edge(ex, ez)
      if (far > NOTHING || far < 0) return
      const it = s.cast['flips.outside'] as OutsideMe | undefined, eye = nearest(ex, ez, it?.x ?? 0), n = Math.floor(s.tick / EACH / 2), which = n % DRAWN
      const x = it?.on ? stands(it, s.tick, upright(shot)) : NaN
      all.forEach((t, i) => {
        const away = Math.abs(t.x - eye.x), on_ = (x - t.x) / t.size
        if (away > SEEN || t.x < 1 !== eye.x < 1 || Math.abs(on_) < t.it.half) return
        const plain = away > PLAIN || eye.far > PLAIN, done = it?.done[i] === 1, near = Math.abs(on_) < 9, dir = it?.dir ?? 1
        lay(sink, near ? -1 : ((i * DRAWN + which) * 2 + (plain ? 1 : 0)) * 4 + (done ? 2 : 0) + (dir > 0 ? 1 : 0), () => {
          pen.begin(near ? n : which, i + 2).plain = plain
          pen.thick = plain ? 1.5 : 1
          pen.press = QUIET
          pen.push(t.x, 0, 0, t.size)
          t.it.draw(pen, near ? on_ : -99 * dir, dir, near ? n * 2 : which * 2, done)
          pen.pop()
        })
      })
      for (let k = 0; k < roads; k++) {
        const a = ENDS.from + k * LONG
        if (Math.abs(a - eye.x) < SEEN && (a < 1) === (eye.x < 1)) lay(sink, 1e5 + k * DRAWN + which, () => { pen.begin(which, 60 + k); road(k) })
      }
    },
  }
}

const LIT: RGB = [2.6, 1.7, 0.75], DIM: RGB = [0.42, 0.17, 0.05], CORD: RGB = [0.03, 0.03, 0.05]
/** Metres from one bulb to the next, how large they are, ticks until the next one is bright, and every how many-th is. */
const BULBS = { apart: 1.25, r: 0.115, ticks: 7, nth: 4 } as const
/** What the bright ones throw on boards and grass: three pools that run along with them, those round it; so wide, and how bright. */
const POOL = { many: 3, r: 3.4, hue: [2.3, 1.35, 0.55] as V3 } as const
/** The bulbs along its edge: every fourth is bright, and the bright ones run to the gate from both sides. */
const bulbs = (lie: Lie): Actor<Record<string, never>> => {
  const { apart, r: R, ticks, nth } = BULBS
  /** Of each: how many-th it is from the gate, its middle, and which way out of the wall. */
  const all: { i: number; at: V3; go: readonly [number, number]; out: readonly [number, number] }[] = []
  for (const [from, to, k] of [[-0.5, ENDS.from, -1], [FAR + 0.5, ENDS.to, 1]] as const) for (let x = from, i = 0; (to - x) * k > 0; x += apart * k, i++) {
    const [px, , pz] = on(lie, x, 0, 0.16), out = outOf(x)
    all.push({ i, at: [px, topAt(lie, x) - 0.1, pz], go: [out[1], -out[0]], out })
  }
  const pools: Cone[] = Array.from({ length: POOL.many }, () => ({ at: [0, 0, 0], r: POOL.r, high: 1, hue: POOL.hue, air: 0 }))
  return {
    id: 'flips.bulbs', at: [GATE.x, F, GATE.z], wakes: 190,
    begin: () => ({}), step() {},
    lights(_me, s) {
      const it = s.cast['flips.outside'] as OutsideMe | undefined
      if (!it?.on) return DARK
      // From the gate outwards they lie so far apart, and all of them come nearer.
      const each = apart * nth, near = it.x < 1, runs = ((s.tick / ticks) * apart) % each, mid = near ? -it.x : it.x - FAR, first = Math.max(0, Math.round((mid + runs) / each - 1))
      pools.forEach((c, i) => {
        const d = Math.max(0.3, (first + i) * each - runs + 0.5), x = near ? Math.max(ENDS.from, -d) : Math.min(ENDS.to, FAR + d), [a, b, z] = on(lie, x, -0.4, 0.85)
        c.at = [a, b, z]
        c.high = topAt(lie, x) + 0.5 - b
      })
      return pools
    },
    draw(_me, sink, s, shot) {
      const [ex, , ez] = shot.at, far = edge(ex, ez)
      if (far > NOTHING || far < 0) return
      const run = Math.floor(s.tick / ticks)
      for (const { i, at: [x, y, z], go, out } of all) {
        const away = Math.hypot(x - ex, z - ez)
        if (away > SEEN + 8) continue
        const lit = (i + run) % nth === 0, c = lit ? LIT : DIM, r = lit ? R * 1.2 : R, n = away < 20 ? 8 : 5
        sink.room(n * 3 + 6)
        const rim = (k: number): void => {
          const a = Math.cos((k / n) * 6.2832) * r, b = Math.sin((k / n) * 6.2832) * r
          sink.corner(x + go[0] * a, y + b, z + go[1] * a, go[0] * a, b, go[1] * a, c, STUFF.glow)
        }
        for (let k = 0; k < n; k++) { sink.corner(x + out[0] * r, y, z + out[1] * r, out[0], 0, out[1], c, STUFF.glow); rim(k); rim(k + 1) }
        // The cord to the next one.
        const l = apart / 2, h = 0.02
        for (const [a, b] of CORDS) sink.corner(x + go[0] * a * l - out[0] * 0.1, y + 0.06 + b * h, z + go[1] * a * l - out[1] * 0.1, out[0], 0, out[1], CORD, STUFF.matt)
      }
    },
  }
}
const CORDS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const, DARK: readonly Cone[] = []

export function setOutside(site: Site): void {
  const lie = lieOf(site.land), all = placed(lie)
  // From inside the park nobody sees them: whoever is in there looks over the rim as ever.
  site.draw((s) => boarded(s, lie, [C.deep, C.dark]), { seen: 120, there: (s) => { const [x, , z] = place(s), e = edge(x, z); return e > -3 && e < NOTHING + 20 } })
  site.actor(outside(lie, all))
  site.actor(boards(lie, all))
  site.actor(bulbs(lie))
}
