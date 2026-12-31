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
import { boarded, boards as wallsOf, ENDS, FAR, HIGH, isWall, laysOn, lieOf, looksAt, nearest, on, outOf, sizeAt, topAt, type Lie } from './chalk/wall'
import { edge, F, GATE } from './plan'
import { C } from './shapes'

// The rim from outside had been ten seconds of dark boards for whoever turned off too early (a stranger, 2026-12-31). Now somebody has drawn him on it in chalk, and it rides along: at his speed, a third
// of a second behind in all that he does, over whatever else stands on those boards. Whoever draws has twelve pictures a second (EACH), and between two of them it only slides.
//
// `log` is what he did in the last ticks; all that it does is worked out from that, from where it is, and from the tick. How the wall is a sheet to draw on: chalk/wall.ts. The pen: chalk/hand.ts.

const EACH = 5, LATE = 20
/** So many ticks are kept, and for each of them so many numbers: where along the wall in a wide window and in one that is held upright; how high, how fast up, how far down in his knees; how fast along the wall,
 * near a fall, loud; Seen.fall; and the way he looked. */
const KEPT = 40, WHAT = 10
/** Ticks for which one sees it turn round, and squeak. */
const TURNS = 9, CRIES = 22
/** Metres from the wall at which it is there, at which it is gone, and from which on nobody pays for anything. */
const NEAR = 40, GONE = 47, NOTHING = 60
/** And so far along it to either side the other drawings are there, plain ones from the second on. */
const SEEN = 33, PLAIN = 13

/** It in a window of one shape: in one that is held upright it has to be farther ahead of him, or one would not see it. */
interface Track {
  /** Where along the wall, and how far beside that because it has nothing to stand on there; how far ahead of him that is. */
  x: number
  aside: number
  lead: number
  /** The tick at which it came to the edge at the gate, 0: it is not there. */
  edge: number
  /** Which of the things it is in, from which side it has come in, and through which of them it has been. */
  in: number
  from: number
  done: number[]
}
export interface OutsideMe {
  log: number[]
  /** Since which tick it is drawn, 0: not at all; and since when he stands, 0: he does not. */
  on: number
  stood: number
  /** When he squeaked last: one sees it for as long as it takes to see it, however short it was. */
  cried: number
  /** The way he looks, along the wall. */
  dir: 1 | -1
  tracks: [wide: Track, tall: Track]
}

/** On the near part from the gate back, on the far part from the gate on. From the ring road one sees best what is third to sixth on the near part: before the second there are daisies, and beside the first he is in the way
 * himself (a stranger had missed the shark there, 2026-12-31). */
const { loop, shark, holes, stairs, gap } = first, { cat, canvas, bricks, pipe, washing, piano, ramp, wiped, fan } = second
const ORDER: readonly (readonly Thing[])[] = [[cat, holes, loop, shark, piano, washing, bricks, canvas, ramp, pipe, gap, wiped, stairs, fan], [cat, bricks, fan, shark, ramp, loop, washing, piano, canvas, wiped, holes, stairs]]
/** Where the first of them ends: before that it needs room for itself. In the size of what is drawn. */
const FREE = 3.6
/** Metres from one of them to the next: there it stands when he stands, and does what it likes. */
const ROOM = 2.3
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

/** As long as the park is a grey plan of itself nobody has drawn on it, and nobody has hung up a lamp. */
const planned = (s: State): boolean => (s.finish?.flips ?? 1) < 0.5
const place = (s: State): V3 => s.fall?.him.at ?? s.ride.at
/** From where one looks at him as a rule, behind him and to his right, and past him on his left: there the wall is free, and there it rides. The same for a window that is held upright. */
const LOOKS = [{ back: 5.4, right: 3.5, past: -1.95, dash: 20 }, { back: 6, right: 1.5, past: -2.15, dash: 10 }] as const
/** Before the gate it runs on ahead, from so many metres on (`dash`), by such a part of what is left: or it would only have come to the edge when he is past it, and wave to nobody. */
const AHEAD = 0.65
/** How much of the way he looks is along the wall there: 1 all of it, -1 the other way. */
const alongIt = (yaw: number, x: number): number => { const out = outOf(x); return Math.cos(yaw) * out[1] + Math.sin(yaw) * out[0] }
/** How far ahead of the nearest point of the wall that is. */
function ahead([x, , z]: V3, yaw: number, near: number, { back, right, past }: (typeof LOOKS)[number]): number {
  const [c, n] = [Math.cos(yaw), -Math.sin(yaw)], [ex, ez] = [x - c * back - n * right, z - n * back + c * right]
  const hits = looksAt(ex, ez, x - n * past - ex, z + c * past - ez), along = alongIt(yaw, near) > 0 ? 1 : -1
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
const row = (tick: number): number => ((tick + KEPT * 9) % KEPT) * WHAT
const outside = (lie: Lie, all: readonly Stands[]): Actor<OutsideMe> => {
  const inAt = (x: number): number => all.findIndex((t) => Math.abs(x - t.x) < t.it.half * t.size)
  const near_ = -NOSE * sizeAt(lie, 0), far_ = FAR + NOSE * sizeAt(lie, FAR)
  const limit = (x: number, near: number): number => (near < 1 ? Math.min(near_, Math.max(ENDS.from + 2, x)) : Math.max(far_, Math.min(ENDS.to - 2, x)))
  const track = (): Track => ({ x: 0, aside: 0, lead: 0, edge: 0, in: -1, from: 0, done: all.map(() => 0) })
  /** On along the wall by a tick, to where one sees it; `k`: how much of what it is not far enough ahead it makes up for now. */
  function goes(me: Track, s: State, [x, z]: readonly [number, number], near: number, look: (typeof LOOKS)[number], k: number, dir: 1 | -1): void {
    const { yaw, v } = s.ride
    if (k) me.lead += (ahead([x, 0, z], yaw, near, look) - me.lead) * k
    let wants = near + me.lead
    const left = near < 1 ? -wants : wants - FAR, by = near < 1 ? 1 : -1
    if (near < 1 === dir > 0 && left > 0 && left < look.dash) wants += by * (look.dash - left) * AHEAD * soft(left, 0, 1)
    // Once it is at the edge it stays there until he is really on his way back.
    if (me.edge && (near < 1 ? wants > -4 : wants < FAR + 4)) wants = near < 1 ? 1 : FAR - 1
    // Not faster than he, but for the dash to the gate: it rolls, and is never simply somewhere else.
    const most = k === 1 ? Infinity : (Math.abs(v) * 1.9 + 3) / 60, to = limit(wants, near)
    me.x += Math.min(most, Math.max(-most, to - me.x))
    // At the end of the wall, and it would like to go on.
    const end = near < 1 ? near_ : far_
    me.edge = Math.abs(me.x - end) < 0.02 && (wants - end) * by > 0.02 ? me.edge || s.tick : 0
  }
  /** Nobody stands about in the mouth of a shark: when he stands it goes on to where the road is free, and is back beside him as soon as he rolls. `now`: where it is in the picture. */
  function finds(me: Track, now: number, stands: boolean, tick: number): void {
    const t = all[inAt(now + me.aside)], home = !stands ? 0 : t ? t.x + (Math.sign(now + me.aside - t.x) || 1) * (t.it.half * t.size + ROOM / 2) - now : me.aside
    me.aside += Math.sign(home - me.aside) * Math.min(Math.abs(home - me.aside), 0.05)
    const at = now + me.aside, i = inAt(at), was = all[me.in]
    if (i !== me.in) {
      if (was && Math.sign(at - was.x) !== me.from) me.done[me.in] = 1
      me.in = i
      me.from = i < 0 ? 0 : Math.sign(at - all[i]!.x)
    }
    // Whoever comes back finds everything whole again.
    if (tick % 32 === 0) for (const [j, o] of all.entries()) if (Math.abs(o.x - at) > SEEN) me.done[j] = 0
  }
  const d = doing()
  let sink: Sink
  const walls = wallsOf(lie), pen = new Pen(laysOn(lie, () => sink)), seen: Seen = { up: 0, vy: 0, crouch: 0, v: 0, danger: 0, squeak: 0, fall: 0 }
  return {
    id: 'flips.outside', at: [GATE.x, F, GATE.z], wakes: 190, sudden: true,
    // The boards are paint, and no ray finds them: from over the rim the eye had looked at the back of them for a second (2026-12-31).
    hides: (me) => (me.on ? walls : []),
    begin: () => ({ log: nums(KEPT * WHAT), on: 0, stood: 0, cried: -99, dir: 1, tracks: [track(), track()] }),
    step(me, s, w) {
      const p = place(s), r = s.ride, off = edge(p[0], p[2]), { log, tracks } = me
      if (off > NOTHING || off < 0 || r.kind !== 'wheel' || planned(s)) return void (me.on = 0)
      const near = nearest(p[0], p[2], tracks[0].x)
      if (near.far > (me.on ? GONE : NEAR)) return void (me.on = 0)
      const fresh = !me.on || tracks[0].x < 1 !== near.x < 1, along = alongIt(r.yaw, near.x)
      if (Math.abs(along) > 0.25 || fresh) me.dir = along > 0 ? 1 : -1
      if (fresh) for (const t of tracks) Object.assign(t, { ...track(), x: t.x })
      // So far ahead of him that one sees it; and that changes only while he rolls, and slowly.
      const k = fresh ? 1 : s.tick % 4 ? 0 : 0.13 * Math.min(1, Math.abs(r.v) / 5)
      tracks.forEach((t, i) => goes(t, s, [p[0], p[2]], near.x, LOOKS[i]!, k, me.dir))
      if (s.input.squeak) me.cried = s.tick
      const high = r.air > 3 && !s.fall ? Math.max(0, p[1] - heightAt(w.land, p[0], p[2])) : 0
      const now = [tracks[0].x, tracks[1].x, high * 1.1, r.vy, r.crouch, r.v * Math.sign(along), r.danger, s.tick - me.cried < CRIES ? 1 : 0, fallOf(s), me.dir].map(short)
      if (fresh) {
        Object.assign(me, { on: s.tick, stood: 0 })
        for (let i = 0; i < KEPT; i++) now.forEach((v, j) => { log[i * WHAT + j] = j < 2 || j === 9 ? v : 0 })
        say(s, 'scribble', 1, on(lie, tracks[0].x, 1), 0.5, 'chalk')
      }
      now.forEach((v, j) => { log[row(s.tick) + j] = v })
      const stands = Math.abs(r.v) < 0.35 && !r.air && !s.fall && !r.crouch && !s.input.squeak
      me.stood = stands ? me.stood || s.tick : 0
      tracks.forEach((t, i) => finds(t, log[row(s.tick - LATE) + i]!, me.stood > 0 && s.tick - me.stood > LATE + 15, s.tick))
    },
    draw(me, to, s, shot, w) {
      if (!me.on || s.tick < me.on) return
      sink = to
      const { log } = me, n = Math.floor(s.tick / EACH), late = s.tick - LATE, its = row(late - (s.tick % EACH)), track = me.tracks[upright(shot)]!
      // Its place slides, and what it does changes with the picture.
      const x = stands(me, s.tick, shot), i = inAt(x), th = all[i], t = s.tick / 60, dir = log[its + 9]! < 0 ? -1 : 1
      if (!isWall(x)) return
      Object.assign(seen, { up: log[its + 2], vy: log[its + 3], crouch: log[its + 4], v: log[its + 5]! * dir, danger: log[its + 6], squeak: log[its + 7], fall: log[its + 8] })
      // As large as the wall is high there.
      const size = th ? th.size : sizeAt(lie, x), riders = s.load ? pileOf(w, s).map(({ a }) => a.id) : NOBODY
      const { v } = seen, on_ = th ? ((x - th.x) / th.size) * dir : 0, done = !!th && track.done[i] === 1
      rolls(calm(d), seen, (x * dir) / size, t)
      const still = me.stood ? (s.tick - me.stood) / 60 - BORED.from : -1, edges = track.edge ? (s.tick - track.edge - LATE) / 60 : -1
      const plain = seen.fall === 0 && seen.up < 0.12
      if (th && plain && !(done && th.it.once)) th.it.rides(d, on_, dir, n)
      // With a tower on its head it is drawn smaller, for all of it has to go under the edge; and what still does not is pressed together (draws).
      const less = Math.max(0.55, Math.min(1, HIGH / (4.2 + tower(s.hats, riders))))
      // Half way round it is thin, and looks at us.
      const round = log[row(late - (s.tick % EACH) - TURNS) + 9]! < 0 !== dir < 0
      if (round) d.front = true
      d.wide *= round ? less * 0.6 : less
      d.high *= less
      pen.begin(n, 1)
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
        th.it.draw(pen, (x - th.x) / th.size, dir, n, done)
        pen.pop()
        pen.wiped = 0
        pen.press = 1
      }
      // Somebody is only just drawing it, line by line: the wheel first.
      pen.left = (s.tick - me.on) * 1.5
      pen.push(x, 0, 0, dir * size, size)
      const slows = !track.edge && Math.abs(v) - Math.abs(log[row(late + 14) + 5]!)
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
/** Where it is in the picture of that tick. */
const stands = (me: OutsideMe, tick: number, shot: Shot): number => me.log[row(tick - LATE) + upright(shot)]! + me.tracks[upright(shot)]!.aside
const NOBODY: readonly string[] = []
/** Which of its tracks a window of this shape shows: the second is for one that is held upright. */
const upright = ({ w, h }: Shot): 0 | 1 => (w < h * 1.05 ? 1 : 0)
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
    for (const t of all) for (const [g, h] of t.it.gaps ?? []) if (t.x + g * t.size < to && t.x + h * t.size > from) pen.gaps.push(t.x + g * t.size, t.x + h * t.size)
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
      if (far > NOTHING || far < 0 || planned(s)) return
      const it = s.cast['flips.outside'] as OutsideMe | undefined, eye = nearest(ex, ez, it?.tracks[0].x ?? 0), n = Math.floor(s.tick / EACH / 2), which = n % DRAWN
      const x = it?.on ? stands(it, s.tick, shot) : NaN, dir = it && it.log[row(s.tick - LATE) + 9]! < 0 ? -1 : 1
      all.forEach((t, i) => {
        const away = Math.abs(t.x - eye.x), on_ = (x - t.x) / t.size
        if (away > SEEN || t.x < 1 !== eye.x < 1 || Math.abs(on_) < t.it.half) return
        const plain = away > PLAIN || eye.far > PLAIN, done = it?.tracks[upright(shot)]!.done[i] === 1, near = Math.abs(on_) < 9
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

const LIT: RGB = [2.6, 1.7, 0.75], DIM: RGB = [0.24, 0.09, 0.03], TIP: RGB = [0.95, 0.46, 0.16], CORD: RGB = [0.03, 0.03, 0.05]
/** Metres from one bulb to the next, how large they are, ticks until the next one is bright, and every how many-th is. */
const BULBS = { apart: 1.25, r: 0.115, ticks: 7, nth: 4 } as const
/** What the bright ones throw on boards and grass: three pools that run along with them, those round it; so wide, and how bright. */
const POOL = { many: 3, r: 3.4, hue: [1.9, 1.05, 0.42] as V3 } as const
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
      const each = apart * nth, { x: at } = it.tracks[0], near = at < 1, runs = ((s.tick / ticks) * apart) % each, mid = near ? -at : at - FAR, first = Math.max(0, Math.round((mid + runs) / each - 1))
      pools.forEach((c, i) => {
        const d = Math.max(0.3, (first + i) * each - runs + 0.5), x = near ? Math.max(ENDS.from, -d) : Math.min(ENDS.to, FAR + d), [a, b, z] = on(lie, x, -0.4, 0.85)
        c.at = [a, b, z]
        c.high = topAt(lie, x) + 0.5 - b
      })
      return pools
    },
    draw(_me, sink, s, shot) {
      const [ex, , ez] = shot.at, far = edge(ex, ez)
      if (far > NOTHING || far < 0 || planned(s)) return
      const run = Math.floor(s.tick / ticks)
      for (const { i, at: [x, y, z], go, out } of all) {
        const away = Math.hypot(x - ex, z - ez)
        if (away > SEEN + 8) continue
        const lit = (i + run) % nth === 0, c = lit ? LIT : DIM, r = lit ? R * 1.2 : R, n = away < 13 ? 14 : away < 24 ? 8 : 5, middle = lit ? LIT : TIP
        sink.room(n * 3 + 6)
        const rim = (k: number): void => {
          const a = Math.cos((k / n) * 6.2832) * r, b = Math.sin((k / n) * 6.2832) * r
          sink.corner(x + go[0] * a, y + b, z + go[1] * a, go[0] * a, b, go[1] * a, c, STUFF.glow)
        }
        for (let k = 0; k < n; k++) { sink.corner(x + out[0] * r + go[0] * r * 0.2, y + r * 0.25, z + out[1] * r + go[1] * r * 0.2, out[0], 0, out[1], middle, STUFF.glow); rim(k); rim(k + 1) }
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
