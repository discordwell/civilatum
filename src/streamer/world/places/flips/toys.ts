import { atIn, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { at, block, honey, lathe, line, puff } from '../../../roll/props/kit'
import { piece } from '../../cast/paint'
import { say } from '../../ride/moments'
import { sign, write } from '../../signs'
import type { Actor, Body, Frame, Site, State } from '../../types'
import { BUCKETS, F, RUNUP, SEESAW, SEESAWS } from './plan'
import { beatOf, hopAt } from './quake'
import { C } from './shapes'

export { BIGPIN, pinsDown, standPins } from './pins'

// Three seesaws in a row, a bucket to land in, and a cardboard moon on a string.

// ---- the seesaws

/** Each of them: how far it is tipped, its east end down, in radians; how fast it goes; and when it last clapped down. `threw`: the tick at which he took
 * the anvil off the first of them. */
export interface SeesawState { tip: number[]; w: number[]; clap: number[]; threw: number }
const most = (i: number): number => Math.asin(SEESAW.high / (SEESAWS[i].long / 2))
const plank = (i: number, tip: number): Frame => turned([SEESAWS[i].x, F + SEESAW.high, SEESAW.z], 0, 0, -tip)

export const seesaws: Actor<SeesawState> = {
  id: 'flips.seesaws', at: [SEESAWS[1].x, F, SEESAW.z], wakes: 90, seen: 220,
  begin: () => ({ tip: SEESAWS.map((_, i) => -most(i)), w: SEESAWS.map(() => 0), clap: SEESAWS.map(() => -999), threw: -999 }),
  body: (me): readonly Body[] => SEESAWS.map(({ long }, i) => {
    const f = plank(i, me.tip[i])
    return { shape: 'box', f: { ...f, o: atIn(f, [0, -0.1, 0]) }, half: [long / 2, 0.12, SEESAW.wide / 2], floor: 'wood' }
  }),
  step(me, s, w) {
    const r = s.ride, anvil = !s.found.includes('anvil') && w.hats.some((h) => h.hat === 'anvil')
    SEESAWS.forEach(({ x, long }, i) => {
      const [dx, dz] = [r.at[0] - x, r.at[2] - SEESAW.z]
      const y = F + SEESAW.high - Math.sin(me.tip[i]) * dx
      const on = !s.fall && !s.held && r.air < 3 && Math.abs(dx) < long / 2 + 0.3 && Math.abs(dz) < 1.5 && Math.abs(r.at[1] - y) < 0.8
      let push: number
      if (on) push = clamp(dx / (long / 2), -1, 1) * (r.kind === 'car' ? 9 : 3.4)
      // The anvil lies on the far end of the longest and holds it down.
      else if (i === 0 && anvil) push = 6
      // Nobody on it: the end that is nearer to him comes down, slowly.
      else push = Math.abs(dx) > long / 2 + 0.7 || Math.abs(dz) > 3 ? Math.sign(dx) * 1.1 : 0
      me.w[i] = (me.w[i] + push / 60) * 0.985
      const was = me.tip[i]
      me.tip[i] += me.w[i] / 60
      const end = most(i)
      if (Math.abs(me.tip[i]) < end) return
      me.tip[i] = Math.sign(me.tip[i]) * end
      const hard = Math.abs(me.w[i])
      if (Math.abs(was) < end && hard > 0.5) {
        me.clap[i] = s.tick
        say(s, 'knock', 1, [x + Math.sign(was) * long / 2, F, SEESAW.z], clamp(hard / 2.5), 'plank')
        // It claps down under him: he is thrown.
        if (on && hard > 1.1 && r.kind === 'wheel' && dx * me.tip[i] > 0) Object.assign(r, { vy: Math.min(6.6, hard * 3), air: 14 })
      }
      me.w[i] *= -0.28
    })
    // Without the anvil the other end comes up under him at once.
    if (s.moments.some((m) => m.tick >= s.tick - 1 && m.kind === 'hat' && m.what === 'anvil')) {
      me.w[0] = -3
      if (!s.fall) Object.assign(r, { vy: 11.5, v: Math.max(r.v, 8.6), air: 14, help: 90, soft: true })
      me.threw = s.tick
      say(s, 'boing', 4, r.at, 0.6, seesaws.id)
    }
    // Its end comes up faster than he goes: he goes with it, or it would knock him over.
    const dx = r.at[0] - SEESAWS[0].x
    if (s.tick - me.threw < 16 && !s.fall && Math.abs(dx) < SEESAWS[0].long / 2 + 1 && Math.abs(r.at[2] - SEESAW.z) < 2)
      r.at = [r.at[0], Math.max(r.at[1], F + SEESAW.high - Math.sin(me.tip[0]) * dx + 0.06), r.at[2]]
  },
  draw(me, s, state) {
    SEESAWS.forEach(({ long }, i) => {
      const t = state.tick - me.clap[i]
      const f = plank(i, me.tip[i] + (t < 40 ? Math.sin(t * 0.9) * Math.exp(-t / 9) * 0.02 : 0))
      PLANKS[i]!(s, f)
      FOOT(s, turned([SEESAWS[i].x, F, SEESAW.z], 0))
    })
  },
}
/** Each made once: they are there in every picture of the lot. */
const PLANKS = SEESAWS.map(({ long }) => piece((s, f) => {
  const n = Math.round(long)
  for (let k = 0; k < n; k++) block(s, at(f, [-long / 2 + (k + 0.5) * (long / n), -0.1, 0]), [long / n / 2 - 0.02, 0.12, SEESAW.wide / 2], k % 2 ? C.blue : C.pale, 0.04)
  for (const z of [-1, 1]) block(s, at(f, [0, -0.08, z * (SEESAW.wide / 2 - 0.06)]), [long / 2, 0.13, 0.08], C.white, 0.04)
  // (A hand broader than the white edges: with its sides in the same plane as theirs the two had shown through each other as a comb.)
  for (const x of [-1, 1]) block(s, at(f, [x * (long / 2 - 0.12), -0.08, 0]), [0.16, 0.155, SEESAW.wide / 2 + 0.05], C.red, 0.05)
}))
const FOOT = piece((s, f) => {
  for (const z of [-0.8, 0.8]) for (const k of [-1, 1]) line(s, f, [k * 0.8, 0, z], [0, SEESAW.high - 0.2, z], 0.1, C.red, 6)
  line(s, f, [0, SEESAW.high - 0.22, -1.15], [0, SEESAW.high - 0.22, 1.15], 0.12, C.yellow, 8)
})

// ---- the bucket

export interface BucketState { x: number; z: number; from: readonly [number, number]; since: number; splash: number; draws: number; shown: boolean }
/** 3 m wide: whoever comes down over it within `draws` metres falls into it. A game moves it with `moveBucket`. */
export const bucket: Actor<BucketState> = {
  id: 'flips.bucket', at: [BUCKETS[0][0], F, BUCKETS[0][1]], wakes: 400,
  begin: () => ({ x: BUCKETS[0][0], z: BUCKETS[0][1], from: BUCKETS[0], since: -999, splash: -999, draws: 2, shown: true }),
  body: (me): readonly Body[] => (me.shown ? [{ shape: 'post', f: turned([me.x, F + 1.05, me.z], 0), half: [1.45, 1.05, 1.45], floor: 'metal' }] : []),
  step(me, s) {
    const him = s.fall?.him
    if (!me.shown || !him || s.held || s.tick >= s.fall!.up || him.v[1] > 0) return
    const [dx, dz] = [me.x - him.at[0], me.z - him.at[2]]
    const far = Math.hypot(dx, dz), up = him.at[1] - F - 2.1
    if (up < 0 || up > 9 || far > me.draws + 1.2) return
    const left = Math.max(4, (up / Math.max(3, -him.v[1])) * 60)
    him.at = [him.at[0] + dx / left, him.at[1], him.at[2] + dz / left]
    if (up <= 0.9) inBucket(s)
  },
  draw(me, s, state) {
    if (!me.shown) return
    const u = clamp((state.tick - me.since) / HOP)
    const [x, z] = [me.from[0] + (me.x - me.from[0]) * ease(u), me.from[1] + (me.z - me.from[1]) * ease(u)]
    const t = state.tick - me.splash
    const k = t < 60 ? Math.sin(t * 0.5) * Math.exp(-t / 14) * 0.14 : 0
    const wave = hopAt(beatOf(state), x, z, 0.7), f = turned([x, F + 4 * u * (1 - u) * 9 + wave.up, z], 0.6 + wave.up * 0.2, 0, u < 1 ? u * Math.PI * 2 : 0)
    const g: Frame = { o: f.o, x: [f.x[0] * (1 + k), f.x[1], f.x[2] * (1 + k)], y: [f.y[0], f.y[1] * (1 - k), f.y[2]], z: [f.z[0] * (1 + k), f.z[1], f.z[2] * (1 + k)] }
    lathe(s, g, [[0, 1.05], [0.12, 1.12], [1.9, 1.46, C.white], [2.05, 1.6, C.white], [2.18, 1.6, C.white], [2.18, 1.42, C.steel], [0.5, 1.02, C.steel], [0.5, 0.01]], C.steel, 18, 1, 'none')
    const p = (i: number): V3 => [Math.cos((i / 10) * Math.PI) * 1.62, 2.1 + 0.35 - Math.sin((i / 10) * Math.PI) * 1.5, 1.5 * Math.sin((i / 10) * Math.PI) + 0.1]
    for (let i = 0; i < 10; i++) line(s, g, p(i), p(i + 1), 0.06, C.ink, 5)
    for (const e of [-1, 1]) puff(s, at(g, [e * 1.62, 2.02, 0.1]), [0.16, 0.16, 0.16], C.ink, 6)
    // Drops, when somebody has just come down in it.
    if (t < 34) for (let i = 0; i < 12; i++) {
      const a = i * 2.4, v = 2.4 + (i % 4) * 0.7, e = t / 60
      puff(s, turned([x + Math.cos(a) * v * e * 1.4, F + 2.2 + (5 + (i % 3)) * e - 8 * e * e, z + Math.sin(a) * v * e * 1.4], 0), [0.16, 0.16, 0.16], C.pale, 6, 1)
    }
    stamp(s, area(), at(f, [0, 0, 0], -0.6 + 0.4))
  },
}
/** In: he sits there up to his chest, and looks out. */
export function inBucket(s: State): void {
  const me = s.cast[bucket.id] as BucketState, f = s.fall!
  Object.assign(f.him, { at: [me.x, F + 1.9, me.z], v: [0, 0, 0], w: [0, 0, 0], q: [0, Math.sin(-0.7), 0, Math.cos(-0.7)] })
  Object.assign(f, { still: s.tick, up: s.tick + 70 })
  me.splash = s.tick
  say(s, 'bucket', 5, f.him.at, 1, bucket.id)
}
/** Ticks of one hop. */
export const HOP = 40
/** To its next place, in one hop. */
export function moveBucket(s: State, to: readonly [number, number]): void {
  const me = s.cast[bucket.id] as BucketState | undefined
  if (me) Object.assign(me, { from: [me.x, me.z], x: to[0], z: to[1], since: s.tick })
}
let label: Sink | null = null
const area = (): Sink => {
  if (!label) {
    label = new Sink()
    // Its sign leans against it.
    const f = turned([0.2, 0.86, 1.62], 0, -0.16)
    block(label, f, [1.25, 0.5, 0.04], C.yellow, 0.02)
    write(label, at(f, [0, 0, 0.05]), 'LANDING AREA', { high: 0.34, wide: 2.2, lines: 2, middle: true })
  }
  return label
}

// ---- the moon

export const MOON = { x: 195, y: 34, z: -150, r: 2.5 }
/** `low`: so many metres of string more. */
export interface MoonState { shown: boolean; hit: number; low?: number }
/** Cardboard, 5 m, on a string that hangs from nothing. A game shows it. */
export const moon: Actor<MoonState> = {
  id: 'flips.moon', at: [MOON.x, F, MOON.z], wakes: 400, seen: 500,
  begin: () => ({ shown: false, hit: -999 }),
  step() {},
  draw(me, s, state) {
    if (!me.shown) return
    const t = state.tick
    const swing = 0.12 * Math.sin(t * 0.02) + (t - me.hit < 200 ? Math.sin((t - me.hit) * 0.12) * Math.exp(-(t - me.hit) / 60) : 0)
    const top: V3 = [MOON.x, F + MOON.y + 14 - (me.low ?? 0), MOON.z]
    const f = turned(top, -Math.PI / 2 + 0.3 * Math.sin(t * 0.011), 0, swing)
    line(s, f, [0, 0, 0], [0, -11.4, 0], 0.05, C.white, 4)
    const n = 14
    const g = at(f, [0, -14, 0])
    // A crescent, cut with a knife.
    const p = (i: number, inner: boolean, z: number): V3 => {
      const a = -1.95 + (3.9 * i) / n
      const out: V3 = [Math.cos(a) * MOON.r, Math.sin(a) * MOON.r, z]
      return atIn(g, inner ? [-0.75 + Math.cos(a * 0.92) * MOON.r * 0.62 * 1.1, out[1] * 0.98, z] : out)
    }
    for (let i = 0; i < n; i++) for (const z of [-0.12, 0.12]) s.quad(p(i, false, z), p(i + 1, false, z), p(i + 1, true, z), p(i, true, z), [g.z[0] * Math.sign(z), g.z[1], g.z[2] * Math.sign(z)], honey, 0)
    for (let i = 0; i < n; i++) s.quad(p(i, false, -0.12), p(i + 1, false, -0.12), p(i + 1, false, 0.12), p(i, false, 0.12), g.x, C.white, 0)
  },
}

export function setToys(site: Site): void {
  for (const a of [seesaws, bucket, moon]) site.actor(a as Actor)
  // At its far end: at the near one it stood between the eye and whoever comes along the lane, and all one read was NOT. In two lines, for there are not three metres between the ramp and the wall of the pipe: its P was inside of that.
  sign(site, 'NOT A RAMP', 'yellow', RUNUP.x1 + 1.2, SEESAW.z + 3.4, { yaw: 2.9, seed: 3, post: 0.95, high: 0.45, wide: 1.9 })
}
