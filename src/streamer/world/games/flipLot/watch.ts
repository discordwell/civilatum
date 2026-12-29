import { clamp, TAU } from '../../../roll/math'
import { cannon } from '../../places/flips/cannon'
import { canvas } from '../../places/flips/canvas'
import { edge, F, PINS } from '../../places/flips/plan'
import { best } from '../../places/flips/scenery'
import { pinsActor, type PinsState } from '../../places/flips/pins'
import { BIGPIN } from '../../places/flips/toys'
import { frameOf, G, heart } from '../../ride/cars'
import { throwOut } from '../../ride/thrown'
import { toFrame } from '../../ride/turns'
import { say } from '../../ride/moments'
import type { Car, Input, State, World } from '../../types'
import { downSide } from './boing'
import { has, landing } from './bugs'
import * as go from './go'
import type { Did, Go } from './go'
import { sentOn } from './evening'
import { juryOf } from './jury'
import { clearPins } from './lead'
import { arms, backIn, flying, OUT, outward, waits } from './out'
import { EVENING, type Evening } from './state'
import { meet, moveOn } from './toys'
import { granted } from './wish'

// Everything that happens to him in a go becomes a word and points.

export function started(r: Evening, s: State): void {
  if (r.go) return
  r.go = go.begin(s.tick)
  Object.assign(r, { flips: 0, halves: 0, slid: 0, downed: 0, late: -1, show: null })
  s.moments.push({ tick: s.tick, kind: 'go', weight: 1, at: s.ride.at, power: 0 })
}

/** After the engine's tick. */
export function watch(r: Evening, s: State, w: World, key: Input): void {
  const c = s.ride as Car
  const fall = flying(s)
  // It waits until he is out of it.
  if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fetched') && r.last && r.last.name.includes('BUCKET')) moveOn(r, s)
  if (!r.go && r.phase === 'play' && !r.over && (s.fall ? fall : c.air > 14 || s.rail || s.held)) started(r, s)
  const g = r.go
  if (g) {
    const did = (what: Did) => go.did(g, what, s.tick)
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'boing' && m.what === canvas.id) {
        if (sentOn(r)) {
          // Down before the first pin, however high it threw him.
          const fast = clamp(((PINS.x - 3 - c.at[0]) * G) / (2 * Math.max(8, c.vy)), 5, 15)
          Object.assign(c, { v: fast * Math.cos(c.yaw), side: fast * Math.sin(c.yaw) })
          r.idle = 0
        } else if ((key.drive ?? 0) > 0) onward(c)
        c.vy = landing(s, c, c.vy / 1.1, c.vy, r.flips + r.halves > 0)
      }
      if (m.kind === 'trampoline' && m.what === canvas.id) {
        const down = downSide(frameOf(c), [0, 1, 0])
        if (down !== 'wheels' && down !== 'side') did(down)
        did('boing')
      } else if (m.kind === 'trampoline' && m.what === 'him') did('boing')
      else if (m.kind === 'bang') did('cannon')
      else if (m.kind === 'bucket') did('bucket')
      else if (m.kind === 'off' && m.what === 'flips.loop') did('loop')
    }
    meet(r, s, did)
    turns(r, g, c, s)
    pins(r, s, w, did)
    if (!s.fall) crash(r, s, w, c, did)
    const at = s.fall ? s.fall.him.at : heart(c)
    g.high = Math.max(g.high, at[1] - F - 1.4)
    if (!g.words.length && c.air > 90) did('up')
  }
  if (!s.fall && s.act?.kind === 'bucket') s.act = null
  if (s.fall) {
    // Two ears look out of the cannon.
    if (fall && s.held === cannon.id) s.act = s.act?.kind === 'ears' ? s.act : { kind: 'ears', tick: s.tick }
    else if (fall) {
      arms(w, s, fall, key)
      if (g) alone(r, s, g, fall)
      backOver(s, fall)
      if (g && backIn(s, fall, c)) go.did(g, 'car', s.tick)
    } else if (s.tick < s.fall.up || s.fall.still === s.tick) {
      // In the bucket he sits as one sits in a bucket.
      if (s.act?.kind !== 'bucket' && r.phase !== 'won') s.act = s.moments.some((m) => m.tick === s.tick && m.kind === 'bucket') ? { kind: 'bucket', tick: s.tick } : null
      // The first time one has to see them.
      waits(w, s, s.fall, key, r.was.key, r.seen ? 0 : (r.told || (r.show ? s.tick : -OUT.first)) + OUT.first)
    }
  }
  const rolls = !s.fall && !s.held && !s.rail && c.air < 4
  r.was.ground = rolls ? r.was.ground + 1 : 0
  if (g && ((s.fall && s.fall.still <= s.tick) || r.was.ground > 60)) over(r, s, w, g)
}

/** A pin is down when it lies, and can fall again when it has hopped home. */
function pins(r: Evening, s: State, w: World, did: (what: Did) => void): void {
  const lies = s.loose.filter((l) => w.loose[l.i].kind === BIGPIN && toFrame(l.q, l.at).y[1] < 0.75).map((l) => l.i)
  // One that thinks about it longer than the go lasted is nobody's.
  const { late } = s.cast[pinsActor.id] as PinsState
  if (late && late.at < r.go!.from) r.late = late.i
  for (const i of lies) if (!r.pins.includes(i) && i !== r.late) {
    did('pin')
    if (++r.downed % 10 === 0) did('strike')
  }
  r.pins = lies
}

/** Flips and spins, as soon as they are round. */
function turns(r: Evening, g: Go, c: Car, s: State): void {
  if (s.fall) return
  const [flip, twirl] = c.trick
  const [n, h] = [Math.floor((Math.abs(flip) + 0.7) / TAU), Math.floor((Math.abs(twirl) + 0.5) / (TAU / 2))]
  if (n > r.flips) go.did(g, flip > 0 ? 'back' : 'front', s.tick)
  if (h > r.halves) go.did(g, h > 1 ? 'around' : 'behind', s.tick)
  r.flips = n
  r.halves = h
}

/** Into the pins at speed: they fly, and he flies out. From so many m/s on, by the evening. */
const THROWS = [9.5, 7.5, 5]
function crash(r: Evening, s: State, w: World, c: Car, did: (what: Did) => void): void {
  const fast = Math.hypot(...r.was.v)
  // Who has only just sat down stays in his seat. Every evening it takes less to throw him out, as long as that is what the third wants to see.
  const loose = r.wish === 'fly' && !r.seen ? Math.min(r.round, 2) : 0
  if (fast < THROWS[loose]! || s.held || s.tick < r.sat) return
  const h = heart(c)
  const hit = s.loose.some((l) => w.loose[l.i].kind === BIGPIN && !r.pins.includes(l.i) && l.quiet === 0 && Math.hypot(l.at[0] - h[0], l.at[2] - h[2]) < 5.5 && Math.abs(l.at[1] - h[1]) < 5)
  if (!hit) return
  const v = r.was.v
  throwOut(s, c, v, { at: c.at, n: [-1, 0, 0], hard: 9, floor: 'road' })
  // It stops dead and stands on its nose for it. He does not: over all of them.
  const k = loose ? Math.max(0.96, 11 / fast) : 0.96
  s.fall!.him.v = [v[0] * k, 8.8, v[2] * k]
  Object.assign(c, { v: -2.5, side: 0, vy: 4.5, air: 8, spin: [0.6, 0.8, -4.5] })
  did('without')
}

/** Without the car: how far, and on his belly. */
function alone(r: Evening, s: State, g: Go, f: NonNullable<State['fall']>): void {
  const { at, v } = f.him, was = r.was.him
  if (!was) return
  const d = Math.hypot(at[0] - was[0], at[2] - was[2])
  if (d < 3) g.far += d
  if (g.far > 8 && !g.n.without) go.did(g, 'without', s.tick)
  if (Math.abs(v[1]) < 1.2 && Math.abs(at[1] - was[1]) < 0.06 && !s.held) r.slid += d
  if (r.slid > 5 && !g.n.brakes) go.did(g, 'brakes', s.tick)
}

/** Nobody lands outside: over the rim it blows from the sea. */
function backOver(s: State, f: NonNullable<State['fall']>): void {
  const { him } = f, [x, y, z] = him.at
  if (edge(x, z) < 1.5 || y < F + 1.5) return
  const [ox, oz] = outward(x, z)
  // The further out, the harder.
  const out = him.v[0] * ox + him.v[2] * oz, back = Math.min(0, -3 - (edge(x, z) - 1.5) * 1.5 - out) * 0.14
  him.v = [him.v[0] + ox * back, him.v[1], him.v[2] + oz * back]
}

/** It is over: he sits, or it has rolled for a second. The jury has a look at it. */
function over(r: Evening, s: State, w: World, g: Go): void {
  if (!s.fall && go.counts(g) && r.phase === 'play') go.did(g, 'wheels', s.tick)
  r.go = null
  if (!go.counts(g)) return
  const points = go.points(g), had = r.total >= r.target
  r.total += points
  // That is as many as the second one asked for: nobody had said so (2026-12-29).
  if (!had && r.total >= r.target) {
    say(s, 'enough', 4, s.fall?.him.at ?? s.ride.at)
    for (const d of juryOf(s)?.ducks ?? []) d.hopV = 5
    for (const l of r.letters) if (l.mode === 'down') l.v = [l.v[0], 8, l.v[2]]
  }
  // For running over a pin nobody lifts a paddle.
  if (!s.fall && points < 250) return
  if (has(s, 'everythingKickflip')) for (const x of g.words) x.text = 'KICKFLIP'
  const got = !r.seen && granted(r.wish, g, r.round)
  r.last = { name: go.name(g), points, times: go.times(g), tick: s.tick, got }
  if (!r.best || points > r.best.points) {
    r.best = { name: r.last.name, points }
    best(s, r.last.name, points)
  }
  if (got) r.seen = true
  r.show = { tick: s.tick, marks: [10, Math.min(10, Math.floor(points / EVENING.mark)), 0], got }
  if (s.fall) {
    clearPins(r, s, w, s.fall.him.at)
    // Until they are down.
    if (r.sinks.length) r.show.tick += 14
  }
  say(s, 'trick', points > 6000 ? 5 : points > 2500 ? 4 : 3, s.fall?.him.at ?? s.ride.at, points, r.last.name)
}

/** With W the canvas sends one on, fast enough for the pins. */
export function onward(c: Car): void {
  const fast = Math.hypot(c.v, c.side)
  if (fast < 2 || fast > ON) return
  c.v *= ON / fast
  c.side *= ON / fast
}
const ON = 12.4
