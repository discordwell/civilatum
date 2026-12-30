// The fourth round: Grandma wants a word with it. From the end of the map back to the house. She sits in a deck chair on top of the
// tower, the handbag on her knees, and the storm runs away in front of them; each time it stumbles she gets it, and it is smaller.
import { clouded } from '../../draw/kept'
import { add, atIn, mul, Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { at, block, hex, line, puff, tau } from '../../cast/paint'
import { pair, standing, type Pose } from '../../../roll/pose'
import { dog, grandma, kid, mom, stormWall } from '../../cast'
import { mouse } from '../../hero/mouse'
import { kennel } from '../../places/exit/house'
import { write } from '../../signs'
import { say } from '../../ride'
import { frameOf } from '../../ride/cars'
import { STUFF, type Car, type Eye, type Place, type State } from '../../types'
import { stepDropped } from './drop'
import { led, stepLoad, unstick, where } from './drive'
import type { Trip } from './state'
import { speak } from './talk'
import { BACK, GAP, LONG } from './way'
import type { World } from '../../types'

/** The canyon as one comes to it from this side, and how far one has to get. */
const EDGE = LONG - GAP.to, OVER = LONG - GAP.from
/** Here the car stands at last: before the drive. */
export const HOME_AT = LONG - 5
const HITS = 6
/** So big is it after each hit: the whole wall is 74 m high. */
const SIZES = [0.19, 0.155, 0.12, 0.09, 0.065, 0.042, 0.026] as const

export interface Chase {
  way: number
  v: number
  hits: number
  /** The ticks at which it stumbled last, was hit last, woke up. */
  stumbled: number
  hit: number
  woke: number
  /** The farthest it has got to the west: up to there the world has its colours back. */
  x: number
  /** Grandma has come down: the tick; she jogs beside the car and climbs up again. */
  down: number
  /** In the air over the canyon. */
  flies: number
}
export const newChase = (): Chase => ({ way: OVER + 26, v: 0, hits: 0, stumbled: -999, hit: -999, woke: 0, x: BACK.at(OVER + 6).x, down: -999, flies: 0 })

const JOG = 4.4
export const jogs = (h: Chase, tick: number) => tick - h.down < JOG * 60
const sizeOf = (h: Chase, tick: number): number => mix(SIZES[Math.max(0, h.hits - 1)]!, SIZES[h.hits]!, ease((tick - h.hit) / 24))

/** One tick of it. True when they are home. */
export function stepHome(r: Trip, s: State, w: World): boolean {
  const c = s.ride as Car, h = r.chase!
  where(r, s)
  led(r, s)
  // It is she who comes off first. She jogs, and climbs up again.
  if (!jogs(h, s.tick) && r.tower.tip && Math.abs(r.tower.lean) > 43) {
    h.down = s.tick
    Object.assign(r.tower, { lean: r.tower.tip * 20, leanV: -r.tower.tip * 40, tip: 0, holds: JOG * 60 + 60 })
    say(s, 'gran.jogs', 3, c.at)
    speak(r, s, 'fine')
  }
  stepLoad(r, s)
  stepDropped(r, w, s.tick)
  over(r, s)
  unstick(r, s)

  const gap = h.way - r.way, t = (s.tick - h.stumbled) / 60, struck = (s.tick - h.hit) / 60
  if (!h.woke) {
    // It lies on the other side and sleeps, until something comes flying.
    if (h.flies || gap < 40) {
      h.woke = s.tick
      say(s, 'wakes', 3, BACK.beside(h.way, 0))
      speak(r, s, 'runs')
    }
    return false
  }
  if (h.hits >= HITS) {
    // As big as the dog. It runs home, too.
    h.v += (Math.max(24, c.v + 9) - h.v) * 0.05
    h.way = Math.min(LONG + 12, h.way + h.v / 60)
  } else {
    // How far they are says how often it has to stumble, so that it is small by the time they are there.
    const due = clamp((r.way - OVER - 30) / (LONG - OVER - 190)) * HITS, late = due > h.hits + 0.7
    const trips = t < (late ? 2.5 : 1.7), slow = c.v < 10
    const want = struck < 0.9 ? 46 : trips ? 5 : slow ? (gap > 30 ? 0 : 12) : clamp(c.v + (25 - gap) * 0.7, 6, 29)
    h.v += (want - h.v) * (trips ? 0.16 : 0.08)
    h.way += h.v / 60
    if (!trips && struck > 2 && t > (late ? 5 : 8.5) && gap < 40 && !slow && due > h.hits - 0.15 && Math.abs(BACK.at(r.way + 20).bend) < 0.02) {
      h.stumbled = s.tick
      say(s, 'stumbles', 2, BACK.beside(h.way, 0))
    }
    if (gap < 8.5 && struck > 1.4) {
      // Whether she sits up there or jogs: it gets one.
      h.hits++
      h.hit = s.tick
      h.stumbled = -999
      r.bag = s.tick
      say(s, 'bonk', 4, BACK.beside(h.way, 0), h.hits)
    }
  }
  h.x = Math.min(h.x, BACK.at(h.way + 26).x)
  if (s.tick % 660 === 0) speak(r, s, 'runs')
  return r.way > HOME_AT - 34
}
/** Over the canyon, off the fallen sign: the wind comes up out of it and carries them. */
function over(r: Trip, s: State) {
  const c = s.ride as Car, h = r.chase!
  if (r.way > EDGE - 44 && r.way < EDGE && c.v < 21) c.v += 20 / 60
  if (!h.flies && r.way > EDGE - 1.6 && r.way < OVER) {
    h.flies = s.tick
    c.vy = 15.5
    c.v = Math.max(c.v, 21)
    c.air = 2
    say(s, 'jump', 4, c.at)
  }
  if (!h.flies || r.way > OVER + 16 || !c.air) return
  c.vy += 4.6 / 60
  c.pitch = Math.atan2(c.vy, 20) * 0.5
  c.roll *= 0.9
  c.spin = [0, 0, 0]
  c.v = Math.max(c.v, 20)
  // Nobody falls into it.
  const top = BACK.at(OVER + 3).y
  if (r.way > OVER - 9 && c.at[1] < top + 1) c.vy = Math.max(c.vy, 7)
}

// ---- what one sees of it

const small = new Sink()
/** All of the storm, `k` times its size, its foot at the frame's origin; it looks along +x. What comes back is where its mouth is. */
export function runt(s: Sink, f: Frame, k: number, pose: { shut?: number; glare?: number; time: number }): V3 {
  small.clear()
  const { mouth } = stormWall(small, turned([0, 0, 0], 0), { small: 1, chase: 0.5 + 0.5 * Math.sin(pose.time * 9), ...pose })
  for (let i = 9; i < small.n; i += 10) small.data[i] = clouded(small.data[i]!)
  stamp(s, small, f, k / 0.022)
  return atIn(f, mul(mouth.o, k / 0.022))
}

export function drawChase(s: Sink, r: Trip, st: State) {
  const h = r.chase!, { tick } = st, k = sizeOf(h, tick), t = tick / 60
  if (r.stopped_) return
  const p = BACK.at(Math.min(h.way, LONG - 1)), struck = (tick - h.hit) / 60, trips = tick - h.stumbled < 100 && struck > 2
  const beyond = Math.max(0, h.way - LONG + 1), run = clamp(h.v / 14)
  const o = BACK.beside(Math.min(h.way, LONG - 1), beyond ? -beyond * 0.7 : 1.9)
  const hop = Math.abs(Math.sin(t * (9 - k * 20))) * (1.2 + k * 16) * run
  const asleep = !h.woke
  // It runs backwards, for it has to see her.
  const f = turned([o[0] - 0, o[1] + hop + (asleep ? -2 : 0) + (struck < 0.8 ? Math.sin(struck * 4) * 5 : 0), o[2]], p.yaw + Math.PI + Math.sin(t * 3) * 0.22 * run, asleep ? 0 : Math.sin(t * 9) * 0.1 * run, trips ? -0.42 : -0.12 * run)
  runt(s, f, k * (asleep ? 1.15 : 1), { shut: asleep || struck < 0.7 ? 1 : trips ? 0.5 : 0, glare: Math.sin(t * 1.7) * 0.5, time: t })
}
/** Grandma on top of it all, or beside the car. */
export function granAloft(s: Sink, r: Trip, st: State, top: Frame) {
  const h = r.chase!, { tick } = st, down = (tick - h.down) / 60, hit = (tick - r.bag) / 60
  const near = clamp((14 - (h.way - r.way)) / 5) * Number(h.hits < HITS && !!h.woke)
  const swing = hit < 0.5 ? 1 - ease((hit - 0.1) / 0.4) : near * (0.35 + 0.15 * Math.sin(tick * 0.4))
  const yaw = 0
  if (down > JOG) return void grandma(s, at(top, [0, 0, 0], yaw), { chair: 1, sleep: 0, swing, talk: 0, scream: near > 0.5 ? 1 : 0 } as never)
  const c = frameOf(st.ride as Car), climbs = ease((down - JOG + 0.8) / 0.8), falls = ease(down / 0.7)
  const side = atIn(c, [0.5, 0, 4.4]), o: V3 = down < 0.7 ? [mix(top.o[0], side[0], falls), mix(top.o[1], side[1], falls * falls), mix(top.o[2], side[2], falls)]
    : [mix(side[0], top.o[0], climbs), mix(side[1], top.o[1], climbs), mix(side[2], top.o[2], climbs)]
  grandma(s, turned(o, Math.atan2(-c.x[2], c.x[0])), { run: 1, step: tick * 0.055, swing: 0.2, talk: 0.4 } as never)
}

// ---- the front garden

export const YARD = { hops: 0.4, sits: 2.2, says: 2.6, looks: 5.6, rains: 6.4, card: 9.2, over: 16.5 }
const lawn = (fore: number, off: number, yaw: number, up = 0): Frame => {
  // The road ends at the drive; the lawn goes on.
  const h = BACK.at(HOME_AT)
  return turned(atIn(turned([h.x, h.y, h.z], h.yaw), [fore, up, off]), h.yaw + yaw)
}
const FOLK = { kid: [10.4, -1.9], mom: [8.8, -4.6], grandma: [9, -6.9], dog: [11.2, -5.9], dad: [11, -0.2] } as const
const PET = [13.2, -4.4] as const

export function stepYard(r: Trip, s: State) {
  const now = (x: number) => Math.round(x * 60) === s.tick - r.stopped_
  if (now(0.2)) say(s, 'doors', 2, s.ride.at)
  if (now(YARD.says)) speak(r, s, 'keep')
  if (now(YARD.rains)) say(s, 'rains', 3, s.ride.at)
  if (now(YARD.card)) say(s, 'postcard', 5, s.ride.at, r.chase!.hits)
}
export function yard(s: Sink, r: Trip, st: State, t: number) {
  const { tick } = st, c = frameOf(st.ride as Car), talks = (who: string) => (r.talk.now?.who === who ? 0.5 + 0.4 * Math.sin(tick * 0.5) : 0)
  // It sits on the lawn; then it comes over to him, and rains.
  const goes = ease((t - YARD.looks) / 0.8), from = lawn(PET[0], PET[1], 0.35), over_ = lawn(FOLK.dad[0], FOLK.dad[1], 0.35, 2.7)
  const o: V3 = [mix(from.o[0], over_.o[0], goes), mix(from.o[1], over_.o[1], goes) + Math.sin(goes * Math.PI) * 1.2 + Math.abs(Math.sin(tick * 0.08)) * 0.12, mix(from.o[2], over_.o[2], goes)]
  runt(s, { ...from, o }, 0.026, { shut: Number(tick % 130 < 8), glare: 0, time: tick / 60 })
  if (t > YARD.rains) for (let i = 0; i < 14; i++) {
    const u = ((tick / 60) * 2.4 + i * 0.37) % 1, x = Math.sin(i * 5.1) * 0.75, z = Math.cos(i * 3.7) * 0.75
    line(s, turned(o, 0), [x, -u * 1.9, z], [x + 0.03, -u * 1.9 - 0.32, z], 0.024, hex(0x8fd0f2), 4)
  }
  Object.entries({ mom, kid, grandma, dog }).forEach(([who, draw], i) => {
    const [fore, off] = FOLK[who as 'mom'], g = lawn(fore, off, 0), a = YARD.hops + i * 0.18, u = ease((t - a) / 1.3)
    if (t < a) return
    const door = atIn(c, [i < 1 ? 1.2 : -0.7, 0, -3]), p: V3 = [mix(door[0], g.o[0], u), mix(door[1], g.o[1], u), mix(door[2], g.o[2], u)]
    const going = u < 0.98, toPet = Math.atan2(p[2] - o[2], o[0] - p[0])
    draw(s, turned(p, going ? Math.atan2(door[2] - g.o[2], g.o[0] - door[0]) : toPet), { run: going ? 1 : 0, step: t * 2.9, talk: talks(who), sit: who === 'dog' ? 1 : 0, ...(who === 'kid' && !going ? { point: 0.75 } : null) } as never)
  })
  const [fore, off] = FOLK.dad, g = lawn(fore, off, 0), a = YARD.hops + 0.3, u = ease((t - a) / 1.4), door = atIn(c, [1.2, 0, -3])
  if (t < a) return
  const p: V3 = [mix(door[0], g.o[0], u), mix(door[1], g.o[1], u) + Math.abs(Math.sin(t * 14)) * 0.18 * Number(u < 0.98), mix(door[2], g.o[2], u)]
  const wet = ease((t - YARD.rains) / 0.4)
  const pose: Pose = { ...standing(), yaw: 0, hips: 0, turn: t > YARD.looks - 1.4 ? 0 : -0.8, nod: 0.05 + 0.5 * goes - 0.5 * wet, wide: 0.7 * goes * (1 - wet), ears: 0.4 - 1.1 * wet, shut: wet * 0.55, hands: pair(0.4, -0.05, 0.45), wag: 0.2, curl: 1 }
  mouse(s, st, turned(p, u < 0.98 ? Math.atan2(door[2] - g.o[2], g.o[0] - door[0]) : Math.atan2(p[2] - from.o[2], from.o[0] - p[0]) - 0.5 * wet), pose, 1)
}
export function yardEye(t: number): Eye | null {
  if (t < 0.9) return null
  const u = ease((t - 1) / 6), e = lawn(20.5 - u * 1.4, -6.2 + u * 0.5, 0, 2.7 - u * 0.4), a = lawn(9, -2.9, 0, 1.75)
  return { at: e.o, aim: a.o, up: [0, 1, 0], wide: 0.86 }
}

// ---- its map: the same with a ramp on the other side, and a kennel

export const back: Place = {
  id: 'back', file: 'last exit', x: 0, z: 0, rx: 0, rz: 0,
  build(site) {
    // The sign has fallen, and lies just right. 35 degrees, and nobody has checked that.
    const n = 8, long = 13, high = 5.2
    site.draw((s) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n, (i + 1) / n], y = (u: number) => high * u ** 1.5 + 0.03
        const p = (u: number, z: number): V3 => BACK.beside(EDGE - long + u * long, z, y(u) + BACK.at(EDGE - long).y - BACK.at(EDGE - long + u * long).y)
        const up: V3 = add([0, 1, 0], mul(BACK_X(), -(y(b) - y(a)) / (long / n)))
        s.quad(p(a, -4.6), p(b, -4.6), p(b, 4.6), p(a, 4.6), up, i % 7 === 6 ? hex(0xfff5d7) : hex(0x1f8a63), 0)
        for (const k of [-1, 1]) {
          const [q, w] = [p(a, 4.6 * k), p(b, 4.6 * k)]
          s.quad([q[0], q[1] - 6, q[2]], [w[0], w[1] - 6, w[2]], w, q, [0, 0, k], hex(0x7d8bab), 0)
        }
      }
    }, { solid: true, floor: 'metal', seen: 400 })
    const f = turned(BACK.beside(EDGE - long * 0.42, 0, high * 0.45), BACK.at(EDGE).yaw, 0, 0.42)
    site.draw((s) => write(s, at(f, [0, 0.12, 0], -tau / 4, -tau / 4, 0), 'EXIT', { high: 2.6, wide: 8, colour: hex(0xfff5d7), seed: 8 }), { seen: 300 })
    // On the lawn, for whoever comes to stay.
    const k = lawn(9.5, 5.6, 0.5)
    site.draw((s) => {
      kennel(s, k)
      write(s, at(k, [1.2, 1.88, 0], tau / 4), 'storm (1)', { high: 0.24, wide: 1.32, lines: 1, seed: 3 })
      puff(s, at(k, [2.2, 0.3, 0.9]), [0.3, 0.1, 0.3], hex(0x8fd0f2), 8)
      block(s, at(k, [2.2, 0.05, 0.9]), [0.45, 0.05, 0.45], hex(0xef273a), 0.03)
    }, { solid: true, seen: 200 })
  },
}
const BACK_X = (): V3 => {
  const { yaw } = BACK.at(EDGE - 5)
  return [Math.cos(yaw), 0, -Math.sin(yaw)]
}
