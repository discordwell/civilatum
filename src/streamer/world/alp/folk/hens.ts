import { add, clamp, dice, hex, sub, turned, unit, type V3 } from '../../../deadwatch/ending/mesh'
import { soft } from '../../fx/memory'
import { rise } from '../../land/noise'
import { throwHim } from '../../ride/fling'
import { lastSaid, say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Actor, Body, State, World } from '../../types'
import { COCK, drawHen, HEAD_AT, type Dress, type HenPose } from './shapes/hen'

// Three hens and a cock. Each hen has a temper: one is greedy, one is a coward, one is mad. What they look like is in shapes/hen.ts.
//
//   site.actor(hen({ id: 'white', at, yaw, temper: 'greedy', dress: 'white', range: 30 }))      she never goes farther than that from `at`
//   site.actor(cock({ at, yaw }))                                                               he stands where he is put
//   grain(s, 480)                                                                               he has grain on his wheel for so many ticks, and they know it
//
// They walk as hens do: the head stays where it is in the air, the body goes on under it, and then the head comes after.

export type Temper = 'greedy' | 'coward' | 'mad'
export interface HenLives { id: string; at: V3; yaw: number; temper: Temper; dress: Dress; range?: number }
type Does = 'stands' | 'walks' | 'looks' | 'pecks' | 'scratches' | 'bathes' | 'chases' | 'forgets' | 'flees'
interface Me {
  at: [number, number, number]; yaw: number; v: number
  does: Does; since: number; till: number
  /** Where she wants to, and where in the air her head is, on its way or there. */
  to: [number, number]; head: [number, number, number]; goes: boolean
  /** Her step, 0 to 1; how long it is; with which eye she looks, and how her head is turned. */
  step: number; long: number; eye: 1 | -1; turn: number; nod: number; tilt: number
  /** The tick until which she has had enough of him; her wings; how often she has pecked. */
  calm: number; wings: number; pecks: number
}
const GRAIN = 'alp.grain'
/** He has grain on his wheel, for so many ticks from now. */
export const grain = (s: State, ticks = 480): void => void (s.cast[GRAIN] = { till: s.tick + ticks })
export const hasGrain = (s: State): boolean => ((s.cast[GRAIN] as { till: number } | undefined)?.till ?? -1) > s.tick

const DT = 1 / 60
/** How far each sees him coming, with grain and without, how fast she runs, and what she does when nothing else is on. */
const TEMPERS: Record<Temper, { grain: number; near: number; runs: number; likes: readonly Does[] }> = {
  greedy: { grain: 44, near: 5.5, runs: 8, likes: ['pecks', 'walks', 'pecks', 'scratches', 'looks', 'walks'] },
  coward: { grain: 26, near: 0, runs: 8.8, likes: ['stands', 'looks', 'walks', 'pecks', 'bathes', 'looks'] },
  mad: { grain: 38, near: 11, runs: 8.3, likes: ['walks', 'looks', 'chases', 'scratches', 'bathes', 'walks', 'stands'] },
}
const CHASE = 480
const LASTS: Record<Does, readonly [number, number]> = { stands: [70, 160], walks: [120, 320], looks: [150, 260], pecks: [110, 200], scratches: [150, 190], bathes: [320, 520], chases: [CHASE, CHASE], forgets: [130, 130], flees: [130, 190] }
/** Where her head is as she stands there. */
const headRest = (me: Me, ahead = 0, up = 0): [number, number, number] => { const c = Math.cos(me.yaw), n = Math.sin(me.yaw), x = HEAD_AT[0] + ahead; return [me.at[0] + c * x, me.at[1] + HEAD_AT[1] + up, me.at[2] - n * x] }
const ground = (w: World, x: number, y: number, z: number): number => w.solid.under(x, y + 2.4, z)?.y ?? y

export function hen({ id, at, yaw, temper, dress, range = 30 }: HenLives): Actor<Me> {
  const t = TEMPERS[temper], seed = [...id].reduce((n, c) => n * 7 + c.charCodeAt(0), 3) % 97
  const begins = (me: Me, s: State, does: Does, ticks?: number): void => { const [a, b] = LASTS[does]; Object.assign(me, { does, since: s.tick, till: s.tick + (ticks ?? a + dice(s.tick + seed) * (b - a)), pecks: 0 }) }
  return {
    id: `hen.${id}`, at, wakes: 150, seen: 420,
    begin: () => { const me: Me = { at: [...at], yaw, v: 0, does: 'stands', since: 0, till: 60 + seed, to: [at[0], at[2]], head: [0, 0, 0], goes: false, step: 0, long: 0, eye: 1, turn: 0, nod: 0, tilt: 0, calm: 0, wings: 0, pecks: 0 }; me.head = headRest(me); return me },
    step(me, s, w) {
      const him = s.fall?.him.at ?? s.ride.at, dx = him[0] - me.at[0], dz = him[2] - me.at[2], far = Math.hypot(dx, dz), level = Math.abs(him[1] - me.at[1]) < 7, bears = wrap(Math.atan2(-dz, dx) - me.yaw), age = s.tick - me.since, roll = dice(s.tick * 1.3 + seed)
      const strays = Math.hypot(me.at[0] - at[0], me.at[2] - at[2])
      // What makes her change her mind.
      if (me.does !== 'chases' && me.does !== 'flees' && s.tick > me.calm && level && !s.fall && strays < range * 1.3) {
        const wants = hasGrain(s) && far < t.grain && temper !== 'coward'
        if (temper === 'coward' && far < 8 && Math.abs(s.ride.v) > 1.5) { begins(me, s, 'flees'); say(s, 'hen-shrieks', 2, me.head as V3, 0.8, id) } else if (wants || (temper !== 'coward' && far < t.near)) { begins(me, s, 'chases'); say(s, 'hen-chases', 3, me.head as V3, 1, id) }
      }
      if (s.tick >= me.till) {
        if (me.does === 'chases') { begins(me, s, 'forgets'); me.calm = s.tick + 420 } else {
          const next = t.likes[Math.floor(roll * t.likes.length)]!
          // Without grain, and without him, the mad one runs after nothing, and soon has it.
          begins(me, s, next, next === 'chases' ? 100 : undefined)
          const a = dice(s.tick + seed * 3) * 6.283, r = range * 0.85 * Math.sqrt(dice(s.tick * 0.7 + seed))
          me.to = strays > range * 0.7 ? [at[0], at[2]] : [at[0] + Math.cos(a) * r, at[2] + Math.sin(a) * r]
          if (next === 'looks' && far < 60) say(s, 'hen-wonders', 1, me.head as V3, 0.5, id)
        }
      }
      // How fast, and which way.
      let v = 0, turns = 0
      const heads = (to: number, quick: number): void => { turns = clamp(to * 4, -quick, quick) }
      const toGoal = wrap(Math.atan2(-(me.to[1] - me.at[2]), me.to[0] - me.at[0]) - me.yaw), left = Math.hypot(me.to[0] - me.at[0], me.to[1] - me.at[2])
      if (me.does === 'walks') { if (left < 1.6) me.till = Math.min(me.till, s.tick + 1); else { v = Math.abs(toGoal) > 0.9 ? 0.7 : 2.5; heads(toGoal, 1.7) } }
      const hunts = me.does === 'chases' && (hasGrain(s) || far < 34) && level && !s.fall
      if (me.does === 'chases') {
        // She aims at where he will be; the mad one overshoots.
        // And she does not run behind him, where nobody sees her: she comes up beside him, on whichever side she is, a neck's length off, and every two seconds she tries.
        const lead = clamp(far / 12, 0, 0.7), [hc, hn] = [Math.cos(s.ride.yaw), Math.sin(s.ride.yaw)], tries = (s.tick + seed * 11) % 140 < 20, by = far < 13 && s.ride.v > 2 && !tries ? (-dx * hn - dz * hc > 0 ? 4.2 : -4.2) : 0
        const px = him[0] + hc * s.ride.v * lead + hn * by + (by ? hc * 2.4 : 0), pz = him[2] - hn * s.ride.v * lead + hc * by - (by ? hn * 2.4 : 0), behind = Math.hypot(px - me.at[0], pz - me.at[2])
        const aim = hunts ? wrap(Math.atan2(-(pz - me.at[2]), px - me.at[0]) - me.yaw) : toGoal
        // Behind him she is soon, and there she stays, a neck's length off: whoever rides straight on gets away, and does not know it.
        v = age < 24 ? 0 : (t.runs + (hunts ? (by ? clamp((behind - 1) * 0.8, 0, 3.4) : clamp((far - 6.5) * 0.7, 0, 5.5)) : 0)) * (Math.abs(aim) > 1.4 ? 0.45 : 1)
        heads(aim + (temper === 'mad' ? 0.35 * Math.sin(s.tick * 0.13) : 0), 3.4)
        if (hunts && far < 2.75 && age > 100 && (tries || s.ride.v < 2) && Math.abs(bears) < 0.9 && s.ride.kind === 'wheel' && !s.held) {
          // She has him: one peck at the cheese, and he flies on.
          const d = unit([dx, 0, dz])
          throwHim(s, [d[0] * 6.5, 4.4, d[2] * 6.5], true)
          say(s, 'hen-has-him', 4, me.head as V3, 1, id)
          // What he had is hers now.
          if (hasGrain(s)) s.cast[GRAIN] = { till: 0 }
          begins(me, s, 'pecks', 90)
          me.calm = s.tick + 360
        }
        if (age % 34 === 0) say(s, 'hen-runs', 1, me.head as V3, 0.8, id)
      }
      if (me.does === 'flees') { v = t.runs; heads(wrap(bears + Math.PI), 4) }
      if (me.does === 'forgets' && age === 70) say(s, 'hen-wonders', 2, me.head as V3, 0.7, id)
      if (strays > range * (me.does === 'chases' ? 2.4 : 1.6)) { v = Math.max(v, 3); heads(wrap(Math.atan2(-(at[2] - me.at[2]), at[0] - me.at[0]) - me.yaw), 3) }
      me.v += clamp(v - me.v, -16 * DT, 13 * DT)
      me.yaw = wrap(me.yaw + turns * DT)
      const c = Math.cos(me.yaw), n = Math.sin(me.yaw), go = me.v * DT, [ax, az] = besideHens(s, me.at[0], me.at[2], 4.4, `hen.${id}`), x = me.at[0] + c * go + ax * 0.06, z = me.at[2] - n * go + az * 0.06
      // Not through a wall, and not over an edge.
      const y = ground(w, x, me.at[1], z), wall = me.v > 0.2 && w.solid.ray([me.at[0], me.at[1] + 2.4, me.at[2]], [me.at[0] + c * 2.6, me.at[1] + 2.4, me.at[2] - n * 2.6])
      if (Math.abs(y - me.at[1]) < 1.1 && !(wall && Math.abs(wall.n[1]) < 0.6)) me.at = [x, me.at[1] + clamp(y - me.at[1], -0.16, 0.16), z]
      else { me.v = 0; me.yaw = wrap(me.yaw + 2.2 * DT); if (me.does === 'walks') me.to = [at[0], at[2]] }
      me.long += ((me.v > 5 ? 4.9 : 2.5) * clamp(me.v / 1.2) - me.long) * 0.16
      if (me.long > 0.05) { const was = me.step; me.step = (me.step + go / Math.max(1.4, me.long)) % 1; if (Math.floor(was * 2) !== Math.floor(me.step * 2) && far < 40) say(s, me.v > 5 ? 'hen-stamps' : 'hen-steps', 1, me.at, me.v > 5 ? 0.8 : 0.25, id) }
      // Which eye has him: first one, then she turns her head, and it is the other.
      const sees = far < 40 && (me.does === 'looks' || me.does === 'stands' || me.does === 'forgets'), slot = Math.floor(age / 62)
      if (sees && me.does !== 'stands' && age % 62 === 0) me.eye = slot % 2 ? -1 : 1
      const eyed = sees ? clamp(bears - me.eye * 1.25, -2, 2) : me.does === 'chases' ? clamp(bears, -0.5, 0.5) : 0.2 * Math.sin(s.tick * 0.017 + seed)
      // A hen does not turn her head, she has turned it.
      const quick = Math.abs(eyed - me.turn) > 0.35 ? 0.34 : 0.12
      me.turn += (eyed - me.turn) * quick
      me.tilt += ((sees ? -me.eye * 0.28 : 0) - me.tilt) * 0.2
      me.wings += ((me.does === 'flees' ? 0.62 + 0.3 * Math.sin(s.tick * 0.55) : me.does === 'chases' ? 0.24 + 0.1 * Math.sin(s.tick * 0.5) : me.does === 'bathes' && age % 90 < 40 ? 0.45 + 0.25 * Math.sin(s.tick * 0.9) : 0) - me.wings) * 0.3
      hold(me, s)
      if (me.does === 'pecks' && pecking(age) === 1 && age % 46 === PECK) { say(s, 'hen-pecks', far < 12 ? 2 : 1, me.head as V3, clamp(1.4 - far / 30), id); if (far < 7 && !s.ride.air && !s.fall && s.ride.kind === 'wheel') s.ride.vy = Math.max(s.ride.vy, 1.3) }
      if (me.does === 'scratches' && age % 26 === 13) say(s, 'hen-scratches', 1, me.at, 0.6, id)
    },
    heard(me, s) { if (me.does !== 'chases' && me.does !== 'flees') { begins(me, s, 'looks'); say(s, 'hen-wonders', 1, me.head as V3, 0.8, id) } }, hears: 22,
    draw(me, sink, s) {
      const f = turned(me.at, me.yaw), age = s.tick - me.since
      drawHen(sink, f, poseOf(me, s.tick, dress, seed))
      if (me.does === 'scratches' || me.does === 'bathes' || me.v > 5) dusts(me, s.tick, me.does === 'bathes' ? 1.5 : 1, age)
    },
    body: (me) => bodies(me.at, me.yaw, me.does === 'bathes' ? 1.6 : 0, me.v),
    hit(me, _i, hard, s) { if (me.does !== 'chases' && hard > 1.5 && s.tick > me.calm) { begins(me, s, temper === 'coward' ? 'flees' : 'chases'); say(s, 'hen-shrieks', 2, me.head as V3, 1, id) } },
    where: (me) => add(me.at, [0, 3.4, 0]),
  }
}
/** Which tick of 46 the bill comes down in, and how far it is down at any other. */
const PECK = 22
function pecking(age: number): number { const u = age % 46; return u < 12 ? 0 : u < PECK ? ((u - 12) / (PECK - 12)) ** 2 : u < PECK + 4 ? 1 : Math.max(0, 1 - (u - PECK - 4) / 12) }

/** Where her head is: it stands in the air until her body has gone on half a step under it, and then it is a step ahead, at once. */
function hold(me: Me, s: State): void {
  const age = s.tick - me.since, c = Math.cos(me.yaw), n = Math.sin(me.yaw), runs = me.v > 5
  const down = me.does === 'pecks' ? pecking(age) : 0, low = me.does === 'scratches' ? rise(100, 116, age) * (1 - rise(140, 150, age)) : me.does === 'bathes' ? 0.3 : 0
  // To see better she makes herself tall.
  const tall = me.does === 'looks' || me.does === 'forgets' ? 0.42 * rise(4, 18, age) * (0.6 + 0.4 * Math.sin(Math.floor(age / 62) * 2.3)) : 0
  const to = headRest(me, runs ? 0.75 : 0.75 * down + 0.7 * low - 0.2 * tall, runs ? -1 : -5.05 * down - 3.4 * low + tall)
  const walks = !runs && me.v > 0.25 && !down
  const along = (to[0] - me.head[0]) * c - (to[2] - me.head[2]) * n
  if (walks && along > 0.36) me.goes = true
  const aim: V3 = walks ? [to[0] + c * 0.42, to[1], to[2] - n * 0.42] : to
  if (walks && !me.goes) {
    // It stays; only sideways and up it comes along.
    const k = 0.2, side = [to[0] - me.head[0] - along * c, to[2] - me.head[2] + along * n]
    me.head = [me.head[0] + side[0]! * k, me.head[1] + (to[1] - me.head[1]) * k, me.head[2] + side[1]! * k]
    return
  }
  const k = walks ? 0.34 : runs ? 0.4 : down ? 0.6 : 0.24
  me.head = [me.head[0] + (aim[0] - me.head[0]) * k + (walks ? 0 : c * me.v * DT * (1 - k)), me.head[1] + (aim[1] - me.head[1]) * k, me.head[2] + (aim[2] - me.head[2]) * k - (walks ? 0 : n * me.v * DT * (1 - k))]
  if (walks && Math.hypot(aim[0] - me.head[0], aim[2] - me.head[2]) < 0.09) me.goes = false
}
function poseOf(me: Me, t: number, dress: Dress, seed: number): HenPose {
  const age = t - me.since, c = Math.cos(me.yaw), n = Math.sin(me.yaw), d = sub(me.head as V3, me.at as V3), head: V3 = [d[0] * c - d[2] * n, d[1], d[0] * n + d[2] * c]
  const jerks = Math.max(0, 1 - (age % 62) / 9) * (me.does === 'looks' || me.does === 'forgets' ? 1 : 0), shifts = Math.sin(t * 0.021 + seed * 1.7) * Math.sin(t * 0.0067 + seed)
  const runs = clamp((me.v - 4) / 4), down = me.does === 'pecks' ? pecking(age) : 0, bathes = me.does === 'bathes' ? rise(0, 40, age) * (1 - rise(me.till - me.since - 40, me.till - me.since, age)) : 0
  const thinks = (me.does === 'looks' || me.does === 'forgets') && me.v < 0.2 ? rise(8, 24, age) * (1 - rise(me.till - me.since - 20, me.till - me.since, age)) : 0
  // Left, left, right, right, a step back, and then she looks what there is.
  const u = age % 26, foot = Math.floor(age / 52) % 2 ? 1 : -1, digs = me.does === 'scratches' && age < 104 ? Math.sin((u / 26) * Math.PI) ** 2 : 0
  return {
    dress, now: t / 60, seed, step: digs ? 0.8 + 0.1 * Math.sin((u / 26) * 6.28) : me.step, stride: me.long, head,
    // Her body is never still: she shifts her weight, stretches, sinks a little, and when her head jumps to the other side a jerk goes through all of her.
    crouch: bathes + 0.1 * down + 0.08 * runs + 0.07 * shifts - 0.1 * thinks - 0.05 * jerks, pitch: -0.42 * down - 0.2 * runs - 0.24 * digs + 0.12 * bathes * Math.sin(t * 0.7) + 0.06 * shifts + 0.16 * thinks + 0.05 * jerks,
    turn: me.turn, nod: -1.05 * down - (me.does === 'scratches' ? 0.7 * rise(100, 116, age) * (1 - rise(140, 150, age)) : 0) + (runs ? 0.1 : 0), tilt: me.tilt,
    gape: me.does === 'chases' ? 0.35 + 0.35 * Math.sin(t * 0.55) : me.does === 'flees' ? 0.8 : 0, wings: me.wings + 0.1 * bathes, tail: 0.3 * runs + 0.4 * thinks + 0.25 * jerks + 0.12 * shifts,
    thinks: digs ? foot * digs : thinks * me.eye, wide: me.does === 'chases' || me.does === 'flees' ? 1 : 0, shut: me.does === 'bathes' && age % 210 > 120 ? 0.85 : 0,
  }
}
const DUST = hex(0xb79a72)
/** Nobody walks through a hen: how far whoever stands at (x, z) has to make way for those there are, so that he is no nearer than that to any. */
export function besideHens(s: State, x: number, z: number, near: number, but = '', more: readonly { x: number; z: number }[] = []): [x: number, z: number] {
  let [ox, oz] = [0, 0]
  const from = (hx: number, hz: number): void => { const dx = x - hx, dz = z - hz, d = Math.hypot(dx, dz); if (d < near && d > 1e-3) { ox += (dx / d) * (near - d); oz += (dz / d) * (near - d) } }
  for (const id in s.cast) if (id.startsWith('hen.') && id !== but) { const [hx, , hz] = (s.cast[id] as Me).at; from(hx, hz) }
  for (const h of more) from(h.x, h.z)
  return [ox, oz]
}
/** What her feet throw up behind her. */
function dusts(me: Me, t: number, much: number, age: number): void {
  const c = Math.cos(me.yaw), n = Math.sin(me.yaw)
  for (let i = 0; i < 7; i++) {
    const born = Math.floor(t / 5 - i) * 5, old = (t - born) / 60
    if (born < t - age) continue
    const a = dice(born) - 0.5, k = -1.2 - old * 3.5 - me.v * old, side = a * (1.5 + old * 2)
    soft({ at: [me.at[0] + c * k + n * side, me.at[1] + 0.35 + old * 1.5, me.at[2] - n * k + c * side], size: (0.5 + 2.2 * old) * much, tint: DUST, thick: 0.3 * Math.max(0, 1 - old / 0.62) * much, odd: dice(born * 3) })
  }
}
/** A ball of feathers one bounces off, and two legs one gets through between if one dares. */
function bodies([x, y, z]: readonly number[], yaw: number, low = 0, speed = 0): Body[] {
  const c = Math.cos(yaw), n = Math.sin(yaw), v: V3 = [c * speed, 0, -n * speed], p = (a: number, h: number, s: number): V3 => [x! + c * a + n * s, y! + h, z! - n * a + c * s]
  return [
    { shape: 'ball', f: turned(p(0.5, 3.6 - low, 0), yaw), half: [1.45, 1.45, 1.45], floor: 'cloth', v }, { shape: 'ball', f: turned(p(-1.1, 3.85 - low, 0), yaw), half: [1.2, 1.2, 1.2], floor: 'cloth', v },
    ...[1, -1].map((k): Body => ({ shape: 'post', f: turned(p(0.05, 1, 0.55 * k), yaw), half: [0.22, 1, 0.22], floor: 'cloth', v })),
  ]
}

// ---- the cock

interface CockMe { crows: number; heard: number; turn: number; eye: 1 | -1; next: number }
const CROW = 190
/** He stands on something high. When the sun comes, when a bell rings, or when it has been quiet for too long, he crows, with all of him. */
export function cock({ at, yaw }: { at: V3; yaw: number }): Actor<CockMe> {
  const f = turned(at, yaw), beak = add(add(at, f.x, 3), [0, 6.6, 0])
  let was = 1
  return {
    id: 'cock', at, wakes: 260, seen: 520,
    begin: () => ({ crows: 40, heard: 0, turn: 0, eye: 1, next: 900 }),
    step(me, s) {
      const him = s.ride.at, dx = him[0] - at[0], dz = him[2] - at[2], far = Math.hypot(dx, dz), bears = wrap(Math.atan2(-dz, dx) - yaw), age = s.tick - me.crows
      const now = 1 - (s.night ?? 0), up = now > 0.4 && was <= 0.4, rang = lastSaid(s, 'bell')
      was = now
      // Every bell is his affair; but he waits until one hears him.
      const bell = !!rang && rang.tick > me.heard && s.tick - rang.tick > 70
      if (bell) me.heard = rang.tick
      if (age > CROW + 60 && (up || bell || s.tick > me.next)) { Object.assign(me, { crows: s.tick, next: s.tick + 1500 + 1500 * dice(s.tick) }); say(s, 'cock-crows', far < 60 ? 3 : 1, beak, 1) }
      if (s.tick % 80 === 0) me.eye = me.eye > 0 ? -1 : 1
      const to = age < CROW ? 0 : far < 50 ? clamp(bears - me.eye * 1.2, -1.9, 1.9) : 0.6 * Math.sin(s.tick * 0.011)
      me.turn += (to - me.turn) * (Math.abs(to - me.turn) > 0.4 ? 0.3 : 0.1)
    },
    heard(me, s) { if (s.tick - me.crows > CROW + 60) { me.crows = s.tick; say(s, 'cock-crows', 3, beak, 1) } }, hears: 26,
    draw(me, sink, s) {
      const age = s.tick - me.crows, on = age >= 0 && age < CROW, beats = on ? rise(0, 8, age) * (1 - rise(46, 58, age)) * (0.55 + 0.45 * Math.sin(age * 0.52)) : 0
      // Three beats of his wings; then he grows, throws back his head, and it comes out of him; and what is left over shakes him.
      const cries = on ? rise(56, 76, age) * (1 - rise(150, 172, age)) : 0, shakes = cries * 0.05 * Math.sin(age * 1.3)
      drawHen(sink, f, {
        now: s.tick / 60, seed: 41, head: [HEAD_AT[0] - 0.75 * cries + shakes, HEAD_AT[1] + 0.95 * cries + 0.25 * beats, 0], pitch: 0.34 * cries + 0.1 * beats, crouch: -0.12 * cries,
        turn: me.turn * (1 - cries), nod: 0.62 * cries, tilt: 0, gape: cries * (0.85 + 0.15 * Math.sin(age * 0.9)), wings: beats * 0.95 + 0.1 * cries, tail: 0.5 * cries, shut: cries * 0.9,
      }, COCK)
    },
    body: () => bodies(at, yaw),
  }
}
