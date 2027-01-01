import { clamp, mix3, smooth, sub, turned, type Frame } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { show } from '../../../cast/craft/figure'
import { finch, TUFT, type Finch } from '../../../cast/figures/finch'
import { topOf } from '../../../isle/tower'
import { roll } from '../../../ride/dice'
import { say } from '../../../ride/moments'
import { heightAt } from '../../../solid'
import type { Actor, Site, State, V3, World } from '../../../types'
import { lightAt } from '../../hours'

// Goldfinches on their thistles, four to six of them. They pull out the down and let the wind have it, quarrel about who sits where, and look at him with one eye, and then, for it might not be true, with the
// other. When he comes near fast, or squeaks, all of them are gone at once: up, over the path before his nose, and into the sun, in waves, as they fly, wings shut between two bounds. They come back one after
// the other when he has gone; and if he stands still, the boldest comes first, to the thistle nearest to him, and looks right at him. If he goes on standing still it wants to know what he is from above.

type Act = 'looks' | 'feeds' | 'ruffles' | 'scolds' | 'cowers'
interface Bird {
  /** `starts` is the blink of an eye in which all of them have heard it and none has moved. `rides`: he sits on top of him. */
  does: 'sits' | 'starts' | 'hops' | 'away' | 'comes' | 'rides'
  since: number
  /** Which thistle is his, or where he is going; -1 is the helmet. */
  seat: number
  at: V3; v: V3; yaw: number
  /** Leaning into a bend, in radians. And where a hop began, and how many ticks it takes. */
  bank: number; from: V3; takes: number
  act: Act; begun: number; till: number
  /** His head, to its left, up and tipped to its side: as it is, and where it jerks to next. */
  head: [number, number, number]; to: [number, number, number]; next: number; eye: 1 | -1
}
interface Down { at: V3; tick: number }
export interface Charm {
  birds: Bird[]
  /** When they went up, 0: they have not; where to, one point after the other; and when the first may come back. */
  up: number; aims: V3[]; back: number
  /** Ticks he has stood still. */
  still: number
  /** The tick from which on the boldest may go and look at him from above again. */
  bold: number
  downs: Down[]
  /** How far each thistle is down under whoever has just come to it, in metres, and how fast. */
  dips: number[]; dipV: number[]
}

/** Metres within which they watch him; so near he may come before it is too much, on the ground and for each metre a second he is fast, and how fast that is at least; and nearer than that he may not come at all. */
const SEES = 36, NEAR = 7, EACH = 1.6, FAST = 4, TOUCH = 3.4
/** Metres from which on he is gone; and ticks after which whoever stands still is a thing. */
const GONE = 42, STILL = 240
/** A bound: ticks, how high it goes, and for how much of it he beats his wings. */
const BOUND = 50, WAVE = 0.62, BEATS = 0.58
const WIND: V3 = [0.84, 0.1, 0.54]
/** How long a tuft of down is in the air, in ticks. */
const FLOATS = 420

const away = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const himOf = (s: State): V3 => s.fall?.him.at ?? s.ride.at
const round = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const bump = (u: number): number => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI))
/** Where in his bound he is, 0 to 1: at 0 he is at the bottom of it. */
const phase = (b: Bird, i: number, tick: number): number => (((tick - b.since) / BOUND + (b.does === 'away' ? 0 : 0.37 * i)) % 1 + 1) % 1
/** He goes on as he goes, a little more towards `aim`. */
function steer(b: Bird, aim: V3, speed: number, quick: number, w: World, low: number): void {
  const d = sub(aim, b.at), l = Math.hypot(...d) || 1, was = Math.atan2(-b.v[2], b.v[0])
  b.v = mix3(b.v, [(d[0] / l) * speed, (d[1] / l) * speed, (d[2] / l) * speed], quick)
  const turn = round(Math.atan2(-b.v[2], b.v[0]) - was)
  b.bank += (clamp(-turn * 16, -1.1, 1.1) - b.bank) * 0.14
  const at: V3 = [b.at[0] + b.v[0] / 60, b.at[1] + b.v[1] / 60, b.at[2] + b.v[2] / 60], floor = low ? heightAt(w.land, at[0], at[2]) + low : -Infinity
  b.at = at[1] < floor ? [at[0], at[1] + (floor - at[1]) * 0.1, at[2]] : at
  b.yaw = Math.atan2(-b.v[2], b.v[0])
}
function acts(b: Bird, act: Act, tick: number, lasts: number): void { b.act = act; b.begun = tick; b.till = tick + lasts }
function sits(b: Bird, at: V3, tick: number, seat: number): void { Object.assign(b, { does: 'sits', since: tick, at, v: [0, 0, 0], seat, bank: 0 }); acts(b, 'looks', tick, 50) }

/** How far down that thistle is just now, in metres, under whoever sits on it: for whoever draws the thistle. */
export const nodOf = (s: State, id: string, seat: number): number => (s.cast[id] as Charm | undefined)?.dips[seat] ?? 0

/** Goldfinches on `seats`: the tops of thistles, and which way whoever sits there looks when nobody is about. */
export function finches(site: Site, id: string, seats: readonly V3[], yaws: readonly number[] = []): void {
  const n = seats.length, mid = [0, 1, 2].map((k) => seats.reduce((sum, p) => sum + p[k]! / n, 0)) as unknown as V3
  const free = (me: Charm, k: number): boolean => me.birds.every((b) => b.seat !== k)
  const sit = (me: Charm, k: number): V3 => [seats[k]![0], seats[k]![1] - me.dips[k]!, seats[k]![2]]
  /** All of them at once. */
  function burst(me: Charm, s: State): void {
    const him = himOf(s), { yaw, v } = s.ride, sun = lightAt((s.game as { hour?: number } | null)?.hour ?? 0).light.sun!, flat = Math.hypot(sun[0], sun[2]) || 1
    const ahead = 7.5 + clamp(v, 0, 12) * 0.9, over: V3 = [him[0] + Math.cos(yaw) * ahead, him[1] + 5.4, him[2] - Math.sin(yaw) * ahead]
    const into = (far: number, up: number): V3 => [over[0] + (sun[0] / flat) * far, over[1] + up, over[2] + (sun[2] / flat) * far]
    Object.assign(me, { up: s.tick, aims: [over, into(18, 3.4), into(40, 9)], back: 0, still: 0 })
    say(s, 'finches-up', 3, mid)
    for (const [i, b] of me.birds.entries()) {
      if (b.does === 'away') continue
      const flew = b.does === 'comes' || b.does === 'hops'
      Object.assign(b, { does: flew ? 'away' : 'starts', since: s.tick + (flew ? 0 : 4 + ((i * 5) % 7)), seat: -2 })
    }
  }
  /** What to do next, on a thistle. */
  function chooses(me: Charm, i: number, s: State, far: number): void {
    const b = me.birds[i]!, u = roll(s), beside = me.birds.findIndex((o, k) => k !== i && o.does === 'sits' && o.act !== 'cowers' && away(o.at, b.at) < 5.5)
    const near = seats.map((_, k) => k).filter((k) => free(me, k) && away(seats[k]!, b.at) < 9)
    if (far < SEES && u < 0.62) return acts(b, 'looks', s.tick, 70 + roll(s) * 90)
    if (u < 0.45) return acts(b, 'feeds', s.tick, 128)
    if (u < 0.55) return acts(b, 'ruffles', s.tick, 64)
    if (u < 0.72 && beside >= 0) {
      const o = me.birds[beside]!
      say(s, 'finch-scolds', 1, b.at, 0.6)
      acts(b, 'scolds', s.tick, 62)
      acts(o, 'cowers', s.tick, 54)
      for (const [one, other] of [[b, o], [o, b]] as const) one.to = [clamp(round(Math.atan2(-(other.at[2] - one.at[2]), other.at[0] - one.at[0]) - one.yaw), -2.2, 2.2), 0.1, 0]
      return
    }
    if (u < 0.86 && near.length) return hops(me, b, near[Math.floor(roll(s) * near.length)]!, s)
    if (roll(s) < 0.3) say(s, 'finch-chats', 1, b.at, 0.5)
    acts(b, 'looks', s.tick, 50 + roll(s) * 80)
  }
  function hops(me: Charm, b: Bird, seat: number, s: State): void {
    Object.assign(b, { does: 'hops', since: s.tick, seat, from: b.at, takes: Math.round(14 + away(seats[seat]!, b.at) * 4.5) })
    say(s, 'finch-hops', 1, b.at, 0.4)
  }
  /** Which way his head goes: at him, first with one eye and then with the other, or at whatever else there is. */
  function looks(b: Bird, i: number, s: State, him: V3, far: number): void {
    if (b.act === 'looks' && s.tick >= b.next) {
      b.next = s.tick + 24 + roll(s) * 44
      if (far < SEES) {
        const left = round(Math.atan2(-(him[2] - b.at[2]), him[0] - b.at[0]) - b.yaw), down = Math.atan2(b.at[1] + 0.9 - him[1] - 2.2, Math.hypot(him[0] - b.at[0], him[2] - b.at[2]))
        // Right at him, the one who dares; all the others keep their beaks out of it.
        const straight = i === 0 && far < 12 && roll(s) < 0.55
        b.eye = b.eye > 0 ? -1 : 1
        const side = Math.abs(left + b.eye * 1.05) > 2.5 ? -b.eye : b.eye
        b.to = straight ? [clamp(left, -2.4, 2.4), clamp(-down, -0.8, 0.5), (roll(s) - 0.5) * 0.9] : [clamp(left + side * 1.05, -2.5, 2.5), 0.05, side * clamp(down, -0.4, 0.75)]
      } else b.to = [(roll(s) - 0.5) * 2.8, (roll(s) - 0.45) * 0.7, (roll(s) - 0.5) * 0.5]
    }
    // It jerks there, and stands.
    for (const k of [0, 1, 2] as const) b.head[k] += (b.to[k] - b.head[k]) * 0.34
  }
  site.actor<Charm>({
    id, at: mid, wakes: 125, seen: 125, roams: true, hears: 30,
    begin(dice) {
      const order = seats.map((_, k) => ({ k, by: dice() })).sort((a, b) => a.by - b.by).map(({ k }) => k), many = Math.max(1, Math.min(n - 1, 4 + Math.floor(dice() * 3)))
      return {
        birds: order.slice(0, many).map((seat): Bird => ({ does: 'sits', since: 0, seat, at: seats[seat]!, v: [0, 0, 0], yaw: yaws[seat] ?? dice() * 6.28, bank: 0, from: seats[seat]!, takes: 0, act: 'looks', begun: 0, till: Math.round(dice() * 120), head: [0, 0, 0], to: [0, 0, 0], next: 0, eye: 1 })),
        up: 0, aims: [], back: 0, still: 0, bold: 0, downs: [], dips: seats.map(() => 0), dipV: seats.map(() => 0),
      }
    },
    where: () => mid,
    heard(me, s) { if (!me.up || me.birds.some((b) => b.does !== 'away')) burst(me, s) },
    step(me, s, w) {
      const him = himOf(s), fast = s.fall ? 9 : Math.abs(s.ride.v), t = s.tick
      me.still = fast < 0.35 && !s.fall && !s.rail ? me.still + 1 : 0
      for (let k = 0; k < n; k++) {
        const on = me.birds.some((b) => b.does === 'sits' && b.seat === k)
        me.dipV[k]! += ((on ? 0.09 : 0) - me.dips[k]!) * 1.5 - me.dipV[k]! * 0.1
        me.dips[k]! += me.dipV[k]! / 60
      }
      me.downs = me.downs.filter((d) => t - d.tick < FLOATS)
      const near = Math.min(...me.birds.map((b) => (b.does === 'away' || b.does === 'starts' || b.does === 'rides' ? 99 : Math.hypot(b.at[0] - him[0], b.at[2] - him[2], Math.max(0, b.at[1] - him[1] - 9)))))
      if ((near < NEAR + EACH * Math.min(fast, 11) && fast > FAST) || (near < TOUCH && fast > 0.8) || (me.birds.some((b) => b.does === 'rides') && fast > 0.9)) burst(me, s)
      const far = away(mid, him), calm = me.up > 0 && t - me.up > 170 && (far > GONE || me.still > STILL || (t - me.up > 900 && fast < 4 && far > 14))
      if (!calm) me.back = 0
      else if (!me.back) me.back = t
      for (const [i, b] of me.birds.entries()) {
        const d = away(b.at, him)
        if (b.does === 'sits') {
          b.at = sit(me, b.seat)
          looks(b, i, s, him, d)
          // Who has him behind him turns round, in a little jump.
          const left = round(Math.atan2(-(him[2] - b.at[2]), him[0] - b.at[0]) - b.yaw)
          if (b.act === 'looks' && d < SEES * 0.7 && Math.abs(left) > 2.1 && t >= b.till) { b.yaw = round(b.yaw + left * 0.75); b.since = t; b.head[0] = b.to[0] = 0; b.till = t + 40 }
          if (b.act === 'feeds' && t === Math.floor(b.begun + 52)) say(s, 'finch-pulls', 1, b.at, 0.4)
          if (b.act === 'feeds' && t === Math.floor(b.begun + 84)) me.downs.push({ at: atBeak(b), tick: t })
          // He who was scolded has somewhere else to be.
          if (b.act === 'cowers' && t >= b.till) { const other = seats.findIndex((_, k) => free(me, k) && away(seats[k]!, b.at) < 11); if (other >= 0) { hops(me, b, other, s); continue } }
          if (t >= b.till) chooses(me, i, s, d)
          // He has stood there for a while now.
          if (i === 0 && me.still > STILL && !me.up) {
            const k = nearest(me, him, b.seat)
            if (k !== b.seat && away(seats[k]!, him) < away(b.at, him) - 0.5) hops(me, b, k, s)
          }
          if (i === 0 && me.still > STILL + 170 && t > me.bold && d < 22 && t - b.since > 150) { Object.assign(b, { does: 'comes', since: t, seat: -1, v: [0, 3, 0] }); me.bold = t + 2700; say(s, 'finch-hops', 1, b.at, 0.5) }
        } else if (b.does === 'starts') {
          if (t >= b.since) { Object.assign(b, { does: 'away', since: t, v: [Math.cos(b.yaw) * 2 + (roll(s) - 0.5) * 5, 8 + roll(s) * 2.5, -Math.sin(b.yaw) * 2 + (roll(s) - 0.5) * 5] }); me.downs.push({ at: b.at, tick: t }) }
        } else if (b.does === 'hops') {
          const u = (t - b.since) / b.takes, to = sit(me, b.seat), high = 0.5 + 0.12 * away(b.from, to)
          b.at = [b.from[0] + (to[0] - b.from[0]) * u, b.from[1] + (to[1] - b.from[1]) * u + Math.sin(u * Math.PI) * high, b.from[2] + (to[2] - b.from[2]) * u]
          b.yaw += round(Math.atan2(-(to[2] - b.from[2]), to[0] - b.from[0]) - b.yaw) * 0.25
          if (u >= 1) { sits(b, to, t, b.seat); me.dipV[b.seat]! += 1.5 }
        } else if (b.does === 'away') {
          const age = t - b.since, o = i - (me.birds.length - 1) / 2
          // One point after the other, each a little beside the others; and there they dance until the air is clear.
          const leg = Math.min(2, Math.floor(age / 46)), aim = me.aims[leg]!, turns = t * 0.021 + i * 0.75
          const to: V3 = leg < 2 ? [aim[0] + o * 1.5, aim[1] + 0.9 * Math.sin(i * 2.1), aim[2] - o * 1.3] : [aim[0] + Math.cos(turns) * (8 + 0.8 * i), aim[1] + 1.6 * Math.sin(i * 1.7 + t * 0.013), aim[2] + Math.sin(turns) * (8 + 0.8 * i)]
          steer(b, to, leg < 2 ? 15 : 11, 0.05 + 0.05 * Math.min(1, age / 30), w, 3)
          if (age > 40 && (age + i * 17) % 90 === 0 && d < 70) say(s, 'finch-twitters', 1, b.at, 0.5)
          if (me.back && t >= me.back + i * 52 + (i ? 46 : 0)) {
            const seat = i || me.still <= STILL ? nearest(me, me.still > STILL ? b.at : seats[(i * 3) % n]!) : nearest(me, him)
            Object.assign(b, { does: 'comes', since: t, seat })
          }
        } else if (b.does === 'comes') {
          const to = b.seat < 0 ? topOf(s).o : sit(me, b.seat), left = away(to, b.at), up = Math.min(2.2, left * 0.22)
          steer(b, [to[0], to[1] + up, to[2]], clamp(left * 2.1, 1.8, 12), 0.075 + 0.2 * clamp(1 - left / 4), w, left > 9 ? 3 : 0)
          if (left < 0.34) {
            if (b.seat < 0) { Object.assign(b, { does: 'rides', since: t, at: to, yaw: s.ride.yaw, bank: 0 }); say(s, 'finch-lands', 2, to) }
            else { sits(b, to, t, b.seat); me.dipV[b.seat]! += 2.1; if (!i || roll(s) < 0.4) say(s, 'finch-chats', 1, to, 0.5) }
          }
          if (t - b.since > 700) sits(b, b.seat < 0 ? b.at : to, t, Math.max(0, b.seat))
        } else {
          b.at = topOf(s).o
          b.yaw += round(s.ride.yaw - b.yaw) * 0.2
          if (t - b.since === 104 || t - b.since === 113) say(s, 'finch-knocks', 1, b.at)
          if (t - b.since > 150) Object.assign(b, { does: 'comes', since: t, seat: nearest(me, him), v: [Math.cos(b.yaw), 4, -Math.sin(b.yaw)] })
        }
      }
      if (me.up && me.birds.every((b) => b.does === 'sits')) me.up = 0
    },
    draw(me, sink, s, shot) {
      if (away(mid, shot.at) > 140) return
      for (const [i, b] of me.birds.entries()) finch(sink, ...poseOf(b, i, s.tick))
      for (const d of me.downs) { const f = floats(d, s.tick); show(sink, TUFT, { all: f }) }
      for (const b of me.birds) if (b.act === 'feeds' && b.does === 'sits' && s.tick - b.begun > 54 && s.tick - b.begun < 84) show(sink, TUFT, { all: turned(atBeak(b, s.tick), s.tick * 0.02, 0.5, -0.9) })
    },
  } satisfies Actor<Charm>)
  /** Of the thistles nobody has the one nearest to a point. */
  function nearest(me: Charm, p: V3, own = -3): number {
    let [best, d] = [0, Infinity]
    for (let k = 0; k < n; k++) if (k === own || free(me, k)) { const l = away(seats[k]!, p); if (l < d) [best, d] = [k, l] }
    return best
  }
}

/** Where a tuft has got to by now: the wind has it, it turns, and at the end it is only light. */
function floats({ at, tick }: Down, now: number): Frame {
  const t = (now - tick) / 60, own = at[0] * 3.1 + tick, size = clamp(t * 5) * (1 - smooth((t * 60 - FLOATS + 90) / 90))
  const f = turned([at[0] + WIND[0] * t * 0.9 + 0.3 * Math.sin(t * 1.1 + own), at[1] + 0.32 * t + 0.2 * Math.sin(t * 1.7 + own * 2), at[2] + WIND[2] * t * 0.9 + 0.3 * Math.cos(t * 0.9 + own)], t * 0.7 + own, 0.35 * Math.sin(t * 1.3 + own), 0.3 * Math.cos(t))
  const k = (v: V3): V3 => [v[0] * size, v[1] * size, v[2] * size]
  return { o: f.o, x: k(f.x), y: k(f.y), z: k(f.z) }
}
/** The tip of his beak as he pulls, near enough. */
const atBeak = (b: Bird, now = b.begun + 84): V3 => { const u = smooth((now - b.begun - 50) / 12), out = 0.55 + 0.42 * u, a = b.yaw + b.head[0] * 0.7; return [b.at[0] + Math.cos(a) * out, b.at[1] + 0.32 + 0.6 * u, b.at[2] - Math.sin(a) * out] }

/** Wings that beat, at one moment of it: high, then down and forward, the ends always a little late. */
const beats = (t: number, how = 1): Pick<Finch, 'open' | 'lift' | 'bends'> => { const a = t * 0.93; return { open: 0.86 + 0.14 * Math.sin(a), lift: 0.22 + 0.98 * how * Math.cos(a), bends: 0.5 * how * Math.cos(a + 1.2) - 0.1 } }

/** How he is at a tick: where, and in what pose. */
function poseOf(b: Bird, i: number, t: number): [Frame, Finch] {
  const age = t - b.since, [turn, nod, tips] = b.head, shut = blink(t / 60, i)
  if (b.does === 'away' || b.does === 'comes' || b.does === 'hops') {
    const left = b.does === 'comes' ? 1 : 0, speed = Math.hypot(b.v[0], b.v[2]), u = phase(b, i, t)
    if (b.does === 'hops') {
      const k = age / b.takes, down = smooth((k - 0.6) / 0.4)
      return [turned(b.at, b.yaw, 0, 0.5 * bump(k)), { flies: bump(clamp(k * 1.2)) * (1 - down), ...beats(t + i * 3, 0.9), fans: 0.8, mien: { shut } }]
    }
    // Coming down he stands on his tail, brakes with all he has, and puts his feet before him.
    const near = left ? clamp(1 - (speed - 2) / 5) : 0, high = left ? 1 - near : clamp(age / 26), wave = -Math.cos(u * Math.PI * 2) * WAVE * high, climbs = (Math.sin(u * Math.PI * 2) * WAVE * high * Math.PI * 2 * 60) / BOUND
    const pitch = Math.atan2(b.v[1] + climbs, Math.max(speed, 3)) * (1 - near) + 0.55 * near, shutting = near > 0.25 || age < 34 && !left ? 0 : smooth((u - BEATS) / 0.07) * (1 - smooth((u - 0.95) / 0.05)), wings = beats(t + i * 5)
    return [turned([b.at[0], b.at[1] + wave, b.at[2]], b.yaw, b.bank, pitch), { flies: 1 - 0.85 * smooth(near * 1.3 - 0.2), ...wings, open: (wings.open ?? 1) * (1 - shutting), fans: Math.max(near, 0.5 * Math.abs(b.bank)), nod: -pitch * 0.5, mien: { shut: 0 } }]
  }
  const f = turned(b.at, b.yaw)
  if (b.does === 'starts') return [f, { puff: -0.5, rears: 0.18, crouch: 0.35 * clamp(1 - (b.since - t) / 4), turn, nod: 0.12, mien: { shut: 0 } }]
  if (b.does === 'rides') {
    // Up there he looks about; then he bends down, right over the edge of the helmet, and looks him in the face. And knocks: is anybody in?
    const over = smooth((age - 42) / 12) * (1 - smooth((age - 88) / 10)), knocks = bump((age - 98) / 9) + bump((age - 107) / 9), land = 1 - smooth(age / 12)
    return [f, { rears: -0.95 * over - 0.5 * knocks, crouch: 0.35 * over + 0.4 * knocks, nod: -0.75 * over - 1.0 * knocks, turn: (1 - over) * (age < 22 ? 0.9 : age < 42 ? -0.9 : 0) + 0.25 * over * Math.sin(age * 0.2), tips: 0.5 * over, tail: 0.4 * over, open: 0.5 * land, lift: 0.8 * land, mien: { shut: over ? blink(t / 34, 3) : shut } }]
  }
  // He has just come down, or turned round where he sits.
  const soft = 1 - smooth(age / 14), u = t - b.begun, p: Finch = { turn, nod, tips, crouch: 0.6 * soft * bump(clamp(age / 14 + 0.3)), tail: 0.22 * soft * Math.sin(age * 0.9), puff: 0.25 + 0.06 * Math.sin(t / 34 + i), mien: { shut } }
  if (b.act === 'feeds') {
    const down = smooth(u / 12) * (1 - smooth((u - 56) / 9)), tug = u > 16 && u < 56 ? Math.max(0, Math.sin((u - 16) * 0.47)) ** 2 : 0, eats = u > 88 ? Math.max(0, Math.sin(u * 0.55)) : 0
    return [f, { ...p, turn: turn * 0.7 * (1 - down) + 0.3 * down * Math.sin(b.begun), nod: -1.12 * down + 0.36 * tug * down + (u > 60 ? 0.12 : 0), rears: -0.62 * down + 0.16 * tug * down, crouch: 0.5 * down, gape: 0.3 * tug + 0.35 * eats, tips: 0.35 * Math.sin(u * 0.11) * down, tail: 0.25 * down + 0.12 * tug }]
  }
  if (b.act === 'ruffles') { const k = bump(u / 60); return [turned(b.at, b.yaw, 0.09 * k * Math.sin(u * 1.5)), { ...p, puff: 0.25 + 1.05 * k, open: k > 0.35 ? 0.16 : 0, lift: -0.5, tail: 0.3 * k * Math.sin(u * 1.1), fans: 0.6 * k, nod: 0.25 * k, turn: turn * (1 - k) + 0.25 * k * Math.sin(u * 1.2), mien: { shut: Math.max(shut, smooth((k - 0.4) / 0.2)) } }] }
  if (b.act === 'scolds') { const k = smooth(u / 8) * (1 - smooth((u - 50) / 10)); return [f, { ...p, rears: -0.5 * k, puff: 0.6 * k, open: 0.5 * k, lift: 0.55 + 0.2 * Math.sin(u * 1.3), bends: -0.3, gape: k * (0.6 + 0.4 * Math.sin(u * 0.9)), nod: 0.1 * k, fans: k }] }
  if (b.act === 'cowers') { const k = smooth(u / 9); return [f, { ...p, rears: 0.4 * k, puff: -0.4 * k, gape: u > 26 && u < 40 ? 0.7 : 0, nod: 0.25 * k, mien: { shut: 0 } }] }
  return [f, p]
}
