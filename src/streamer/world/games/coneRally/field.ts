import { add, atIn } from '../../../deadwatch/ending/mesh'
import { clamp, mix } from '../../../roll/math'
import { roll } from '../../ride/dice'
import { say } from '../../ride/moments'
import { groundAt, touching } from '../../ride/ground'
import type { Near } from '../../ride/bodies'
import { DT, move } from '../../ride/carbody'
import { CARS, frameOf, newCar, speedOf } from '../../ride/cars'
import type { Actor, Body, Car, Input, State, V3, World } from '../../types'
import { along, gap, pointAt, whereOn, yawAt } from './course'
import { CUPS, pinned, SHORT, trackFor, trackOf, type Track } from './cups'
import { spare, throwCone } from './cones'
import { drawDuck, headOf } from './draw'
import { quirk, spill, toSign } from './quirks'
import { lineAt, planOf, steer, type Plan } from './driver'
import { END, since } from './end'
import { KINDS, modelOf, SPECS, WHO, type Who } from './ducks'
import type { Duck, Field, Rally } from './state'
import { hopHole, jettyOf } from './jetty'
import { draw, kick } from './tip'
import { crossing, QUEUE } from './zebra'

// The five ducks as drivers. Near him each is a car on springs, which bumps, slides and flies by the same rules as his; far
// away it slides along its line and nobody can tell.

const NEAR = 62, BEHIND = 26

const plans = new WeakMap<Track, Map<string, Plan>>()
export function planFor(t: Track, who: Who, lap: number): Plan {
  let mine = plans.get(t)
  if (!mine) plans.set(t, (mine = new Map()))
  const k = KINDS[who], top = k.top[clamp(lap, 0, k.top.length - 1)], key = `${who} ${top}`
  let p = mine.get(key)
  if (!p) mine.set(key, (p = planOf(t, { ...k, top }, pinned(t))))
  return p
}

/** The box round what a duck drives, as others bump into it. */
export function bodyOf(car: Car, half: V3, low: number, mass: number): Body {
  const f = frameOf(car)
  return { shape: 'box', f: { ...f, o: atIn(f, [0, low + half[1], 0]) }, half, floor: 'rubber', v: speedOf(car), turn: car.spin[1], bounce: 0.2, mass }
}
const HIS: V3 = [2.3, 0.75, 1.3]

export function newDuck(w: World, who: Who, s: number, off: number): Duck {
  const t = trackFor(w), at = pointAt(t, s, off)
  const y = w.solid.under(at[0], at[1] + 3, at[2])?.y ?? at[1]
  return {
    who, car: newCar(modelOf(who), { at: [at[0], y, at[2]], yaw: yawAt(t, s) }), s: (s + t.long) % t.long, off, gone: s, via: false, lane: 0, near: true,
    stuck: 0, bumped: 0, done: 0, held: false, flew: 0, lands: 0, squeeze: 0, look: 0, bag: [], waves: 0, told: 0, waits: 0, mood: 1, hat: 0, dazed: 0,
  }
}

/**
 * How much of what it could it drives, so that nobody races alone, in each cup: `slow` when it is ahead of him, `quick` when it is behind. Whoever is
 * further ahead than its leash gives up more and more of it, down to `least`, and to `unseen` where he cannot tell; `end`: at least so much on the last stretch, on a leash so much `short`er.
 */
const PACE: readonly { slow: number; quick: number; least: number; unseen: number; loose: number; end: number; short: number }[] = [
  { slow: 0.92, quick: 1.2, least: 0.5, unseen: 0.2, loose: 0, end: 0.45, short: 0.35 }, { slow: 0.94, quick: 1.15, least: 0.6, unseen: 0.3, loose: 12, end: 0.75, short: 0.7 },
  { slow: 0.96, quick: 1.1, least: 0.7, unseen: 0.4, loose: 24, end: 0.85, short: 1 }, { slow: 0.99, quick: 1.05, least: 0.8, unseen: 0.5, loose: 36, end: 0.99, short: 1 },
]
/** The shoe and the tub stay with a beginner, and number 1 he sees far in front. */
const LEASH: Record<Who, number> = { shoe: 14, tub: 24, trolley: 42, cabinet: 60, one: 85 }
/** Metres over which it lets go; and what those do whom he cannot see behind him: so many times what they could, for each metre too much. */
const EASES = 30, HURRY = { from: 22, each: 0.02, most: 1.9 } as const
function pace(d: Duck, r: Rally, t: Track): number {
  const good = CUPS[r.cup].field, k = PACE[r.cup], far = d.gone - r.gone
  if (far > 0) {
    const ends = d.gone > t.laps * t.long - 250, leash = (ends ? k.short : 1) * LEASH[d.who] + k.loose
    const waits = mix(1, d.near ? k.least : k.unseen, clamp((far - leash) / EASES))
    return good * (ends ? Math.max(waits, k.end) : Math.min(waits, mix(1, k.slow, clamp((far - 12) / 18))))
  }
  if (!d.near) return clamp(1 + (-far - HURRY.from) * HURRY.each, good, HURRY.most)
  return good * (r.gone > t.laps * t.long - 250 ? 1 : mix(1, k.quick, clamp((-far - 12) / 18)))
}

/** The line in which one sees him: so far behind him, to his right for each metre, and how much room he needs in it. */
const SIGHT = { long: 13, right: 0.33, wide: 2.2 } as const
/** Who is in its way moves it over, to the side with more room. */
function swerve(d: Duck, w: World, r: Rally, all: readonly Duck[], him: Car): number {
  const t = d.via ? trackOf(1, true) : trackFor(w), room = Math.max(0.5, along(t, t.half, d.s) - KINDS[d.who].half[2] - 0.6)
  const mine = lineAt(t, planFor(t, d.who, lapOf(d.gone, t)), d.s) + d.lane
  let push = 0
  const see = (s: number, off: number, v: number, wide: number) => {
    const far = gap(t, d.s, s)
    const close = d.car.v - v
    if (far < -3.5 || far > 6 + Math.max(0, close) * 1.4) return
    const free = KINDS[d.who].half[2] + wide + 0.8, side = d.off - off
    if (Math.abs(side) > free) return
    if (far > 3 && close < 0.3) return
    // To the side it is on already, unless there is no room there.
    const way = Math.abs(off + Math.sign(side || 1) * free) < room ? Math.sign(side || 1) : -Math.sign(off || 1)
    push += way * (free - Math.abs(side) + 0.4)
  }
  for (const o of all) if (o !== d && o.via === d.via) see(o.s, o.off, o.car.v, KINDS[o.who].half[2])
  if (!d.via) see(r.s, r.off, him.v, 1.3)
  // Nor does it drive in the line between him and the eye, which follows him a little to his right.
  const behind = gap(t, d.s, r.s)
  if (!d.via && !push && behind > 2 && behind < SIGHT.long) {
    const line = r.off + behind * SIGHT.right, free = KINDS[d.who].half[2] + SIGHT.wide
    const way = line - free > -room && (d.off < line + free * 0.4 || line + free > room) ? -1 : 1
    push = way * Math.max(0, free - way * (d.off - line))
  }
  const want = push ? d.lane + clamp(push, -3, 3) : d.lane * 0.985
  return clamp(want + mine - d.lane, -room, room) - (mine - d.lane)
}

/** Mother is on the road: metres to where it has to stand, in a neat row; null if it need not. */
function waits(d: Duck, s: State, t: Track, f: Field): number | null {
  const left = gap(t, d.s, t.zebra)
  if (left < 3 || left > 75 || !crossing(s, t)) return null
  const i = f.ducks.filter((o) => o !== d && gap(t, o.s, t.zebra) > 2 && gap(t, o.s, t.zebra) < 76 && (o.gone > d.gone || (o.gone === d.gone && o.who < d.who))).length
  d.lane += clamp((i % 2 ? QUEUE.side : -QUEUE.side) - d.off, -3 * DT, 3 * DT)
  return left - QUEUE.front - Math.floor(i / 2) * QUEUE.row
}

export const lapOf = (gone: number, t: Track) => Math.max(0, Math.floor(gone / t.long))

/** Adds the way somebody has come since the last tick. */
export function follow(t: Track, me: { s: number; off: number; gone: number }, at: V3): number {
  let on = whereOn(t, at, me.s)
  if (on.far > 15) {
    // Somewhere beside the track: where he may be, but not half a lap away.
    const all = whereOn(t, at)
    if (Math.abs(gap(t, me.s, all.s)) < 130) on = all
  }
  const more = gap(t, me.s, on.s)
  me.gone += more
  me.s = on.s
  me.off = on.off
  return more
}

function stepDuck(d: Duck, w: World, s: State, r: Rally, f: Field, bodies: readonly Near[]) {
  const main = trackFor(w), k = KINDS[d.who], car = d.car
  if (d.held) return
  if (!d.via && takesJetty(d, s, main)) d.via = true
  const t = d.via ? trackOf(1, true) : main
  const lap = lapOf(d.gone, t)
  const p = planFor(t, d.who, lap)
  const him = s.ride as Car
  if (!r.go) {
    d.near = true
    // Engines on, and nobody moves.
    move(car, {}, road(w, bodies))
    return
  }
  if (!crossing(s, t)) d.lane += clamp(swerve(d, w, r, f.ducks, him) - d.lane, -4 * DT, 4 * DT)
  const sign = toSign(d, t), family = waits(d, s, t, f)
  const halt = sign === null ? family : family === null ? sign : Math.min(sign, family)
  const fast = Math.min(along(t, p.fast, d.s) * pace(d, r, t) * d.mood, halt === null ? Infinity : Math.sqrt(16 * Math.max(0, halt)))
  const away = Math.hypot(car.at[0] - him.at[0], car.at[2] - him.at[2]), more = d.near ? 6 : 0
  // Nor one that comes behind him, for he looks ahead.
  const seen = away < NEAR + more && (d.gone > r.gone - BEHIND - more || away < BEHIND)
  if (!seen && !(car.air && d.near)) return slide(d, s, t, p, fast, k.pull)
  // Whoever was in a hurry drives like everybody else before he sees it.
  if (!d.near) car.v = Math.min(car.v, along(t, p.fast, d.s))
  d.near = true
  const key: Input = quirk(d, steer(t, car, SPECS[d.who], d.s, (at) => lineAt(t, p, at) + d.lane, fast), r, s, w, t)
  // With a cone over his eyes he goes straight on.
  const blind = d.hat > 0 && d.s > 64 && d.s < 150
  if (blind) Object.assign(key, { lean: 0, drive: 1 })
  if (d.dazed) {
    d.dazed--
    Object.assign(key, { lean: 0, drive: car.v > 0.5 ? -0.5 : 0 })
    if (!d.dazed) back(d, w, t, p)
  }
  const felt = d.flew ? move(car, {}, flight(w)) : move(car, key, road(w, bodies))
  kick(car, d.s, t)
  draw(car, d.s, d.off, t)
  if (d.via || main.less) hopHole(car, s)
  if (d.flew && !car.air && s.tick > d.flew + 20) {
    d.flew = 0
    spill(d, s)
  }
  if (felt.knocks.some((n) => n.who && n.hard > 2)) d.bumped = s.tick
  const came = follow(t, d, car.at)
  over(d, came, t)
  // Each lap is another day.
  if (lapOf(d.gone, t) !== lap) d.mood = 0.975 + 0.05 * roll(s)
  if (blind && (felt.knocks.some((n) => n.hard > 3 && !n.who) || Math.abs(d.off) > 12 || d.s > 120)) lose(d, w, s)
  // Off the road, on its side or against something: it is back on it before one has looked twice.
  d.stuck = came < 0.02 && !car.air && halt === null ? d.stuck + 1 : Math.max(0, d.stuck - 2)
  const low = car.at[1] < pointAt(t, d.s)[1] - 3 && !(d.s > t.lip - 2 && d.s < t.land)
  if (d.dazed) return
  if (d.stuck > 75 || Math.abs(d.off) > 13 || low) back(d, w, t, p)
}

/** The cone comes off his head, and he sits there for a moment. */
function lose(d: Duck, w: World, s: State) {
  const r = s.game as Rally, head = headOf(d), v = speedOf(d.car)
  throwCone(s, spare(w, r.spares++), add(head.o, [0, 0.8, 0]), [v[0] * 0.5, 6, v[2] * 0.5], [4, 3, 5])
  Object.assign(d, { hat: 0, dazed: 70, bumped: s.tick })
  say(s, 'knock', 3, d.car.at, 1, 'tyre')
}

/** The world for its wheels: the ground, and everybody else. */
const road = (w: World, near: readonly Near[]) => ({
  under: (x: number, from: number, z: number) => groundAt(w, NOBODY, x, from, z),
  touch: (at: V3, r: number) => touching(w, near, at, r),
  ray: (a: V3, b: V3) => w.solid.ray(a, b),
})
const NOBODY: readonly Near[] = []
/** Shot out of the tip nothing is in its way until it is down. */
const flight = (w: World) => ({ ...road(w, NOBODY), touch: () => [], ray: () => null })

/** Set down on its line, a hand above the road. */
function back(d: Duck, w: World, t: Track, p: Plan) {
  const s = d.s > t.lip - 4 && d.s < t.land + 6 ? t.land + 8 : d.s
  const at = pointAt(t, s, lineAt(t, p, s)), y = w.solid.under(at[0], at[1] + 4, at[2])?.y ?? at[1]
  Object.assign(d.car, newCar(d.car.model, { at: [at[0], y + 0.8, at[2]], yaw: yawAt(t, s) }), { v: 9 })
  d.gone += gap(t, d.s, s)
  Object.assign(d, { s, off: lineAt(t, p, s), lane: 0, stuck: 0 })
}

/** Once somebody has opened it number 1 always goes over the jetty, the cabinet never does, and the others on a good day. */
const takesJetty = (d: Duck, s: State, t: Track): boolean =>
  t.way > 0 && !t.less && d.s > SHORT.from - 14 && d.s < SHORT.from - 3 && !!jettyOf(s)?.open && (d.who === 'one' || (d.who !== 'cabinet' && d.mood > 1))
/** On the jetty a metre counts for more, for there are fewer of them; and at its end it is on the road again. */
function over(d: Duck, more: number, t: Track) {
  if (!d.via) return
  const all = SHORT.to - SHORT.from
  if (d.s > SHORT.from && d.s <= SHORT.to - t.less) d.gone += more * (all / (all - t.less) - 1)
  if (d.s > SHORT.to - t.less && d.s < SHORT.to) Object.assign(d, { via: false, s: d.s + t.less })
}

/** Far away: along its line, at the height of the road, and through the air where that is missing. */
function slide(d: Duck, s: State, t: Track, p: Plan, fast: number, pull: number) {
  const { car } = d
  car.v += clamp(fast - car.v, -18 * DT, (fast > 31 ? 30 : pull * Math.max(0.1, 1 - (car.v / 31) ** 2)) * DT)
  const more = car.v * DT
  d.gone += more
  d.s = (d.s + more) % t.long
  over(d, more, t)
  d.off += (lineAt(t, p, d.s) + d.lane - d.off) * 0.06
  const at = pointAt(t, d.s, d.off)
  let y = at[1]
  if (d.s > t.foot && d.s < t.land + 14) {
    const from = pointAt(t, t.foot)[1], to = pointAt(t, t.land + 14)[1]
    const u = (d.s - t.foot) / (t.land + 14 - t.foot)
    y = mix(from, to, u) + 6.5 * 4 * u * (1 - u) * 0.8
  }
  car.at = [at[0], y, at[2]]
  Object.assign(car, { yaw: yawAt(t, d.s), pitch: 0, roll: 0, side: 0, vy: 0, spin: [0, 0, 0], air: 0, steer: 0 })
  car.wheels.forEach((o, i) => { o.turn = (o.turn + more / CARS[car.model].wheels[i][1]) % (Math.PI * 2) })
  d.near = false
  if (d.bag.length && d.s > t.lip && d.s < t.land) spill(d, s)
}

/** Whom one can bump into: not those who stick in the tip or fly. */
const solids = (me: Field) => me.ducks.filter((d) => d.near && !d.held && !d.flew)

export const FIELD = 'race.ducks'
export const fieldOf = (s: State): Field => s.cast[FIELD] as Field

export const field: Actor<Field> = {
  id: FIELD, at: [215, 0, 110], wakes: 1e4, seen: 1e4,
  begin: () => ({ ducks: [] }),
  step(me, s, w) {
    const r = s.game as Rally
    if (!r || (r.done && since(r, s) >= END.cut)) return
    const his: Near = { actor: field as Actor, i: -1, body: bodyOf(s.ride as Car, HIS, 0.35, CARS.racer.mass) }
    const all: Near[] = me.ducks.map((d, i) => ({ actor: field as Actor, i, body: bodyOf(d.car, KINDS[d.who].half, KINDS[d.who].low, KINDS[d.who].mass) }))
    me.ducks.forEach((d, i) => {
      const others = all.filter((o) => o.i !== i && solids(me).includes(me.ducks[o.i]))
      if (!s.fall) others.push(his)
      stepDuck(d, w, s, r, me, others)
      all[i] = { ...all[i], body: bodyOf(d.car, KINDS[d.who].half, KINDS[d.who].low, KINDS[d.who].mass) }
    })
  },
  body: (me) => solids(me).map((d) => bodyOf(d.car, KINDS[d.who].half, KINDS[d.who].low, KINDS[d.who].mass)),
  hit(me, i, hard, s) {
    const d = solids(me)[i]
    if (d && hard > 2) d.bumped = s.tick
  },
  draw(me, sink, s, shot) {
    for (const d of me.ducks) {
      const away = Math.hypot(d.car.at[0] - shot.at[0], d.car.at[2] - shot.at[2])
      // Nor one that the eye is in.
      if ((away > 12 && !shot.see(d.car.at)) || Math.hypot(away, d.car.at[1] + 1.2 - shot.at[1]) < 2.4) continue
      drawDuck(sink, d, s, away > 48)
    }
  },
}

