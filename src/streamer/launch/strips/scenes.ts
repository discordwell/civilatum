import { add, cross, hex, Sink, smooth, stamp, sub, turned, unit, within, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { openRind, spin } from '../../roll/cheese'
import { shell } from '../../roll/head'
import { publishButton } from '../../roll/props/summit'
import type { CHANNELS } from '../../content/login'
import { bathDuck, shoeDuck, trolleyDuck } from '../../world/cast'
import { barrelOf, mouthOf, type CannonState } from '../../world/places/flips/cannon'
import { TOP } from '../../world/places/heap/gate'
import { shark } from '../../world/places/plate/shark'
import { underLook } from '../../world/places/under'
import { DEEP } from '../../world/places/under/plan'
import { newWheel } from '../../world/ride/state'
import { write } from '../../world/signs/hand'
import { heightAt } from '../../world/solid'
import { STUFF, type Eye, type Look, type Shot, type Spot, type State, type World } from '../../world/types'
import { round as roundAt } from '../island/beats'
import { greg, gregAt, left } from '../island/greg'
import { falls, whole } from '../island/mice'
import { launch } from '../timing'

// What the seven others do in it, for the page after the show: each in another place, each as he is (content/login.ts). Eight
// pictures of each are taken here by shoot.mjs (?game=streamer&only=launch&scene=strip&feed=gary&frame=3) and shown one after the other.

export type Feed = keyof typeof CHANNELS
export const FRAMES = 8
/** Ticks between two of them. */
const EVERY = 6

export interface Scene {
  at: Spot
  hats: readonly string[]
  ride?: 'wheel' | 'racer'
  /** Ticks that go by before the first, for everybody to wake up. */
  warm?: number
  begin?(s: State, w: World): void
  /** What he does in picture `i`, before the island's own tick. */
  tick?(s: State, i: number, w: World, t: number): void
  eye(i: number, s: State): Eye
  more?(sink: Sink, i: number, s: State, shot: Shot, w: World): void
  /** Draws him, where he is not to be drawn as he always is. */
  him?(sink: Sink, i: number, s: State, shot: Shot): void
  look?(s: State): Look | null
}

const TAU = Math.PI * 2
/** An eye round a point: degrees from the east towards the south, metres off and up; and the point `x` metres left of the middle. */
const round = (p: V3, deg: number, far: number, high: number, x: number, up = 0.4, wide = 0.9): Eye => {
  const a = (deg * Math.PI) / 180
  return { at: [p[0] + Math.cos(a) * far, p[1] + high, p[2] + Math.sin(a) * far], aim: [p[0] + Math.sin(a) * x, p[1] + up, p[2] - Math.cos(a) * x], up: [0, 1, 0], wide }
}
/** Upright towards the eye, for what is written there. */
const lying = ({ at, aim }: Shot): Frame => {
  const z = unit(sub(at, aim)), x = unit(cross([0, 1, 0], z))
  return { o: aim, x, y: cross(z, x), z }
}
const cheese = openRind()
const wheel = (sink: Sink, o: V3, yaw: number, roll: number, lean = 0): void => stamp(sink, cheese, within(turned(o, yaw, lean), { ...spin(roll), o: [0, 1, 0] }))
const wrapped = (i: number): number => (i / FRAMES) * TAU
/** He stands where he is put, and nobody but him holds him. */
const stands = (s: State, at: V3, yaw: number, more: Partial<ReturnType<typeof newWheel>> = {}): void => {
  s.held = 'strip'
  s.ride = { ...newWheel({ at, yaw }), v: 0.3, ...more }
}

const SEA: V3 = [86, 0, 294]
const PLATE: V3 = [0, 4, 238]
/** The way of whoever is thrown off the top. */
const LEAVES = (f: number): V3 => [TOP[0] - f * 1.7, TOP[1] + (f ? 1.2 - f * f * 1.9 : 0), TOP[2] + f * 0.5]
const TOWN: V3 = [-187, 6.2, 86]

export const SCENES: Readonly<Record<Feed, Scene>> = {
  // He came to play with his boss. His boss has found the cannon, and will not come out of it any more.
  gary: {
    at: { at: [213, 8, -168], yaw: 2.2 }, hats: ['tiny'], warm: 40,
    tick(s) {
      const me = s.cast['flips.cannon'] as CannonState | undefined
      if (me) me.yaw = -0.49
      stands(s, [216.4, 8, -168.6], -2.2)
      s.act = { kind: 'shrug', tick: 0 }
    },
    eye: () => round([214, 8, -174], 118, 16, 3.4, 6, 6.8, 1.02),
    more(sink, i, s) {
      const me = s.cast['flips.cannon'] as CannonState | undefined
      if (!me) return
      // Out he comes, over once, and down into it again.
      const f = barrelOf(me), m = mouthOf(me), u = i / FRAMES
      const o = add(add(m, f.x, -1.4), [0, 1, 0], 4 * u * (1 - u) * 4.6)
      whole(sink, s, turned(o, -1.9 + 0.3 * Math.sin(u * TAU), 0, -TAU * smooth(u * 1.3 - 0.15)), falls(i * 0.105), 1.7, 'bowler')
      if (i < 4) for (let k = 0; k < 7; k++) {
        const a = k * 0.9, r = 0.8 + i * 0.75
        whiteBall(sink, add(add(m, [f.x[0] * Math.cos(a) * r, Math.sin(a) * r, f.x[2] * Math.cos(a) * r]), f.x, 0.6), 1.15 * (1 - i / 4.6))
      }
    },
  },
  // Up there in the first three pictures; then he looks down; and then he is where everybody begins.
  lagsalot: {
    at: { at: TOP, yaw: Math.PI }, hats: ['viking'], warm: 20,
    tick(s, i) {
      const fall = Math.min(3, Math.max(0, i - 2))
      if (i > 5) stands(s, PLATE, -0.6, { turn: 2.6, crouch: i === 6 ? 1 : 0 })
      else stands(s, LEAVES(fall), -2.5 - fall * 0.5, { turn: 2 + fall * 0.9, air: fall ? 14 : 0, lean: fall * 0.28 })
      s.act = { kind: i < 3 ? 'cheer' : i < 6 ? 'fly' : i < 7 ? 'flat' : 'look', tick: i === 6 ? s.tick - 20 : 0 }
    },
    eye: (i) => (i > 5 ? round(PLATE, 60, 8.4, 2.4, 2.3, 1.3, 0.95) : round(add(LEAVES(Math.max(0, i - 2)), [0, 1.4, 0]), 214, 8.6, 2.2 - 0.7 * Math.max(0, i - 2), 2.6, 0.5, 0.98)),
    more: (sink) => publishButton(sink, turned([TOP[0], TOP[1] - 0.51, TOP[2]], -0.6), 1, 1),
  },
  // In his ring, in the sea, next to the only other one who says that he is no mouse either.
  chum: {
    at: { at: SEA, yaw: 0 }, hats: ['cone'], warm: 20,
    tick(s, i) {
      const bob = Math.sin(wrapped(i))
      stands(s, [SEA[0], -0.35 + 0.14 * bob, SEA[2]], 0.35, { ring: 1, wet: 1, lean: 0.07 * Math.cos(wrapped(i)) })
      s.act = { kind: 'cry', tick: s.tick - 60 }
    },
    eye: () => round([SEA[0] - 0.4, 0.9, SEA[2]], 112, 8.6, 2.1, 1.3, 0.75, 0.95),
    more(sink, i) {
      const bob = Math.sin(wrapped(i) + 1.4)
      shark(sink, turned([SEA[0] - 1.9, 0.75 + 0.22 * bob, SEA[2] - 5.4], -0.35, 0, 0.08 * bob), 0.5 + 0.5 * Math.sin(wrapped(i) * 2), 0.06 * bob)
    },
  },
  // The race has begun, and he is still asleep. It is also another game.
  slots: {
    at: { at: [161.3, 6, 117], yaw: 1.18 }, hats: ['brush'], ride: 'racer', warm: 30,
    tick(s) {
      s.held = 'strip'
      s.act = { kind: 'yawn', tick: s.tick - 66 }
    },
    eye: (_i, s) => round(add(s.ride.at, [0, 1.2, 0]), 338, 8, 2.9, 2.4, 0.9, 0.98),
    more(sink, i, s, shot, w) {
      const f = turned([0, 0, 0], s.ride.yaw)
      // They grow as they rise.
      const at = lying(shot)
      for (let k = 0; k < 3; k++) {
        const u = (k + i / FRAMES) / 3
        write(sink, { ...at, o: add(add(s.ride.at, at.x, 0.7 + 0.9 * u), at.y, 3.2 + 2.1 * u) }, 'z', { high: 0.35 + 0.5 * u, colour: hex(0xffffff) })
      }
      ;[bathDuck, shoeDuck, trolleyDuck].forEach((duck, k) => {
        const d = -16 + ((i / FRAMES + k / 3) % 1) * 44
        const p = add(add(s.ride.at, f.x, d), f.z, -4.6)
        duck(sink, turned([p[0], heightAt(w.land, p[0], p[2]) + 0.05, p[2]], s.ride.yaw), { turn: i * 2, drive: i * 0.5, win: k === 1 ? 1 : 0 })
      })
    },
  },
  // Step two: roll away. With all of it.
  bigTony: {
    at: { at: TOWN, yaw: 1.2 }, hats: ['bowler'], warm: 40,
    tick(s, i, w) {
      const u = i / FRAMES
      const f = turned([0, 0, 0], 1.3)
      const o = add([-186.6, 6.2, 86.6], f.x, 0)
      const p: V3 = [o[0] + 9 * u, 0, o[2] + 6 * u]
      const y = w.solid.under(p[0], 9, p[2])?.y ?? 6.2
      stands(s, [p[0], y, p[2]], -0.58, { v: 6, turn: i * 0.9, lean: 0.12 * Math.sin(i) })
      s.act = null
    },
    eye: () => round([-183, 8.2, 89.5], 20, 11.5, 2.4, 2.6, 0.5, 0.98),
  },
  // Day 401: it is the plan of a game, there is a wheel, and then the AI has another idea of a wheel.
  code: {
    at: { at: [38, DEEP, 194], yaw: -Math.PI / 2 }, hats: ['cube'], warm: 70,
    begin: (s) => { s.held = null },
    tick(s, i) {
      s.held = null
      s.bugs = i >= 4 ? ['cubeWheel'] : []
    },
    eye: (_i, s) => round(add(s.ride.at, [0, 1.6, 0]), 128, 7, 2.2, 1.9, 0.35, 0.95),
    look: underLook,
  },
  // For nine hours and fifty-nine minutes.
  telly: {
    at: { at: [60, 60, -40], yaw: 0.6 }, hats: [], warm: 10,
    tick: (s) => stands(s, [AIR[0], AIR[1] - 3, AIR[2]], 0),
    eye: () => round(AIR, 40, 5.4, 4.6, 1.5, 0.3, 0.98),
    him(sink, i, s) {
      const w = wrapped(i)
      whole(sink, s, turned([AIR[0], AIR[1] - 0.5, AIR[2]], -0.7 + 0.16 * Math.sin(w), 0.3 + 0.12 * Math.sin(w + 1), 0.35 * Math.cos(w)), { ...falls(i * 0.105), wide: 1 }, 1.25, 'disco')
      wheel(sink, [AIR[0] - 1.6, AIR[1] - 5.2 + 0.4 * Math.sin(w), AIR[2] + 1.9], 0.4, w, 0.7)
    },
    more(sink, i) {
      // What one sees of the wind.
      sink.room(3 * 16)
      for (let k = 0; k < 16; k++) {
        const a = k * 2.4, r = 2.2 + (k % 5) * 0.9
        const y = AIR[1] - 9 + ((k * 0.37 + i / FRAMES) % 1) * 14
        const [x, z] = [AIR[0] + Math.cos(a) * r - 2, AIR[2] + Math.sin(a) * r - 2]
        for (const [d, up] of [[-0.03, 0], [0.03, 0], [0, 1.7]] as const) sink.corner(x + d, y + up, z - d, 0.7, 0, 0.7, hex(0xfffdf0), 33)
      }
    },
  },
}
/** Greg for the drawn show (Ox.tsx): he chews, twice, looks at us, has sat down, and has the helmet on. High up, where nothing else is, before
 * a wall of white; and the same five again before a black one, so that shoot.mjs can cut him out. */
const POSES = [6.5, 6.9, launch.stick + 0.7, launch.slam + 1.25, launch.slam + 1.25]
const UP = 60, own = new Sink()
export const GREG: Scene = {
  at: { at: TOP, yaw: 0 }, hats: [],
  eye(i) {
    const o = gregAt(POSES[i % 5]!), a = roundAt(POSES[i % 5]!)
    const aim: V3 = [o[0], o[1] + UP + (i % 5 < 3 ? 0.35 : 0.6), o[2]]
    return { at: [aim[0] + Math.cos(a) * 9, aim[1] + 1.6, aim[2] + Math.sin(a) * 9], aim, up: [0, 1, 0], wide: 0.5 }
  },
  him(sink, i, _s, shot) {
    own.clear()
    const t = POSES[i % 5]!
    const crown = greg(own, t, { ...shot, at: add(shot.at, [0, 1, 0], -UP) })
    if (i % 5 > 2) left(own, t)
    if (i % 5 === 4 && crown) stamp(own, shell(0), { o: add(crown.o, unit(crown.y), -0.1), x: unit(crown.x), y: unit(crown.y), z: unit(crown.z) })
    stamp(sink, own, turned([0, UP, 0], 0))
  },
  more(sink, i, _s, shot) {
    const f = lying(shot), o = add(f.o, f.z, -8), c = hex(i < 5 ? 0xffffff : 0x000000)
    const p = (x: number, y: number): V3 => add(add(o, f.x, x * 30), f.y, y * 30)
    sink.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.z, c, STUFF.glow)
  },
}
/** So high up that he sees all of it. */
const AIR: V3 = [96, 150, -58]

function whiteBall(sink: Sink, p: V3, r: number): void {
  if (r <= 0.05) return
  if (!smoke.n) {
    const n = 8
    for (let j = 0; j < 5; j++) for (let k = 0; k < n; k++) {
      const q = (u: number, v: number): V3 => [Math.sin((Math.PI * u) / 5) * Math.cos((v / n) * TAU), Math.cos((Math.PI * u) / 5), Math.sin((Math.PI * u) / 5) * Math.sin((v / n) * TAU)]
      const mid = q(j + 0.5, k + 0.5)
      smoke.quad(q(j, k), q(j, k + 1), q(j + 1, k + 1), q(j + 1, k), mid, hex(0xfff8e8), 0)
    }
  }
  stamp(sink, smoke, turned(p, 0), r)
}
const smoke = new Sink()
export const ticksOf = (scene: Scene, i: number): number => (scene.warm ?? 0) + i * EVERY
