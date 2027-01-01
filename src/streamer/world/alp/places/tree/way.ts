import { cross, type Sink } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, mix, rise } from '../../../land/noise'
import { say } from '../../../ride'
import { poise } from '../../../ride/body'
import { board } from '../../../ride/fling'
import type { Actor, Body, Eye, Frame, RGB, Site, State } from '../../../types'
import { bell, BELLS, type BellMe } from '../../bells'
import { add, axis, BELL, bitAt, FOOT, GIVES, longOf, LOW, mul, OVER, ACROSS_, sub, topAt, unit, type V3 } from './plan'
import { giveOf, shake, TWIG, type Gives } from './shaken'
import { paint } from './trunk'
import { BARE, backOf, vineLine } from './vine'
import type { Net } from './wood'

// The way up, and the ride down. Up: along the back of the honeysuckle, twice and a half round the trunk, out onto the low limb, over a branch that lies there to the limb with the bell, and out on that until it gives. When the bell rings the twig has bent
// under him like a board over water, and it throws him back: he turns in the air, comes down on the limb, and goes down it and round and round the trunk, and out between the roots.

type Land = (x: number, z: number) => number
export const RIDE = 'tree.ride', UP = 'tree.up', OUT = 'tree.out'
const END = longOf(BELL), GIVE = END - GIVES
/** Where on the limb with the bell the ride begins, and where the way comes onto it. */
const FROM = GIVE - 3, ON = 12.4

const steps = (a: number, b: number, by: number): number[] => { const n = Math.max(1, Math.round(Math.abs(b - a) / by)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)) }
/** The way up as far as the limb with the bell: round the trunk he goes as on a rail, for nobody can turn a wheel as short as that; but he has to keep upright, and W and S are his (`climber`). */
export const wayUp = (land: Land): V3[] => [...backOf(land).slice(1, -1), add(topAt(LOW, 7.7), [0, -0.05, 0.5]), ...[0.27, 0.6, 0.93].map((u) => add(ACROSS_[0], sub(ACROSS_[1], ACROSS_[0]), u)), topAt(BELL, ON + 1.8), topAt(BELL, ON + 4)]
/** And down: the limb, and then as he has come. */
export const wayDown = (land: Land): V3[] => [...steps(FROM, ON + 6, 2).map((d) => topAt(BELL, d)), ...wayUp(land).reverse().slice(0, -2)]

/** Where it is worn bare. */
export function bare(net: Net, land: Land): void {
  const tone = (i: number): RGB => { const k = 0.86 + 0.2 * hills(i * 0.45, 2, 9); return [BARE[0] * k, BARE[1] * k, BARE[2] * k] }, edge = (at: V3, n: V3): RGB => paint(at[0], at[1], at[2], n, 1, land(at[0], at[2]))
  const vine = vineLine(land).slice(4)
  net.strip(vine.map(({ at, r }) => [at[0], at[1] + r, at[2]]), { r: (i) => vine[i]!.r, half: (i) => 0.42 + 0.1 * hills(i * 0.5, 7, 3), bare: tone, edge })
  const low = steps(6.4, 10, 0.6), top = steps(3, END, 0.7)
  net.strip(low.map((d) => topAt(LOW, d)), { r: (i) => bitAt(LOW, low[i]!).r, half: (i) => 0.45 + 0.12 * hills(i * 0.5, 9, 3), bare: tone, edge })
  net.strip(top.map((d) => topAt(BELL, d)), { r: (i) => bitAt(BELL, top[i]!).r, half: (i) => Math.min(0.5, bitAt(BELL, top[i]!).r * 0.62) * (1 + 0.2 * hills(i * 0.5, 4, 3)), bare: tone, edge, gives: (i) => clamp((top[i]! - GIVE) / GIVES) })
}

/** A floor along a line, level from side to side, for the wheel alone. */
function floor(s: Sink, line: readonly V3[], half: (i: number) => number, lift = 0.02): void {
  const at = line.map((p, i): [V3, V3] => { const side = unit(cross(sub(line[Math.min(i + 1, line.length - 1)]!, line[Math.max(i - 1, 0)]!), [0, 1, 0])), o = add(p, [0, 1, 0], lift); return [add(o, side, -half(i)), add(o, side, half(i))] })
  for (let i = 1; i < at.length; i++) { const [[a, d], [b, c]] = [at[i - 1]!, at[i]!], n = unit(cross(sub(d, a), sub(b, a))); s.quad(a, b, c, d, n[1] < 0 ? mul(n, -1) : n, [0.5, 0.5, 0.5], 0) }
}

// ---- the twig

interface TwigMe extends Gives { /** The tick at which it began to bend under him, and the one at which it lets go; 0: it hangs there. */ loads: number; flies: number; from: V3; yaw: number; /** How far it had given when he stopped on it. */ sinks?: number }
/** Ticks. `LAUGHS`: when it rings for the first time he has so long for it before it gives. */
const LOADS = 34, FLIES_ = 58, HIGH = 6.5, LAUGHS = 78
/** Where the top of it is, `u` of its length out, when its end has gone so far. */
const twigTop = (give: V3, u: number): V3 => add(topAt(BELL, GIVE + GIVES * u), give, u * u)
/** So much of it he is out on it: 0 where it begins to give, 1 at its end; null: he is not on it. */
export function outOn(s: State): number | null {
  const a = bitAt(BELL, GIVE).at, b = bitAt(BELL, END).at, w: V3 = [b[0] - a[0], 0, b[2] - a[2]], d = sub(s.ride.at, a), l = Math.hypot(w[0], w[2]), u = (d[0] * w[0] + d[2] * w[2]) / (l * l)
  return u > 0 && u < 1.15 && Math.abs(d[0] * w[2] - d[2] * w[0]) / l < 1.5 && Math.abs(s.ride.at[1] - twigTop(giveOf(s), Math.min(u, 1))[1]) < 1.7 ? u : null
}
const PIECES = 7
/** Under him it goes down, the farther out the deeper, and swings when he has gone. */
const SOFT = { stiff: 46, damp: 3.4, gives: 5.2 }
function bends(me: TwigMe, s: State): void {
  const u = s.ride.kind === 'wheel' && s.ride.air < 4 && !s.fall && !s.held ? outOn(s) : null
  const wants: V3 = u !== null ? [0, -SOFT.gives * u * u - 0.3 * u, 0] : [0.12 * Math.sin(s.tick * 0.021), 0.1 * Math.sin(s.tick * 0.027), 0.1 * Math.sin(s.tick * 0.018)]
  me.giveV = [0, 1, 2].map((k) => me.giveV[k]! + (SOFT.stiff * (wants[k]! - me.give[k]!) - SOFT.damp * me.giveV[k]!) / 60) as unknown as V3
  me.give = add(me.give, me.giveV, 1 / 60)
}
const twig: Actor<TwigMe> = {
  id: TWIG, at: bitAt(BELL, END).at, wakes: 160, seen: 0,
  begin: () => ({ give: [0, 0, 0], giveV: [0, 0, 0], loads: 0, flies: 0, from: [0, 0, 0], yaw: 0 }),
  step(me, s, w) {
    const r = s.ride
    if (!me.loads) bends(me, s)
    if (r.kind !== 'wheel') return
    if (!me.loads && !me.flies) {
      const rang = (s.cast[`${BELLS}tree`] as BellMe | undefined)?.rang, u = outOn(s)
      if (!rang || s.tick - rang > 2 || u === null || s.held || s.fall || (s.rail && s.rail.id !== OUT)) return
      s.rail = null
      const first = s.moments.some((m) => m.kind === 'bell' && m.what === 'tree' && m.tick === rang && m.weight > 3)
      Object.assign(me, { loads: s.tick + (first ? LAUGHS : 0), from: r.at, yaw: r.yaw, sinks: me.give[1] })
      s.held = TWIG
      say(s, 'twig-bends', 2, r.at, 0.8, TWIG)
    }
    if (s.held !== TWIG) { me.loads = me.flies = 0; return }
    Object.assign(r, { v: 0, side: 0, vy: 0, air: 0, lean: r.lean * 0.9, leanV: 0, crouch: 0, wait: null, danger: 0, trouble: 0 })
    const p = poise(r)
    if (me.loads) {
      // It goes down and down, and one thinks it breaks.
      const t = Math.max(0, (s.tick - me.loads) / LOADS), from = Math.min(0, me.sinks ?? 0), deep = -from + (6.4 + from) * rise(0, 1, t)
      me.give = [0, -deep, 0]
      me.giveV = [0, 0, 0]
      const u = 0.9, top = twigTop(me.give, u), k = rise(0, 0.5, t)
      r.at = add(mul([me.from[0], me.from[1] + (me.give[1] - from) * 0.8 * (1 - k), me.from[2]], 1 - k), top, k)
      p.squash = 0.9 * t
      p.squashV = 0
      if (t < 1) return
      Object.assign(me, { loads: 0, flies: s.tick, from: r.at })
      me.giveV = [0, 62, 0]
      shake(s, r.at, 0.8)
      say(s, 'twig-throws', 5, r.at, 1, TWIG)
    }
    // Over himself, half round, and down onto the limb with his face the way the ride goes.
    const t = (s.tick - me.flies) / FLIES_, to = topAt(BELL, FROM), from = me.from
    if (t >= 1) {
      me.flies = 0
      s.held = null
      r.at = to
      board(w, s, RIDE, 7)
      p.squash = 0.8
      return
    }
    const up = 4 * t * (1 - t), next = topAt(BELL, FROM - 2), way = Math.atan2(to[2] - next[2], next[0] - to[0]), turn = Math.atan2(Math.sin(way - me.yaw), Math.cos(way - me.yaw))
    r.at = [mix(from[0], to[0], t), mix(from[1], to[1], t) + up * HIGH, mix(from[2], to[2], t)]
    r.yaw = me.yaw + turn * rise(0.1, 0.9, t)
    r.up = [0, 1, 0]
    r.air = 9
    r.turn += 0.16
    p.squash = -0.35 * Math.sin(t * Math.PI)
    p.glee = 1
  },
  // As pieces that lie one behind the other, each where it has gone.
  body(me) {
    if (me.loads || me.flies) return []
    const v = me.giveV, out: Body[] = []
    for (let i = 0; i < PIECES; i++) {
      const [u0, u1] = [i / PIECES, (i + 1) / PIECES], a = twigTop(me.give, u0), b = twigTop(me.give, u1), x = unit(sub(b, a)), z = unit(cross(x, [0, 1, 0])), y = cross(z, x), u = (u0 + u1) / 2, half = mix(0.95, 0.72, u)
      const f: Frame = { o: add(mul(add(a, b), 0.5), y, -0.2), x, y, z }
      out.push({ shape: 'box', f, half: [Math.hypot(...sub(b, a)) / 2 + 0.12, 0.2, half], floor: 'wood', v: mul(v, u * u) })
    }
    return out
  },
  draw() {},
}

// ---- up

/** Out on the limb he is led too, or a beginner never gets there; but the thinner it is the more it takes to stay upright. It begins so many metres out. */
const OUT_FROM = ON + 3
const CLIMB = { up: 5.4, back: 4, soft: 0.055 }, DOWN = { slow: 5.5, as: 8, fast: 10.5, soft: 0.07 }
/** Ticks of a hop, and how high. */
const HOP = 26, LEAP = 0.95
/** On the honeysuckle W and S are as good as on the ground, a little slower, and whoever holds neither stands; going down W hurries and S holds back. Space is a hop, for nobody jumps off a tree by mistake. */
const climber: Actor<{ v: number; hop: number; was: boolean }> = {
  id: 'tree.climber', at: axis(10), wakes: 90, seen: 0,
  begin: () => ({ v: 0, hop: 0, was: false }),
  step(me, s) {
    const { rail } = s, r = s.ride
    if (!rail || (rail.id !== UP && rail.id !== RIDE && rail.id !== OUT) || r.kind !== 'wheel') { me.hop = 0; return }
    const { drive, jump } = s.input, up = rail.id !== RIDE, u = rail.id === OUT ? clamp((OUT_FROM + rail.along - GIVE) / GIVES) : 0
    // Who rolls backwards past its foot only rolls by.
    if (rail.id === UP && rail.since === s.tick && drive < 0) { s.rail = null; say(s, 'off', 1, r.at, 0, UP); return }
    if (rail.since >= s.tick - 1) me.v = up ? Math.max(3, rail.v) : rail.v
    const to = up ? (drive > 0 ? CLIMB.up * (1 - 0.3 * u) * drive : CLIMB.back * drive) : drive > 0 ? DOWN.fast : drive < 0 ? DOWN.slow : DOWN.as
    me.v += (to - me.v) * (up ? CLIMB.soft : DOWN.soft)
    rail.v = me.v
    if (jump && !me.was && !me.hop && s.tick - rail.since > 20) { me.hop = s.tick; say(s, 'jump', 1, r.at, 0.4) }
    me.was = jump
    const t = me.hop ? (s.tick - me.hop) / HOP : 0, hop = t < 1 ? LEAP * 4 * t * (1 - t) : 0
    // Where the twig has gone he goes along. (The engine lets this fade by so much before it takes it.)
    if (u) rail.off = mul(add(mul(giveOf(s), u * u), [0, hop, 0]), Math.exp(7 / 60))
    else if (me.hop) rail.off = [rail.off[0], hop, rail.off[2]]
    if (!me.hop) return
    poise(r).squash = t < 1 ? -0.3 * Math.sin(t * Math.PI) : 0.45
    if (t >= 1) { me.hop = 0; say(s, 'land', 1, r.at, 0.15) }
  },
  draw() {},
}

// ---- how one sees it

const ROUND = (p: V3): number => { const o = axis(p[1] - FOOT[1]); return Math.atan2(p[2] - o[2], p[0] - o[0]) }
/** It goes round the trunk with him, up and down, from outside and a little behind: from one side one had not seen him for half of each turn, and the swing hung before the lens. */
function rounds(s: State, shape: number): Eye | null {
  const id = s.rail?.id
  if (id !== UP && id !== RIDE) return null
  const { at } = s.ride, h = at[1] - FOOT[1], o = axis(h), far = Math.hypot(at[0] - o[0], at[2] - o[2]), down = id === RIDE
  if (h < 0.5 || h > 21.4 || far > (down ? 8.4 : 7.4)) return null
  const a = ROUND(at) + (down ? 0.7 : -0.62), r = far + (shape < 1 ? 11 : 9.2), y = at[1] + (down ? 3.4 : 2.4)
  return { at: [o[0] + Math.cos(a) * r, y, o[2] + Math.sin(a) * r], aim: add(at, [0, down ? 1.8 : 2.3, 0]), up: [0, 1, 0], wide: 0.86, on: add(at, [0, 2, 0]) }
}
/** Out on the limb: from the side of the valley, so that one sees how high it is. */
function walks(s: State, shape: number): Eye | null {
  if ((s.rail && s.rail.id !== OUT) || s.fall) return null
  const { at } = s.ride, a = topAt(BELL, ON), b = topAt(BELL, END), w = sub(b, a), l = Math.hypot(w[0], w[2]), u = ((at[0] - a[0]) * w[0] + (at[2] - a[2]) * w[2]) / (l * l), off = Math.abs((at[0] - a[0]) * w[2] - (at[2] - a[2]) * w[0]) / l
  // While it bends, and as he flies, the eye stays where it is behind him: so the bell that has rung is in the picture, and then his face as he comes.
  if (s.held !== TWIG && (u < 0.02 || u > 1.15 || off > 3 || at[1] < 64)) return null
  const x: V3 = [w[0] / l, 0, w[2] / l], z: V3 = [-x[2], 0, x[0]], back = shape < 1 ? 11 : 9.4
  // The twig goes down with him, and the eye does not: it would look at him through the limb.
  const over = s.held === TWIG ? Math.max(0, b[1] - at[1]) : 0
  return { at: add(add(add(at, x, -back * 0.74), z, back * 0.5), [0, 1, 0], 4 + over * 1.15), aim: add(add(at, x, 4 - 0.4 * over), [0, 1, 0], 1.7 + over * 0.25), up: [0, 1, 0], wide: 0.92, on: add(at, [0, 2, 0]) }
}
/** Down the limb: behind him. */
const runs = (s: State, shape: number): Eye | null => (s.rail?.id === RIDE && s.ride.at[1] > FOOT[1] + 14 ? walksDown(s.ride.at, shape) : null)
function walksDown(at: V3, shape: number): Eye {
  const o = axis(18), x = unit([o[0] - at[0], 0, o[2] - at[2]]), z: V3 = [-x[2], 0, x[0]]
  return { at: add(add(add(at, x, shape < 1 ? -10 : -8), z, -3.4), [0, 1, 0], 3.6), aim: add(add(at, x, 5), [0, 1, 0], 1), up: [0, 1, 0], wide: 0.98, on: add(at, [0, 2, 0]) }
}

export function ways(site: Site): void {
  const up = wayUp(site.land)
  // What he rolls on: the back of it, as level as a wheel needs it.
  site.draw((s) => {
    floor(s, backOf(site.land), () => 0.78)
    floor(s, steps(3.5, 12.5, 0.8).map((d) => topAt(LOW, d)), () => 0.85)
    floor(s, [add(ACROSS_[0], sub(ACROSS_[1], ACROSS_[0]), -0.06), ACROSS_[0], ACROSS_[1], add(ACROSS_[0], sub(ACROSS_[1], ACROSS_[0]), 1.08)], () => 0.5, 0.05)
    floor(s, steps(2, GIVE + 0.3, 0.8).map((d) => topAt(BELL, d)), (i) => mix(1.5, 1.05, rise(10, 44, i)))
  }, { solid: 'only', floor: 'wood' })
  site.rail({ id: UP, kind: 'slide', points: up, reach: 2.2, speed: 0.8, keen: 0.22, floor: 'wood' })
  site.rail({ id: OUT, kind: 'slide', points: steps(OUT_FROM, END - 0.2, 2).map((d) => topAt(BELL, d)), reach: 1.7, speed: 0.6, keen: 0.4, floor: 'wood' })
  site.actor(climber)
  site.way({ id: 'limb', points: steps(ON + 3, END + 1, 2).map((d) => topAt(BELL, d)), pull: 3.4 })
  site.rail({ id: RIDE, kind: 'slide', points: wayDown(site.land), reach: 1.8, speed: 1, push: 8, wide: 0.3, floor: 'wood' })
  site.actor(twig)
  const tip = bitAt(OVER, longOf(OVER)).at
  bell(site, { id: 'tree', at: tip, note: 7, on: (s) => ({ at: add(tip, giveOf(s), 0.58 ** 2), yaw: 0 }) })
  const mid = axis(11)
  site.lens({ id: 'tree.climb', at: mid, half: [9, 12.5, 9], blend: 1.1, eye: rounds })
  site.lens({ id: 'tree.limb', at: [-168, 76, -13], half: [22, 15, 22], blend: 1, eye: walks })
  site.lens({ id: 'tree.ride', at: [-178, 62, -24], half: [30, 24, 30], blend: 0.8, eye: runs })
  const foot = up[0]!, next = up[3]!
  site.spot('climb', foot[0] - (next[0] - foot[0]) * 1.2, foot[2] - (next[2] - foot[2]) * 1.2, Math.atan2(foot[2] - next[2], next[0] - foot[0]))
  const on = topAt(BELL, ON + 6), out = topAt(BELL, ON + 12)
  site.spot('limb', on[0], on[2], Math.atan2(on[2] - out[2], out[0] - on[0]), on[1] + 0.05)
}
