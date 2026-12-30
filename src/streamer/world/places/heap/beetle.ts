import { add, atIn, ball, box, cross, dirIn, hex, mul, Sink, stamp, sub, turned, unit } from '../../../deadwatch/ending/mesh'
import { line } from '../../../roll/props/kit'
import { cone } from '../../../roll/props'
import { hatOf } from '../../hero/hats'
import { say } from '../../ride'
import type { Actor, Frame, Site, State, V3, World } from '../../types'
import { BALL, crumpled, flat, meets, onTrack, rolled, ROUND, trackOf, type Pressed, type Track } from './ball'
import { bed } from './way/bed'
import { overTrack } from './way/over'

// He believes that it belongs up there. Every time he has got his ball to the top, a new one comes out of the sky, misses the
// basket and knocks his down the road. He looks at you, holds his hat, and runs after it.

export const BEETLE = 'heap.beetle'
type Does = 'stands' | 'runs' | 'pushes' | 'sets' | 'thanks'
export interface Beetle {
  does: Does
  since: number
  /** Metres up the wide way: he, and his ball; how fast it rolls, and how far it has rolled in all. */
  at: number
  ball: number
  v: number
  rolled: number
  /** To the right of the road's middle: his ball, and he behind it. */
  aside: number
  mine: number
  /** Metres that he was helped with this ball, the last tick of help, and how often he was helped to the top. */
  helped: number
  help: number
  times: number
  legs: number
  feelers: number
  pressed: (Pressed & { rolled: number }) | null
  now: number
}
export const beetleOf = (s: State): Beetle | undefined => s.cast[BEETLE] as Beetle | undefined

const V = { down: 12, runs: 11, alone: 4.2, helped: 6.5 }
/** Where his ball comes to rest, down at the foot, and up at the end of the road. */
const FOOT = 26
const LANE = 1.7
/** How high his ball flies where the road is gone, and how high he does. */
const HOPS = { ball: 5.2, his: 2.6 }
/** Up there it lies beside the way to the gate, on the mountain's side: on the way itself it stood before whoever came up. */
const ASIDE = -9.4
const DT = 1 / 60
/** He gets his hat for it only if he has pushed so many metres. */
const EARNED = 90

const road = (w: World): Track => trackOf(w.ways['heap.wide']!)
/** Where his ball lies when it has got there, for whoever throws at it. */
export const summit = (w: World): V3 => {
  const t = road(w)
  return add(onTrack(t, t.long - 2.5, ASIDE).at, [0, BALL, 0])
}
/** It is up there and he has looked at it long enough: now. */
export const ready = (s: State): boolean => {
  const me = beetleOf(s)
  return me?.does === 'sets' && s.tick - me.since > 330
}
/** Another ball has hit his. */
export function knocked(s: State): void {
  const me = beetleOf(s)
  if (!me) return
  Object.assign(me, { does: 'stands', since: s.tick, v: 3, helped: 0 })
  say(s, 'crump', 3, s.ride.at)
}

const begin = (): Beetle => ({ does: 'sets', since: -400, at: 1e3, ball: 1e3, v: 0, rolled: 0, aside: ASIDE, mine: 0, helped: 0, help: -1e4, times: 0, legs: 0, feelers: 0,
  pressed: null, now: 0 })

const actor: Actor<Beetle> = {
  id: BEETLE, at: [0, 30, 0], wakes: 1e9, seen: 260, begin,
  step(me, s, w) {
    me.now = s.tick
    const t = road(w)
    const top = t.long - 2.5
    if (me.ball > top) [me.ball, me.at] = [top, top - 4.4]
    const age = s.tick - me.since
    const to = (does: Does): void => void Object.assign(me, { does, since: s.tick })
    const was = me.ball
    const helps = s.tick - me.help < 12

    if (me.does === 'stands' || me.does === 'runs') {
      // Down it goes. For a second he only watches.
      const goal = me.ball > FOOT + 12 ? -V.down : -Math.max(0.6, (me.ball - FOOT) * 0.9)
      me.v = me.ball > FOOT ? me.v + (goal - me.v) * 1.6 * DT : 0
      me.aside += (LANE - me.aside) * 0.8 * DT
      if (me.does === 'stands' && age > 75) to('runs')
      if (me.does === 'runs') {
        const gap = me.at - me.ball
        me.at -= Math.min(V.runs, Math.max(2.5, gap * 1.4)) * DT
        me.mine += (me.aside + (gap < 9 ? -2.6 : 0) - me.mine) * 1.8 * DT
        // Round it, and there he is below it.
        if (!me.v && me.at < me.ball - 3.4) to('pushes')
        else if (gap < 3 && !me.v) me.at -= 3 * DT
      }
    } else if (me.does === 'pushes') {
      const want = helps ? V.helped : V.alone
      me.v += (want - me.v) * 1.5 * DT
      if (helps) me.helped += me.v * DT
      // It is round, and does not want to go where one pushes it.
      const wander = Math.sin(me.ball * 0.11) * 0.9 + Math.sin(me.ball * 0.23 + 2) * 0.6
      me.aside += ((helps ? 0.4 + wander : LANE) - me.aside) * 1.1 * DT
      const beside = helps ? me.aside + (me.mine > me.aside ? 2.5 : -2.5) : me.aside
      me.mine += (beside - me.mine) * 3 * DT
      me.at = me.ball - (helps ? 2.4 : 3.1)
      if (me.ball >= top) {
        me.v = 0
        to(me.helped > EARNED ? 'thanks' : 'sets')
        say(s, 'up there', 2, onTrack(t, me.ball).at)
      }
    } else {
      me.v = 0
      me.aside += (ASIDE - me.aside) * 2 * DT
      me.mine += (ASIDE + 0.4 - me.mine) * 2 * DT
      me.at += (top - 4.4 - me.at) * 2 * DT
      if (me.does === 'thanks' && age === 170) gives(me, s, w)
      if (me.does === 'thanks' && age > 260) to('sets')
    }
    me.ball += me.v * DT
    me.rolled += me.ball - was
    me.legs += (me.does === 'runs' ? 0.36 : me.does === 'pushes' ? 0.045 * Math.abs(me.v) : 0)
    me.feelers = Math.max(0, me.feelers - 1)
    touches(me, s, w, t)
  },
  where: (me, w) => onTrack(road(w), me.at).at,
  heard(me) {
    me.feelers = 70
  },
  draw(me, sink, s, shot) {
    const w = worlds.get(s)
    if (w) paint(sink, me, road(w), s, shot.at)
  },
}
/** Whose map a state is being played on: draw is not told. */
const worlds = new WeakMap<State, World>()

/** He and the ball: it rolls over him, or he leans on it and pushes, or he is in its way. */
function touches(me: Beetle, s: State, w: World, t: Track): void {
  worlds.set(s, w)
  const { at, go } = overTrack(t, me.ball, me.aside, HOPS.ball)
  const o = add(at, [0, BALL, 0])
  const down = me.v < 0 ? mul(go, -1) : go
  if (me.pressed) {
    // He gets up with his face to where he was going, up the road or down it.
    me.pressed.yaw = Math.atan2(-go[2], go[0]) + (Math.cos(me.pressed.yaw) * go[0] - Math.sin(me.pressed.yaw) * go[2] < 0 ? Math.PI : 0)
    if (flat(me.pressed, s, w, o, down, Math.abs(me.rolled - me.pressed.rolled))) me.pressed = null
    return
  }
  const hit = me.v < -4 ? meets(s, o, down, -me.v, BEETLE) : null
  if (hit) {
    me.pressed = { ...hit, rolled: me.rolled, bed: bed(w, hit.from, down, ROUND) }
    return
  }
  const r = s.ride
  if (r.kind !== 'wheel' || s.held || s.fall || s.rail) return
  const [dx, dz] = [r.at[0] - o[0], r.at[2] - o[2]]
  const far = Math.hypot(dx, dz) || 1
  const near = BALL + 0.75 - far
  if (near <= 0 || Math.abs(r.at[1] + 1 - o[1]) > 2.6) return
  let n: V3 = [dx / far, 0, dz / far]
  // From below, and with a will: he stays behind it, and slips to the side only where he leans on its edge.
  const below = n[0] * go[0] + n[2] * go[2] < -0.5 && me.does === 'pushes'
  if (below) {
    const over = n[2] * go[0] - n[0] * go[2]
    const k = Math.abs(over) > 0.62 ? 0.8 : 0.12
    n = unit([-go[0] - go[2] * over * k, 0, -go[2] + go[0] * over * k])
  }
  r.at = [r.at[0] + n[0] * near, r.at[1], r.at[2] + n[2] * near]
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
  const into = -(n[0] * (ahead[0] * r.v - go[0] * me.v) + n[2] * (ahead[2] * r.v - go[2] * me.v))
  if (into > 0) {
    if (into > 2.5) say(s, 'crump', 2, r.at, Math.min(1, into / 8))
    r.v += into * (n[0] * ahead[0] + n[2] * ahead[2])
  }
  if (s.input.drive <= 0) return
  if (below) me.help = s.tick
  // Where it lies in his way he slips past it, to the side on which he is.
  else r.side = Math.sign(n[2] * ahead[0] - n[0] * ahead[2] || 1) * 2.6
}

/** His own hat, onto the head of whoever helped him. From then on he wears a cone. */
function gives(me: Beetle, s: State, w: World): void {
  me.times++
  if (s.found.includes('top')) return
  s.found.push('top')
  s.hats.push('top')
  s.sway.push([0, 0])
  s.swayV.push([0, 0])
  say(s, 'hat', 4, onTrack(road(w), me.at, me.mine).at, 1, 'top')
}

// ---- what he looks like

const shell = hex(0x26346b), sheen = hex(0x3f5bb0), belly = hex(0x1b1f3c), leg = hex(0x2a2140), white = hex(0xfff5d7), black = hex(0x1b1426), nose = hex(0x5a74c8)

function paint(sink: Sink, me: Beetle, t: Track, s: State, eye: V3): void {
  const b = overTrack(t, me.ball, me.aside, HOPS.ball)
  crumpled(sink, rolled(add(b.at, [0, BALL * 0.97, 0]), b.go, me.rolled))
  const { at, go } = overTrack(t, Math.max(0.5, me.at), me.mine, HOPS.his)
  const up = unit(cross(cross(go, [0, 1, 0]), go))
  const upward = Math.atan2(-go[2], go[0])
  const far = Math.hypot(at[0] - eye[0], at[2] - eye[2]) > 38
  const age = (s.tick - me.since) / 60
  const his = s.fall ? s.fall.him.at : s.ride.at
  const seen = Math.atan2(at[2] - his[2], his[0] - at[0])
  const close = Math.hypot(his[0] - at[0], his[2] - at[2]) < 16
  const beat = me.legs * 6.283
  if (me.does === 'thanks') {
    // Up onto his ball; once round on it; then down again, without his hat.
    const u = Math.min(1, age / 0.5), d = Math.max(0, Math.min(1, (age - 3.5) / 0.5))
    const high = (u - d) * BALL * 1.95 + Math.sin(Math.PI * Math.min(1, u)) * 1.2 * (1 - d)
    const o = add(add(at, sub(b.at, at), u - d), [0, 1, 0], Math.max(0, high))
    const turns = upward + Math.max(0, Math.min(1, (age - 0.7) / 1.5)) * 2 * Math.PI
    const bow = Math.max(0, Math.sin(Math.max(0, Math.min(1, (age - 2.4) / 0.9)) * Math.PI))
    return body(sink, turned(o, age > 2.2 ? seen : turns, 0, -bow * 0.5), { beat: 0, nod: bow * 0.4, look: 0, tip: bow, feelers: 1, far, hat: age > 2.8 && !hatless(s, me) ? null : hatWorn(me, s) })
  }
  if (me.does === 'pushes') {
    // Backwards, head down, his hind legs on it, as they do.
    const f = turned(add(at, up, 0.55), upward + Math.PI, 0, -0.62)
    return body(sink, f, { beat, nod: -0.25, look: close ? Math.sin(s.tick / 40) * 0.5 : 0, tip: 0, feelers: me.feelers / 70, far, hat: hatWorn(me, s), hind: true })
  }
  if (me.does === 'runs') {
    const hop = Math.abs(Math.sin(beat)) * 0.32
    const passes = close && Math.abs(his[1] - at[1]) < 4
    const f = turned(add(at, up, hop), upward + Math.PI, 0, Math.sin(beat) * 0.12 - Math.asin(go[1]))
    return body(sink, f, { beat, nod: 0.1, look: 0, tip: passes ? 1 : 0, feelers: 0.2, far, hat: hatWorn(me, s), holds: true })
  }
  if (me.does === 'stands') {
    // He watches it go, all the way. Then he looks at you.
    const [x, z] = [b.at[0] - at[0], b.at[2] - at[2]]
    const yaw = age < 0.75 ? Math.atan2(-z, x) : seen
    return body(sink, turned(at, yaw), { beat: 0, nod: 0, look: 0, tip: 0, feelers: 0, far, hat: hatWorn(me, s) })
  }
  // It is up there. He gives it a turn, steps back, and looks.
  const [x, z] = [b.at[0] - at[0], b.at[2] - at[2]]
  const cock = Math.sin(age * 1.3) * 0.18
  body(sink, turned(at, Math.atan2(-z, x), cock * 0.4), { beat: 0, nod: -0.16 + 0.1 * Math.sin(age * 2), look: cock * 2, tip: 0, feelers: 0.6 + me.feelers / 70, far, hat: hatWorn(me, s) })
}
const hatless = (s: State, me: Beetle): boolean => me.times === 0 && !s.found.includes('top')
const hatWorn = (me: Beetle, s: State): 'top' | 'cone' => (me.times > 0 && s.found.includes('top') ? 'cone' : 'top')

interface Pose { beat: number; nod: number; look: number; tip: number; feelers: number; hat: 'top' | 'cone' | null; hind?: boolean; holds?: boolean; far?: boolean }

/** He, 2.6 m long, on y 0, facing +x. */
function body(s: Sink, f: Frame, p: Pose): void {
  // Round enough for where he is.
  const n = (sides: number): number => (p.far ? Math.ceil(sides / 2.6) : sides)
  const at = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  const part = (o: V3, yaw = 0, roll = 0): Frame => {
    const g = turned([0, 0, 0], yaw, 0, roll)
    return { o: atIn(f, o), x: dirIn(f, g.x), y: dirIn(f, g.y), z: dirIn(f, g.z) }
  }
  // Two wing cases with a line between them, and under them a belly.
  for (const z of [-1, 1]) ball(s, part([-0.35, 1.04, 0.09 * z], 0.05 * z), [1.22, 0.86, 0.82], z < 0 ? shell : hex(0x2b3b78), 1, n(18), 0, 0.62)
  ball(s, part([-0.3, 0.98, 0]), [1.12, 0.5, 0.78], belly, 0, n(14), 0.45, 1)
  box(s, part([-0.35, 1.89, 0]), [0.8, 0.03, 0.028], belly)
  for (const z of [-1, 1]) ball(s, part([-0.05, 1.68, 0.36 * z], 0, 0.15), [0.42, 0.06, 0.1], sheen, 3, n(8))
  ball(s, part([0.78, 1.06, 0]), [0.56, 0.62, 0.78], shell, 1, n(16))
  // His head goes where he looks.
  const h = part([1.24, 1.12, 0], p.look, p.nod)
  const on = (x: number, y: number, z: number): V3 => atIn(h, [x, y, z])
  const face = (o: V3): Frame => ({ ...h, o })
  ball(s, face(on(0.18, 0, 0)), [0.48, 0.44, 0.52], shell, 1, n(14))
  ball(s, face(on(0.5, -0.2, 0)), [0.3, 0.14, 0.44], nose, 1, n(12))
  for (const z of [-1, 1]) {
    ball(s, face(on(0.42, 0.28, 0.24 * z)), [0.2, 0.25, 0.2], white, 0, n(12))
    ball(s, face(on(0.57, 0.27, 0.22 * z)), [0.08, 0.12, 0.09], black, 0, n(8))
    // Feelers with a little fan at the end: up when he hears something.
    const [a, b] = [on(0.5, 0.05, 0.42 * z), on(0.85, 0.22 + p.feelers * 0.5, (0.72 - p.feelers * 0.12) * z)]
    line(s, h, sub3(h, a), sub3(h, b), 0.035, leg)
    ball(s, face(b), [0.13, 0.06, 0.1], hex(0xe58437), 0, n(8))
  }
  // Six legs: three and three in turn.
  for (const z of [-1, 1]) for (const i of [0, 1, 2]) {
    const phase = p.beat + (i % 2 ? Math.PI : 0) + (z > 0 ? Math.PI : 0)
    const root: V3 = [0.75 - i * 0.68, 0.78, 0.6 * z]
    let foot: V3 = [0.95 - i * 0.95 + Math.cos(phase) * 0.34, Math.max(0, Math.sin(phase)) * 0.34, 1.42 * z]
    let knee: V3 = [0.85 - i * 0.8 + Math.cos(phase) * 0.12, 1.12, 1.16 * z]
    if (p.hind && i === 2) [foot, knee] = [[-1.75 + Math.cos(phase) * 0.2, 1.7 + Math.sin(phase) * 0.35, 0.62 * z], [-1.35, 1.15, 1.02 * z]]
    if (p.holds && i === 0 && z > 0) [foot, knee] = [[0.95, 2.05 + p.tip * 0.8, 0.52], [1.05, 1.5, 1.05]]
    line(s, f, root, knee, 0.11, leg)
    line(s, f, knee, foot, 0.085, leg)
    ball(s, part(foot), [0.13, 0.1, 0.13], leg, 0, n(8))
  }
  if (!p.hat) return
  const brim: Frame = { ...h, o: add(on(-0.02, 0.4, 0), h.y, p.tip * 0.75) }
  if (!hats[p.hat]) {
    const part = hats[p.hat] = new Sink()
    if (p.hat === 'top') hatOf('top').draw(part)
    else cone(part)
  }
  stamp(s, hats[p.hat]!, brim, p.hat === 'top' ? 0.85 : 0.8)
}
const hats: { top?: Sink; cone?: Sink } = {}
const sub3 = (h: Frame, p: V3): V3 => {
  const d = sub(p, h.o)
  return [d[0] * h.x[0] + d[1] * h.x[1] + d[2] * h.x[2], d[0] * h.y[0] + d[1] * h.y[1] + d[2] * h.y[2], d[0] * h.z[0] + d[1] * h.z[1] + d[2] * h.z[2]]
}

export function beetle(site: Site): void {
  site.actor(actor)
}
