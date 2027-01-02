import { add, atIn, ball, cross, mix3, mul, smooth, turned, unit, within, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { spin } from '../../roll/cheese'
import { pair, standing, type Pose } from '../../roll/pose'
import { bone } from '../../world/hero/bones'
import { lightAt, towards } from '../../world/alp/hours'
import { AGARIC } from '../../world/alp/places/wood/plan'
import { MILL, onMill, onWheel, WHEEL } from '../../world/alp/places/brook/works'
import { DOOR, FLOOR } from '../../world/alp/places/yard/stone'
import { GREG } from '../../world/alp/places/meadow/plan'
import { LANTERNS } from '../../world/alp/lanterns'
import { ALP as OF } from '../../world/alp/stuff'
import { hero, type HeroFrames } from '../../world/hero'
import { FACES } from '../../world/hero/faces'
import { tower } from '../../world/hero/hats'
import { mouse } from '../../world/hero/mouse'
import { UPRIGHT } from '../../world/hero/rolls'
import { drawWheel } from '../../world/hero/wheel'
import { himself } from '../../world/land/stage'
import type { Shot, State, World } from '../../world/types'
import { REVEALS } from '../steam/Reveal'
import { framed, stands, type Scene } from './scene'

const TAU = Math.PI * 2, RAD = Math.PI / 180
/** To the right, as an eye at so many degrees round a point sees it; and the yaw of whoever goes there. */
const right = (deg: number): V3 => [Math.sin(deg * RAD), 0, -Math.cos(deg * RAD)]
const goes = (v: V3): number => Math.atan2(-v[2], v[0])
const ground = (w: World, p: V3, from = 30): V3 => [p[0], w.solid.under(p[0], p[1] + from, p[2])?.y ?? p[1], p[2]]
/** 0 before `a`, 1 after `b`. */
const part = (f: number, a: number, b: number): number => smooth(Math.min(1, Math.max(0, (f - a) / (b - a))))
const line = (f: number, a: number, b: number): number => Math.min(1, Math.max(0, (f - a) / (b - a)))

/** His cheese, when he is not on it: its middle. */
const cheese = (sink: Sink, s: State, o: V3, yaw: number, roll: number, lean = 0): void => drawWheel(sink, s, within(turned(o, yaw, lean), { ...spin(roll), o: [0, 0, 0] }), 1)
/** He without it, with his soles at the origin of `f`, as `p` has him. */
function posed(sink: Sink, s: State, f: Frame, p: Pose, shot: Shot, frames: HeroFrames = {}): HeroFrames {
  const lid = mouse(sink, { ...s, act: null, foot: f }, f, p, 1, shot, frames)
  tower(sink, s, lid, frames.body)
  return frames
}
/** Arms in the air, legs still running. */
const falls = (t: number): Pose => {
  const w = Math.sin(t * 21), k = Math.sin(t * 27)
  return { ...standing(), ...FACES.scream, yaw: 0, turn: 0, up: 0.95, nod: 0.3, hands: pair(-0.1, 1.25 + 0.14 * w, 1.05), arms: 0.92, feet: [[0.4 * k, 0.24, -0.4], [-0.4 * k, 0.24, 0.4]], toes: [0.4, -0.4], ears: 1, curl: 0.3, lift: -0.6, wag: 1 }
}

// ---- Gary's boss

const MUSHROOM: V3 = [AGARIC[0], 73, AGARIC[1]], WOOD = 30, IN = right(WOOD), CAP = 4.95
/** A tie. Somebody has to be the boss. */
function tie(sink: Sink, body: Frame, swings: number): void {
  const RED: RGB = [0.62, 0.03, 0.05], o = atIn(body, [0.43, 0.3, 0]), down = unit(add(add(mul(body.y, -1), body.x, 0.28 + swings), body.z, swings * 0.4)), z = body.z, n = unit(cross(z, down)), p = (v: number, u: number): V3 => add(add(o, down, v), z, u)
  ball(sink, { ...body, o }, [0.13, 0.11, 0.14], RED, OF.wool, 10)
  const rows = [[0.04, 0.09], [0.66, 0.25], [0.92, 0.02]] as const
  for (let i = 0; i < 2; i++) for (const k of [0, 0.03]) { const [a, b] = [rows[i]!, rows[i + 1]!]; sink.quad(add(p(a[0], -a[1]), n, k), add(p(a[0], a[1]), n, k), add(p(b[0], b[1]), n, k), add(p(b[0], -b[1]), n, k), k ? n : mul(n, -1), RED, OF.wool) }
}
/** In these pictures he rolls: from the eleventh on, and round into the next. */
const ROLLS = { from: 10, to: 2 } as const
/** Where he is: in from the left, up onto the cap, pressed into it, and out of the picture at its top. */
function boss(f: number, top: V3): { at: V3; on: boolean; roll: number } {
  const foot = top[1] - CAP
  const at = (x: number, y: number): V3 => [top[0] + IN[0] * x, foot + y, top[2] + IN[2] * x]
  if (f < ROLLS.to || f >= ROLLS.from) { const u = f < ROLLS.to ? f + 16 - ROLLS.from : f - ROLLS.from, x = -5.6 + u * 0.26; return { at: at(x, 0), on: true, roll: x } }
  // Up first, and then over: or his cheese cuts through the cap.
  if (f < 5.4) { const u = (f - ROLLS.to) / (5.4 - ROLLS.to), x = -3.52 * (1 - part(u, 0.1, 1)); return { at: at(x, (CAP + 0.9) * part(u, 0, 0.5) - 0.9 * part(u, 0.62, 1)), on: true, roll: x } }
  if (f < 7) return { at: top, on: true, roll: 0 }
  return { at: [top[0], top[1] + (f - 6.6) * 5, top[2]], on: false, roll: 0 }
}
const press = (f: number): number => (f < 5.4 || f > 13 ? 0 : f < 7 ? Math.sin(line(f, 5.4, 7) * Math.PI) : -0.34 * Math.sin((f - 7) * 1.9) * Math.exp(-(f - 7) * 0.45))
const gary: Scene = {
  on: 'alp', at: { at: [-182, 73, -166], yaw: 0 }, hats: ['thimble'], hour: 0.28, warm: 30,
  tick(s, f, w) {
    const o = ground(w, MUSHROOM, 2), me = s.cast['wood.agaric'] as { y: number; v: number } | undefined, { at, on, roll } = boss(f, add(o, [0, CAP, 0], 1)), rolls = f < ROLLS.to || f >= ROLLS.from
    stands(s, rolls ? ground(w, at, 4) : add(at, [0, on && f >= 5.4 ? -0.85 * press(f) : 0, 0]), goes(IN), { v: rolls ? 6 : 1, turn: roll, air: on && f > ROLLS.to && f < 5.4 ? 9 : on ? 0 : 20, crouch: f > 5.6 && f < 7 ? 0.9 : 0 })
    s.act = on ? null : { kind: 'fly', tick: 0 }
    if (me) Object.assign(me, { y: press(f), v: 0 })
  },
  eye: (_i, _s, w) => framed(ground(w, MUSHROOM, 2), WOOD, 3.6, 0.31, 0.76, 14),
  him(sink, i, s, shot, w) {
    const frames: HeroFrames = {}
    hero(sink, s, w, shot, frames)
    if (frames.body) tie(sink, frames.body, i < 7 || i > 9 ? 0.1 : -0.4)
  },
}

// ---- Sir Lagsalot

/** The yoke of the bell on the cairn: nothing up there is higher. And old snow, right below. */
const PEAK: V3 = [140.87, 114.75, -274.3], DRIFT: V3 = [151, 99.7, -268], FROM = 292
const lagsalot: Scene = {
  on: 'alp', at: { at: [142, 110, -271], yaw: 2.9 }, hats: ['husk'], hour: 0.42, warm: 20,
  tick(s, f) {
    stands(s, add(PEAK, [0, 0.35 - (f > 7 ? 40 : 0), 0]), goes(right(FROM)), { lean: -0.5 * part(f, 4, 6.5), turn: UPRIGHT + 0.3 * Math.sin(f * TAU / 5) })
    s.act = { kind: f < 5 ? 'cheer' : 'fly', tick: 0 }
  },
  eye(i, _s, w) { const p = lands(i, w); return i < 10 ? framed(p.eye, FROM, 2, 0.27, 0.66, 8) : framed(ground(w, DRIFT, 3), 10, 1.6, 0.27, 0.68, 5.4) },
  him(sink, i, s, shot, w) {
    if (i < 6) return himself(sink, w, s, shot, 'alp')
    const p = lands(i, w)
    // (Once it lies there it lies there.)
    const t = Math.min(i, 10)
    cheese(sink, s, p.wheel, goes(right(FROM)) + t * 0.3, t * 0.7, p.leans)
    if (i < 10) posed(sink, s, turned(p.at, goes(right(FROM)) + 0.4, 0.3 * (i - 6), (i - 5) * 0.72), falls(i * 0.105), shot)
    else {
      // Head first: what is left of him.
      const k = Math.sin(i * 2.1), legs: Pose = { ...falls(0), up: 1.15, feet: [[0.1 + 0.3 * k, 0.02, -0.3], [-0.06 - 0.3 * k, 0.12, 0.3]], toes: [0.5 * k, -0.5 * k], lift: 1.2, curl: 0.5 }
      posed(sink, s, turned(p.at, Math.PI - 10 * RAD - 0.35, 0.1, Math.PI + 0.08), legs, shot)
    }
  },
}
function lands(i: number, w: World): { eye: V3; at: V3; wheel: V3; leans: number } {
  const snow = ground(w, DRIFT, 3), u = line(i, 5, 10), at: V3 = [PEAK[0] + (snow[0] - PEAK[0]) * u, PEAK[1] + 1 + (snow[1] + 0.85 - PEAK[1] - 1) * u * u, PEAK[2] + (snow[2] - PEAK[2]) * u]
  return { at, eye: i < 5 ? PEAK : add(at, [0, -1, 0]), wheel: i < 10 ? add(at, [-1.5 - u, 1.6, 0.6]) : add(snow, add(mul(right(10), 1.75), [-0.6, 0.35, 0])), leans: i < 10 ? 0.4 : 0.5 }
}

// ---- Chum

/** Grass as high as he is with his cheese: through it from `from`, and at `ends` it stops. */
const FIELD = { from: [-58.5, 22, 137], turns: [-65, 22, 133.5], ends: [-66.6, 22, 126.4] } as const, NORTH = 268, OUT = 7
const swims = (f: number): V3 => (f < OUT ? mix3(FIELD.from, FIELD.turns, f / OUT) : mix3(FIELD.turns, FIELD.ends, Math.sin(line(f, OUT, OUT + 2.4) * 0.5 * Math.PI) - 0.9 * part(f, OUT + 4.4, OUT + 7)))
const chum: Scene = {
  on: 'alp', at: { at: [-60, 23, 112], yaw: 0 }, hats: [], hour: 0.56, warm: 40,
  tick(s, f, w) {
    stands(s, ground(w, swims(f)), goes(right(NORTH)) - 0.5 * part(f, OUT, OUT + 2), { v: f < OUT ? 7 : 0.3, turn: f * 1.9 })
    s.act = f >= OUT + 1.5 && f < OUT + 5 ? { kind: 'look', tick: 0 } : null
  },
  // (The lens is open: what is near it and what is far is soft. Not `on` him: then the grass before him goes, and one sees him from the beginning.)
  eye: (_i, _s, w) => ({ ...framed(ground(w, FIELD.ends), NORTH, 5.6, 0.36, 0.74, 13, 0.86), soft: 2.4 }),
  more(sink, _i, s) { fin(sink, s) },
}
/** A leaf of dock on his back, upright. He has nothing to do with sharks either. */
function fin(sink: Sink, s: State): void {
  const f = turned(add(s.ride.at, [0, 3, 0]), s.ride.yaw), HIGH = 4.3, GREEN: RGB = [0.14, 0.25, 0.17], RIB: RGB = [0.4, 0.5, 0.28], n = 14
  // Its edge ahead is round and lies back, the one behind is hollow, and its tip hangs over that.
  const bow = (a: number, b: number, c: number, v: number): number => a * (1 - v) ** 2 + 2 * b * v * (1 - v) + c * v * v, TIP = -2.3
  const ahead = (v: number): V3 => atIn(f, [bow(1.7, 1.1, TIP, v), HIGH * v, 0.06 * Math.sin(v * 7)]), rib = (v: number): V3 => atIn(f, [bow(-0.1, 0.25, TIP, v), HIGH * v, 0.1]), behind = (v: number): V3 => atIn(f, [bow(-1.9, -0.5, TIP, v), HIGH * v, -0.06 * Math.sin(v * 8)])
  const both = (a: V3, b: V3, c: V3, d: V3, paint: RGB): void => { const z = unit(cross(add(b, a, -1), add(d, a, -1))); sink.quad(a, b, c, d, z, paint, OF.leaf); sink.quad(a, d, c, b, mul(z, -1), paint, OF.leaf) }
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    both(rib(a), ahead(a), ahead(b), rib(b), GREEN)
    both(behind(a), rib(a), rib(b), behind(b), GREEN)
    for (const k of [0.07, -0.07]) { const on = (p: V3, x: number): V3 => add(p, add(mul(f.x, x), mul(f.z, k))); both(on(rib(a), -0.05), on(rib(a), 0.05), on(rib(b), 0.05), on(rib(b), -0.05), RIB) }
  }
}

// ---- BigSpinDave

/** On top of the wheel he stays, and it turns under him, by two of its scoops: his cheese rolls on it from one to the next, his feet go by themselves, and he sleeps. */
const ON = { top: WHEEL.r + 0.02, out: 1.2, scoops: 2 } as const
/** Somebody has put a lantern out for him on the eave of the mill: what of it falls on his cheese is all the gold there is up there. */
const LAMP = onMill(11.9, MILL.eave + 0.75, -2.9)
const slots: Scene = {
  on: 'alp', at: { at: [196, 50, -60], yaw: 0 }, hats: ['bluebell'], hour: 0.8, warm: 30,
  begin(s) { s.game = { bells: [], hour: 1, eve: { is: 'night', tick: 0, shown: 0 } } },
  tick(s, f) {
    stands(s, [WHEEL.at[0] + 4, 40, WHEEL.at[2] + 4], 0)
    s.act = null
    const lamps = s.cast['alp.lanterns'] as { home: V3 } | undefined
    if (lamps) lamps.home = LAMP
    // So that in the first picture a scoop stands right under him.
    s.tick = Math.round(((Math.PI + TAU * 3 + (f / 16) * ON.scoops * (TAU / WHEEL.scoops)) / WHEEL.turns) * 60)
  },
  extra: [{ id: 'strip.lantern', at: LAMP, wakes: 1e4, seen: 1e4, begin: () => ({}), step() {}, draw() {}, copies: () => [{ prop: LANTERNS[0]!, at: Float32Array.of(...LAMP, 1, 0, 0, 0, 1, 0, 0, 0, 1), n: 1 }] }],
  eye: () => framed(onWheel(Math.PI, WHEEL.r), 152, -1.6, 0.2, 0.62, 8.8, 0.7),
  him(sink, i, s, shot) {
    const w = (i / 16) * TAU, hop = Math.abs(Math.sin(w)), z = WHEEL.axis, up: V3 = [0, 1, 0], x = cross(up, z), o = add(onWheel(Math.PI, ON.top, ON.out), up, 0.22 * hop), f: Frame = { o, x, y: up, z }
    drawWheel(sink, s, within({ ...f, o: add(o, up, 1) }, { ...spin(-w), o: [0, 0, 0] }), 1)
    // With each breath there is more of the bubble at his nose, beside his face. It bursts, he is wide awake, for as long as that takes, and goes on sleeping.
    const k = Math.sin(w * 2), c = Math.cos(w * 2), grows = line(i, 0, BURSTS - 1), awake = i === BURSTS || i === BURSTS + 1 ? 1 : i === BURSTS + 2 ? 0.35 : 0, nods = (a: number, b: number): number => a + (b - a) * awake
    const p: Pose = { ...standing(), up: nods(0.5, 0.66) + 0.05 * hop, yaw: nods(-0.95, -1.15), hips: -0.4, turn: nods(-0.05, -0.35), nod: nods(-0.34 + 0.14 * grows, -0.04), cock: nods(0.12, 0), roll: nods(-0.26, 0.05), side: 0.06 * k, shut: 1 - awake, wide: awake, arch: awake, low: 0.3 * (1 - awake), mouth: nods(0.12, 0.3), you: awake,
      hands: awake > 0.5 ? pair(0.3, 0.35, 0.95) : pair(0.5, -0.62, 0.3), feet: [[0.36 * k, 0.08 + 0.2 * Math.max(0, c), -0.24], [-0.36 * k, 0.08 + 0.2 * Math.max(0, -c), 0.24]], ears: nods(-0.7, 1), droop: 1 - awake, lift: nods(-0.8, 0.8), curl: 0.5, wag: 0 }
    const { head } = posed(sink, s, { ...f, o: add(o, up, 1.96) }, p, shot), r = 0.12 + 0.46 * grows, nose = (r: number): V3 => [0.86 + r * 0.86, -0.18 - 0.1 * r, 0]
    if (!head) return
    if (i < BURSTS) ball(sink, { ...head, o: atIn(head, nose(r)) }, [r, r, r], [0.8, 0.92, 0.98], OF.dew, 24)
    else if (i === BURSTS) for (let n = 0; n < 11; n++) { const a = (n / 11) * TAU, d = 0.72 + 0.14 * (n % 3); ball(sink, { ...head, o: atIn(head, add(nose(0.5), [0.1, Math.sin(a) * d, Math.cos(a) * d])) }, [0.07, 0.07, 0.07], [0.86, 0.95, 1], OF.dew, 8) }
  },
}
/** The picture in which it does. */
const BURSTS = 11

// ---- Big Tony

const DOORWAY: V3 = [14.2, FLOOR, DOOR.out], OUTSIDE = 74
/** In picture GOES he has looked left and right. Behind him come as many as he could get to roll, a little over two metres from one to the next; and last of all the one he has really come for. */
const GOES = 5, LOOT = 3, APART = 2.35, FAST = 1.3
const bigTony: Scene = {
  on: 'alp', at: { at: [14, FLOOR, 52], yaw: -Math.PI / 2 }, hats: ['felt'], hour: 0.05, warm: 40,
  tick(s, f) {
    // (Never from inside: as long as he is in there the painter sees as one does in the dark, and the first picture of each round was a flash.)
    const p = thief(Math.max(0, f - GOES) * FAST)
    stands(s, p.at, p.yaw, { turn: p.roll, v: f > GOES ? 6 : 0 })
    s.act = f < GOES ? { kind: 'where', tick: s.tick - Math.round((f / GOES) * 50) } : null
  },
  // At sunrise the rain barrel before the hut throws its shadow right on that door. Here the sun stands a little farther round, and he comes out into it.
  look: () => { const hour = lightAt(0.05); return { hour: { ...hour, light: { ...hour.light, sun: towards(54, 13.5) } } } },
  eye: () => framed(DOORWAY, OUTSIDE, 3.8, 0.42, 0.61, 14, 0.84),
  more(sink, i) {
    for (let k = 1; k <= LOOT; k++) { const p = thief((i - GOES) * FAST - k * APART); if (i > GOES) whole(sink, add(p.at, [0, 1, 0]), p.yaw, p.roll, 1) }
    const d = -9.5 + Math.max(0, i - 9) * 1.35
    if (i > 9) whole(sink, [DOORWAY[0], FLOOR + LARGE, DOOR.out + d], -Math.PI / 2 - 0.12, d / LARGE, LARGE)
  },
}
/** From the middle of it to its rind: the door is twice as wide, and a hand. */
const LARGE = 4.1
/** A cheese nobody has cut yet. */
const whole = (sink: Sink, o: V3, yaw: number, roll: number, r: number): void => { const f = within(turned(o, yaw), { ...spin(roll), o: [0, 0, 0] }); bone(sink, { o: f.o, x: mul(f.x, r), y: mul(f.y, r), z: mul(f.z, r) }, 'whole') }
/** So many metres on his way: out of the door, and to the left along the wall. Less than nothing is still inside. */
function thief(d: number): { at: V3; yaw: number; roll: number } {
  const turns = (u: number): number => -Math.PI / 2 - 1.12 * part(u, 1, 5.5), n = 12
  let [x, z] = [DOORWAY[0], DOOR.out + 1.2 + Math.min(0, d)]
  for (let i = 0; i < n && d > 0; i++) { const a = turns((d * (i + 0.5)) / n); x += (Math.cos(a) * d) / n; z -= (Math.sin(a) * d) / n }
  return { at: [x, FLOOR, z], yaw: turns(Math.max(0, d)), roll: d }
}

// ---- Telly

const AIR: V3 = [30, 42, 262]
/** Six pictures, and the next six: each goes round by itself (reel.ts). */
const telly: Scene = {
  on: 'alp', at: { at: [10, 24, 199], yaw: 0 }, hats: ['daisies'], hour: 0.66, warm: 10,
  tick: (s) => stands(s, AIR, 0),
  eye: () => framed(AIR, 300, 3.1, 0.25, 0.46, 5.8, 0.95),
  // Through it, and through it.
  cloud: (i) => (i === 0 ? -0.5 : i === 7 ? 0.5 : i === 8 ? -0.5 : i === 15 ? 0.5 : null),
  rises: (i) => (i % 6) / 6,
  him(sink, i, s, shot) {
    const w = (i / 6) * TAU
    if (i < 8) {
      const k = Math.sin(w), p: Pose = { ...falls(0), hands: [[-0.1, 1.25 + 0.2 * k, -1.05], [-0.1, 1.25 - 0.2 * k, 1.05]], feet: [[0.42 * Math.cos(w), 0.24, -0.4], [-0.42 * Math.cos(w), 0.24, 0.4]] }
      posed(sink, s, turned(AIR, 0.9 + 0.1 * k, 0.3 + 0.1 * Math.cos(w), 0.3 * Math.sin(w + 0.8)), p, shot)
      return cheese(sink, s, add(AIR, [-1.1, -2 + 0.25 * k, 0.5]), 0.4, -w / 3, 0.7)
    }
    // By now he has made himself at home.
    const f = turned(add(AIR, [-0.35, -1.1 + 0.1 * Math.sin(w), 0.3]), 1.3, 0.06 * Math.sin(w), 0.06 * Math.cos(w))
    drawWheel(sink, s, within(f, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }), 1)
    posed(sink, s, { ...f, o: atIn(f, [0.1, 0.5, 0]) }, { ...standing(), up: 0.3, yaw: -0.7, hips: -0.7, turn: -0.4, nod: 0.05, cock: 0.3, roll: 0.12, feet: [[0.9, 0.06, -0.3], [0.95, 0.1 + 0.08 * Math.sin(w), 0.26]], toes: [1.1, 1.1], hands: [[0.3, -0.3, -0.5], [0.52, 0.34, 0.2]], shut: 0.5, low: 0.35, smile: -0.6, lift: -0.3, curl: 0.8, wag: 0.2, you: 0.3 }, shot)
  },
}
// ---- the card

/** The second of the show in which one has the two of them best; the link to the game shows it too (scripts/og-cheese.mjs). */
const MOMENT = 25.2
/** The moment in which one sees the finished game for the first time, and no other: he and the ox in the last sun, and he looks round at us. With more sky over them: there stands its name, clear of horn, peak and cloud. */
const card: Scene = {
  on: 'alp', at: { at: [-14, 90, -215], yaw: 0 }, hats: [],
  // (Nobody asks for it.)
  eye: () => framed(GREG.at, 0, 0, 0.5, 0.5, 40),
  directed(w, create) {
    const shows = REVEALS.director(w, create)
    return () => {
      const shown = shows(MOMENT, MOMENT, 16 / 9), { eye } = shown
      return { ...shown, eye: { ...eye, aim: add(eye.aim, [0, 2.5, 0]), wide: eye.wide * 1.32 } }
    }
  },
}

export const ALP = { gary, lagsalot, chum, slots, bigTony, telly } as const
export { card }
