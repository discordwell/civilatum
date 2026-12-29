import { add, atIn, box, hex, mul, turned, within, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { standing } from '../../../roll/pose'
import { ink, lathe, orange, tyreBlack } from '../../../roll/props/kit'
import { racer } from '../../cast'
import { tail } from '../../hero'
import { INK, write } from '../../signs'
import { newCar } from '../../ride/cars'
import { say } from '../../ride/moments'
import { castPose } from '../../ride/stance'
import type { Eye, Sink, State, V3, World } from '../../types'
import { BEAM_HIGH, throwCone } from './cones'
import { pointAt, whereOn, yawAt } from './course'
import { trackFor, type Track } from './cups'
import { headOf } from './draw'
import { fieldOf } from './field'
import { ROD_OFF } from './start'
import { away, drawSeven } from './seven'
import type { Racer, Rally } from './state'

// The end, nine seconds. The podium stands under the gate: three cones whose tips were cut off. The duck on the beam lets the
// golden cone down over the winner's head, and it is too big. Everybody else gets one too, an ordinary one, with his place on it.

export const END = {
  /** Ticks after the line: he rolls out, a cone comes down before the picture, and behind it everything is set up. */
  wipe: 48, cut: 64, shown: 84,
  /** The golden cone is let down, sits, and off he goes with it; the others get theirs one after the other. */
  gold: 110, sits: 215, others: 250, each: 14, walks: 330, strip: 300,
}
export const since = (r: Rally, s: State): number => (r.done ? s.tick - r.done : -1)

/** Everybody by place: whoever is in, and then who is further round. */
export function order(r: Rally, s: State): Racer[] {
  const all: { who: Racer; done: number; gone: number }[] = [{ who: 'him', done: r.done, gone: r.gone }, { who: 'seven', done: r.seven.done, gone: r.cup ? r.seven.gone : -1e6 },
    ...fieldOf(s).ducks.map((d) => ({ who: d.who, done: d.done, gone: d.gone }))]
  return all.sort((a, b) => (a.done || Infinity) - (b.done || Infinity) || b.gone - a.gone).map((o) => o.who)
}

/** Where they stand: metres along the track, to the right of its middle, above the road, and how far they turn in. The first three have the podium. */
const PODIUM = [[0.3, 0, 2.5, 0], [0.3, -5.9, 1.75, -0.15], [0.3, 5.9, 1.15, 0.15]] as const
/** The others the road: in front to the left, where nothing is ever before him, in front to the right, and behind, where one sees them between the winners. */
const ROAD = [[-6.5, -6.3, 0, 0], [-7.6, 7.6, 0, 0.3], [6, -3, 0, 0], [6, 3, 0, 0]] as const
const R = 2.55

/** Whoever came in as number `i`, from 0. He has the first place on the road, however late he comes: it is his picture. */
function standOf(r: Rally, t: Track, i: number): Frame {
  const late = r.order.slice(3), his = late.indexOf('him')
  const [s, off, high, turn] = i < 3 ? PODIUM[i] : ROAD[i - 3 === his ? 0 : i - 3 < his ? i - 2 : i - 3]
  const at = pointAt(t, s, off)
  return turned([at[0], pointAt(t, s)[1] + high, at[2]], yawAt(t, 0) + Math.PI + turn)
}

export function stepEnd(r: Rally, s: State, w: World): void {
  const e = since(r, s), t = trackFor(w)
  if (e < 0) return
  if (e === 0) {
    r.order = order(r, s)
    r.best = r.records.best[r.cup] = r.best ? Math.min(r.best, r.time) : r.time
    if (r.order[0] === 'him') r.records.gold[r.cup] = true
    s.act = { kind: r.order.indexOf('him') < 3 ? 'cheer' : 'shrug', tick: s.tick }
    say(s, 'finish', r.order[0] === 'him' ? 5 : 4, s.ride.at, 1, r.order.indexOf('him') < 3 ? 'wedding' : 'cheer')
  }
  if (e < END.cut) return
  if (e === END.cut) {
    r.order = order(r, s)
    s.fall = null
    s.held = 'rally.end'
    s.act = null
    r.hop = null
    r.cork = null
    r.coned = 0
    away(s, w)
    sweep(s, w, t)
  }
  const ducks = fieldOf(s).ducks, wins = r.order[0] === 'him'
  r.order.forEach((who, i) => {
    if (who === 'seven') return
    const f = standOf(r, t, i), yaw = Math.atan2(-f.x[2], f.x[0])
    const car = who === 'him' ? s.ride : ducks.find((d) => d.who === who)!.car
    if (car.kind !== 'car') return
    if (e === END.cut) {
      Object.assign(car, newCar(car.model, { at: f.o, yaw }))
      if (who !== 'him') Object.assign(ducks.find((d) => d.who === who)!, { held: true, near: true, hat: 0, dazed: 0, flew: 0 })
    }
    // He sees nothing in there, and drives off the edge.
    const go = who === 'him' && wins ? clamp((e - END.walks) / 70) : 0
    const over = ease((go - 0.52) / 0.48)
    const far = go * 5.6
    car.at = add([f.o[0], f.o[1] - PODIUM[0][2] * over * over, f.o[2]], f.x, far)
    car.pitch = -0.62 * Math.sin(over * Math.PI) * (over < 1 ? 1 : 0)
    // The front, then the back: it nods as it comes down.
    if (go && go < 1) for (const wheel of car.wheels) wheel.turn += 0.12
  })
  if (e === END.sits) say(s, 'gold', 4, standOf(r, t, 0).o, 1, 'tonk')
  for (let i = 1; i < 7; i++) if (e === END.others + i * END.each) say(s, 'knock', 2, standOf(r, t, i).o, 0.4 + i / 12, 'cone')
  if (wins && e === END.walks + 60) say(s, 'walksOff', 5, standOf(r, t, 0).o, 1, 'crump')
}

/** What lies where the podium comes to stand goes out of the picture. */
function sweep(s: State, w: World, t: Track) {
  const moved = new Map(s.loose.map((l) => [l.i, l.at]))
  w.loose.forEach(({ at, kind }, i) => {
    const on = whereOn(t, moved.get(i) ?? at, 0, 30)
    if (on.far > 12 || Math.abs(on.off) > 9 || kind.mass > 0.3) return
    const s0 = on.s > t.long / 2 ? on.s - t.long : on.s
    if (s0 < -21 || s0 > 9) return
    throwCone(s, i, [at[0], -60, at[2]], [0, 0, 0], [0, 0, 0])
    s.loose.find((l) => l.i === i)!.quiet = 99
  })
}

/** A picture not half as wide again as it is high has him and the winner in it and no more, him in front: from where one looks, metres along the
 * track and to the right of its middle, where he is then, from -1 at the left edge to 1, and how far down it looks. He who wins needs nobody beside him. */
const NARROW = 1.4
const PAIR = [[-29.4, 1, -0.2, 0.07], [-28, -0.5, -0.1, 0.07], [-19.4, -11.6, -0.22, 0.11]] as const
/** Before the podium, a little to its right, and then nearer. It looks a little low, for the result stands at the bottom. */
export function endEye(r: Rally, s: State, w: World, shape = 16 / 9): Eye {
  const t = trackFor(w), e = since(r, s) - END.cut, u = ease(e / 200), wide = 0.82, place = r.order.indexOf('him')
  if (shape < NARROW && place > 0) {
    const [back, off, x, down] = PAIR[Math.min(place, 3) - 1], his = standOf(r, t, place).o, from = pointAt(t, back, off), road = pointAt(t, back)[1]
    const at: V3 = [mix(from[0], his[0], -0.15 * (1 - u)), road + 3.4 + 2 * (1 - u), mix(from[2], his[2], -0.15 * (1 - u))]
    const yaw = Math.atan2(at[2] - his[2], his[0] - at[0]) + Math.atan(x * Math.tan(wide / 2) * shape)
    return { at, aim: [at[0] + Math.cos(yaw) * 20, at[1] - (down + 0.07 * (1 - u)) * 20, at[2] - Math.sin(yaw) * 20], up: [0, 1, 0], wide }
  }
  const from = pointAt(t, -27.5 + u * 3.5, 4.5 - u * 2.5), to = pointAt(t, 0, 1.7)
  return { at: [from[0], from[1] + 3.4, from[2]], aim: [to[0], to[1] + 2.2, to[2]], up: [0, 1, 0], wide }
}

const gold = hex(0xffc21c), pale = hex(0xffe37a), deep = hex(0xd98a08), cream = hex(0xfff5d7)
/** A cone of gold, as the trophy is. Its foot is at the origin. */
export function goldCone(s: Sink, f: Frame, k: number) {
  box(s, within(f, turned([0, 0.075 * k, 0], 0)), [0.53 * k, 0.075 * k, 0.53 * k], deep, 1)
  lathe(s, f, [[0.15 * k, 0.45 * k], [0.55 * k, 0.34 * k, pale], [0.76 * k, 0.28 * k], [0.97 * k, 0.22 * k, pale], [1.14 * k, 0.17 * k], [1.38 * k, 0.11 * k, deep]], gold, 18, 1, 'top')
  write(s, within(f, turned([0.535 * k, 0.08 * k, 0], Math.PI / 2)), 'WET PAINT', { high: 0.08 * k, colour: INK, middle: true, fat: 0.85 })
}
function plinth(s: Sink, f: Frame, high: number, text: string) {
  box(s, within(f, turned([0, 0.14, 0], 0)), [R + 0.5, 0.14, R + 0.5], tyreBlack)
  const r = (y: number) => R + 0.35 - (y / 2.5) * 0.5
  lathe(s, f, [[0.28, r(0.28)], [high * 0.42, r(high * 0.42), cream], [high * 0.86, r(high * 0.86)], [high, r(high)]], orange, 30, 1, 'top')
  const face = within(f, turned([r(high * 0.64) + 0.04, high * 0.63, 0], Math.PI / 2, 0, 0))
  write(s, face, text, { high: high * 0.36, colour: INK, middle: true, fat: 0.8 })
}

/** The golden cone is over him: his car, and no more of him than hangs out of it at the side. True when that is what one sees. */
export function drawUnder(sink: Sink, r: Rally, s: State): boolean {
  const e = since(r, s), car = s.ride
  // Its wide foot is past the steering wheel a little before it sits.
  if (r.order[0] !== 'him' || e < END.sits - 24 || car.kind !== 'car') return false
  const { f, p } = castPose(car)
  for (const part of [1, 2, 3, 4, 5, 6]) racer(sink, f, { ...p, part })
  // It hangs, whips when the cone lands, and stands up straight when he feels that there is no floor any more.
  const u = clamp((e - END.sits) / 14), falls = clamp((e - END.walks - 34) / 10) * clamp((END.walks + 96 - e) / 24)
  const start = Math.exp(-Math.max(0, e - END.sits) / 26)
  const root = turned(atIn(turned(car.at, car.yaw, car.roll, car.pitch), [0.1, 1.66, TAIL.side * 1.2]), car.yaw + TAIL.side * TAIL.out)
  const foot: Frame = { o: root.o, x: mul(root.x, TAIL.big), y: mul(root.y, TAIL.big), z: mul(root.z, TAIL.big) }
  tail(sink, foot, foot, { ...standing(), yaw: 0, lift: 0.62 * u + 0.9 * falls, curl: 0.72 * (1 - falls), wag: 0.7 + 1.6 * start + 1.4 * falls }, s.tick, -TAIL.side, TAIL.big)
  return true
}
/** On which side of the cone it comes out, to his right above 0; how far round towards the picture, and how big it is. */
const TAIL = { side: 1, out: 1.35, big: 1.6 } as const

/** `his`: only what is over him, for he is painted before everything that stands in front of him. */
export function drawEnd(sink: Sink, r: Rally, s: State, w: World, his = false) {
  const e = since(r, s)
  if (e < END.cut) return
  const t = trackFor(w), ducks = fieldOf(s).ducks
  if (!his) for (const i of [0, 1, 2]) {
    const f = standOf(r, t, i)
    plinth(sink, { ...f, o: [f.o[0], f.o[1] - PODIUM[i][2], f.o[2]] }, PODIUM[i][2], String(i + 1))
  }
  // The rod, the line, and what hangs on it.
  const f = standOf(r, t, 0), wins = r.order[0] === 'him'
  const first = ducks.find((d) => d.who === r.order[0]), head = first ? headOf(first) : null
  const k = wins ? 2.75 : head ? 2.05 : 1.75
  const rest: V3 = wins ? (s.ride.kind === 'car' ? atIn(turned(s.ride.at, s.ride.yaw, s.ride.roll, s.ride.pitch), [-0.35, 1.55, 0]) : f.o) : head ? add(head.o, [0, -0.95, 0]) : f.o
  const u = ease((e - END.gold) / (END.sits - END.gold)), on = e >= END.sits
  const tip: V3 = add(add(f.o, f.x, 1.5), [0, 9.1, 0])
  const y = mix(tip[1] - 1.38 * k - 0.3, rest[1], u)
  const swing = Math.sin(e * 0.09) * 0.16 * (1 - u)
  const at: V3 = on ? rest : [mix(tip[0], rest[0], ease(u * 1.4)), y, mix(tip[2], rest[2], ease(u * 1.4))]
  const drop = on ? 0.09 * Math.exp(-(e - END.sits) / 9) * Math.cos((e - END.sits) * 0.6) : 0
  const g: Frame = on && wins && s.ride.kind === 'car' ? turned(at, s.ride.yaw, 0.04, s.ride.pitch) : turned(at, Math.atan2(-f.x[2], f.x[0]), swing, swing * 0.6)
  const sits: Frame = { ...g, y: [g.y[0] * (1 - drop), g.y[1] * (1 - drop), g.y[2] * (1 - drop)] }
  if (his) return wins && e > END.gold ? goldCone(sink, sits, k) : undefined
  if (!wins || e <= END.gold) goldCone(sink, sits, k)
  if (!on) {
    const top = atIn(g, [0, 1.38 * k, 0])
    thread(sink, tip, top)
  }
  const [x, y0, z] = pointAt(t, 0, ROD_OFF)
  rod(sink, add([x, y0 + BEAM_HIGH + 0.75, z], f.x, 0.5), tip)
  // The others get theirs one after the other, with their place on it.
  const seventh = r.order.indexOf('seven')
  drawSeven(sink, standOf(r, t, seventh), 1.6)
  for (let i = 1; i < 7; i++) {
    if (i === seventh) continue
    const v = clamp((e - END.others - i * END.each + 22) / 22)
    if (!v) continue
    const who = r.order[i]
    const h = who === 'him' ? hisHead(s) : headOf(ducks.find((d) => d.who === who)!)
    const c: Frame = turned(add(h.o, [0, -0.34 + 7 * (1 - v * v), 0]), Math.atan2(-h.x[2], h.x[0]), 0.06 * (i % 2 ? 1 : -1), 0.05)
    plainCone(sink, c, who === 'him' ? 1.2 : 1.5, `${i + 1}`)
  }
}
const hisHead = (s: State): Frame => {
  const c = s.ride
  if (c.kind !== 'car') return turned(c.at, c.yaw)
  const f = turned(c.at, c.yaw, c.roll, c.pitch)
  return { ...f, o: atIn(f, [-0.2, 3.3, 0]) }
}
function plainCone(s: Sink, f: Frame, k: number, text: string) {
  box(s, within(f, turned([0, 0.075 * k, 0], 0)), [0.53 * k, 0.075 * k, 0.53 * k], tyreBlack)
  lathe(s, f, [[0.15 * k, 0.45 * k], [0.3 * k, 0.41 * k, cream], [0.86 * k, 0.25 * k], [1.38 * k, 0.11 * k, ink]], orange, 14, 1, 'top')
  // On the pale band, which leans back.
  const g = within(f, turned([0.345 * k, 0.58 * k, 0], Math.PI / 2, -0.27, 0))
  write(s, g, text, { high: 0.36 * k, colour: INK, middle: true, fat: 0.85 })
}
function thread(s: Sink, a: V3, b: V3) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  box(s, { o: add(a, d as unknown as V3, 0.5), x: [0.02, 0, 0], y: [d[0] / 2, d[1] / 2, d[2] / 2], z: [0, 0, 0.02] }, [1, 1, 1], cream)
}
function rod(s: Sink, a: V3, b: V3) {
  const n = 6
  for (let i = 0; i < n; i++) {
    const p = (u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u) + Math.sin(u * Math.PI) * 0.55, mix(a[2], b[2], u)]
    const [q, z] = [p(i / n), p((i + 1) / n)], d: V3 = [z[0] - q[0], z[1] - q[1], z[2] - q[2]], wide = 0.075 - i * 0.008
    const side = Math.hypot(d[0], d[2]) || 1
    box(s, { o: add(q, d, 0.5), x: [d[0] / 2, d[1] / 2, d[2] / 2], y: [0, wide, 0], z: [(-d[2] / side) * wide, 0, (d[0] / side) * wide] }, [1, 1, 1], hex(0x934031))
  }
}
