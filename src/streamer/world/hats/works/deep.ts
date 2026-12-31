import { add, dice, hex, Sink, stamp, turned, unit, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, puff, tri, white } from '../../../roll/props/kit'
import { show } from '../../cast/craft/figure'
import { FISH } from '../../cast/figures/fish'
import { sized } from '../../cast/paint'
import { soft } from '../../fx/memory'
import { heightAt } from '../../solid'
import { smalls } from '../../things/small'
import { STUFF, type Actor, type World } from '../../types'
import { sunk } from './sea'

// What grows and lies on the ground of the sea, for the one hat that gets him there: weeds of crepe paper, corals that are sponges from a kitchen, shells of noodles, stars of felt,
// and what somebody has dropped. It is there wherever he goes, always the same at the same place, and is only thought of while the eye is under water.

/** A spot every so many metres, and so far round him they are seen; so many metres of water it takes. */
const CELL = 4.2, FAR = 32, DEEP = 2.4

const made = (draw: (s: Sink) => void): (() => Sink) => {
  let it: Sink | null = null
  return () => {
    if (!it) {
      draw((it = new Sink()))
      it.data = it.data.slice(0, it.n)
    }
    return it
  }
}
const yellow = hex(0xffc93c), scour = hex(0x2f8f5a), hole = hex(0xc8892a), wheat = hex(0xf2c77e), wheatDark = hex(0xd99a4e)
/** As it lies beside every sink. */
const sponge = (body: RGB, top: RGB) => made((s) => {
  block(s, turned([0, 0.27, 0], 0), [0.92, 0.27, 0.58], body, 0.09, STUFF.cloth)
  block(s, turned([0, 0.59, 0], 0), [0.92, 0.07, 0.58], top, 0.05, STUFF.cloth)
  for (let i = 0; i < 22; i++) {
    const [a, b, r] = [dice(i * 3) * 2 - 1, dice(i * 3 + 1), 0.035 + 0.05 * dice(i * 3 + 2)], k = i % 2 ? 1 : -1
    if (i % 3) puff(s, turned([a * 0.82, 0.08 + 0.38 * b, 0.575 * k], 0), [r, r * 0.8, 0.02], hole, 6, STUFF.matt, 2)
    else puff(s, turned([0.915 * k, 0.08 + 0.38 * b, a * 0.5], 0), [0.02, r * 0.8, r], hole, 6, STUFF.matt, 2)
  }
})
/** A noodle, ribbed, rolled in at both its lips. */
const shell = made((s) => {
  const p = (i: number, j: number): V3 => {
    const u = i / 22, v = (j / 8) * 2 - 1, a = u * 4.4 - 0.5, r = (0.42 - 0.1 * u) * (1 - 0.72 * Math.abs(v) ** 2.4) * (i % 2 ? 1 : 0.93)
    return [Math.cos(a) * r, 0.36 + Math.sin(a) * r, v * 0.62]
  }
  for (let i = 0; i < 22; i++) for (let j = 0; j < 8; j++) {
    const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], m: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.36, 0], l = Math.hypot(m[0], m[1]) || 1
    s.quad(a, b, c, d, [m[0] / l, m[1] / l, 0], i % 2 ? wheat : wheatDark, STUFF.matt)
  }
})
const star = (c: RGB, dark: RGB) => made((s) => {
  const p = (i: number, k: number): V3 => { const a = (i / 10) * 6.2832, r = (i % 2 ? 0.2 : 0.56) * k; return [Math.cos(a) * r, 0.03, Math.sin(a) * r] }
  for (let i = 0; i < 10; i++) {
    const n: V3 = [Math.cos((i + 0.5) * 0.628) * 0.45, 0.9, Math.sin((i + 0.5) * 0.628) * 0.45]
    tri(s, [0, 0.17, 0], p(i, 1), p(i + 1, 1), n, i % 2 ? c : dark, STUFF.cloth)
  }
  for (let i = 0; i < 5; i++) puff(s, turned([Math.cos(i * 1.2566) * 0.24, 0.13, Math.sin(i * 1.2566) * 0.24], 0), [0.035, 0.03, 0.035], white, 6, STUFF.cloth, 3)
})
const stones = made((s) => {
  for (const [x, z, r, c] of [[0, 0, 0.5, 0x8b8a96], [0.62, 0.3, 0.3, 0xa79f9a], [-0.2, 0.62, 0.22, 0x6f7383], [0.3, -0.52, 0.16, 0xb9b0a4]] as const) puff(s, turned([x, r * 0.35, z], x * 7), [r, r * 0.62, r * 0.82], hex(c), 12, STUFF.stone)
})
const LIES = [shell, star(hex(0xff7a3d), hex(0xe85a2c)), stones, sponge(yellow, scour), shell, star(hex(0xe94f86), hex(0xc93a72)), stones, shell, sponge(hex(0xff8fb0), hex(0x6a4bc4)), stones, star(hex(0xffb52e), hex(0xe8932a))]
/** Each as it is near by, and plainer from so many metres on. */
const DROPPED = ['coin', 'paperClip', 'buttonRed', 'keyOnBack', 'die', 'cerealRing', 'penLid', 'battery'].map((n) => [made((s) => smalls[n]?.draw(s)), made((s) => (smalls[n]?.far ?? smalls[n]?.draw)?.(s))] as const)
const PLAIN = 11

const WEEDS: readonly (readonly [RGB, RGB])[] = [[hex(0x1f7d4f), hex(0x57b45e)], [hex(0x3c8a34), hex(0x9ac94a)], [hex(0x8a3560), hex(0xd8678f)]]
/** Strips of crepe paper that stand up in the water and go to and fro with it. */
function weeds(s: Sink, o: V3, high: number, seed: number, t: number, k: number, plain: boolean): void {
  const [low, top] = WEEDS[seed % 7 === 0 ? 2 : seed % 2]!, n = 3 + (seed % 3)
  for (let i = 0; i < n; i++) {
    const r = (q: number): number => dice(seed * 17 + i * 5 + q)
    const a = r(0) * 6.2832, foot = add(o, [Math.cos(a) * 0.35 * r(1), -0.05, Math.sin(a) * 0.35 * r(1)]), tall = high * (0.55 + 0.45 * r(2)) * k, wide = 0.1 + 0.09 * r(3), turn = r(4) * 3
    const steps = plain ? 4 : Math.max(5, Math.round(tall * 2.4))
    const p = (j: number, e: number): V3 => {
      const u = j / steps, away = 0.34 * tall * u * u, w = e * wide * (0.7 + 1.1 * u * (1 - u) * 2) * (u > 0.94 ? 0.35 : 1), twist = turn + 1.3 * Math.sin(u * 5 + i)
      const sway = Math.sin(t * 1.15 + foot[0] * 0.5 + u * 2.6 + i) * away, sway2 = Math.cos(t * 0.8 + foot[2] * 0.5 + u * 2.2 + i * 2) * away * 0.6
      return [foot[0] + sway + Math.cos(twist) * w + Math.cos(a) * 0.4 * u, foot[1] + tall * u, foot[2] + sway2 + Math.sin(twist) * w + Math.sin(a) * 0.4 * u]
    }
    for (let j = 0; j < steps; j++) {
      const u = (j + 0.5) / steps, tw = turn + 1.3 * Math.sin(u * 5 + i), c: RGB = [0, 1, 2].map((q) => low[q]! + (top[q]! - low[q]!) * u) as unknown as RGB
      s.quad(p(j, -1), p(j + 1, -1), p(j + 1, 1), p(j, 1), [-Math.sin(tw) * 0.8, 0.6, Math.cos(tw) * 0.8], c, STUFF.cloth)
    }
  }
}

/** Shafts of light that stand in the water and move with the waves above. */
function shafts(o: V3, level: number, t: number): void {
  const every = 7
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const [a, b] = [Math.round(o[0] / every) + i, Math.round(o[2] / every) + j], h = dice(a * 71 + b * 37)
    if (h > 0.62) continue
    const [x, z] = [(a + 0.8 * dice(a * 13 + b)) * every + Math.sin(t * 0.21 + h * 20) * 1.2, (b + 0.8 * dice(b * 11 + a)) * every], far = Math.hypot(x - o[0], z - o[2])
    const k = (0.35 + 0.65 * Math.sin(t * (0.35 + 0.3 * h) + h * 40) ** 2) * Math.min(1, Math.max(0, (24 - far) / 8)) * Math.min(1, far / 4)
    soft({ at: [x, level - 3.1, z], size: 0.5 + 1.1 * h, tint: [0.72, 1, 0.93], thick: 0.2 * k, odd: 0, way: [0.9, 3.3, 0.35] })
  }
}

export const deep: Actor<0> = {
  id: 'hats.deep', at: [0, 0, 0], wakes: 1e9, seen: 1e9, roams: true, begin: () => 0, step() {},
  draw(_me, sink, s, shot, w: World) {
    const under = sunk(s)
    const o = s.ride.at, level = o[1] + under
    if (under < 1 || shot.at[1] > level) return
    const t = s.tick / 60
    shafts(o, level, t)
    const [i0, j0, n] = [Math.round(o[0] / CELL), Math.round(o[2] / CELL), Math.ceil(FAR / CELL)]
    for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) {
      const seed = Math.abs((i * 7919) ^ (j * 104729)) % 99991, h = dice(seed)
      const [x, z] = [(i + (dice(seed + 1) - 0.5) * 0.9) * CELL, (j + (dice(seed + 2) - 0.5) * 0.9) * CELL], far = Math.hypot(x - o[0], z - o[2])
      if (far > FAR || h > 0.72) continue
      // Behind whoever looks nobody sees it.
      if ((x - shot.at[0]) * (o[0] - shot.at[0]) + (z - shot.at[2]) * (o[2] - shot.at[2]) < 0) continue
      const y = heightAt(w.land, x, z), water = level - y
      if (!(water > DEEP)) continue
      const k = Math.min(1, (FAR - far) / 7), p: V3 = [x, y, z]
      // He goes through them; what lies there lies a little beside where most of them come by.
      if (h < 0.4) weeds(sink, p, Math.min(water - 0.9, 1.4 + 3.4 * dice(seed + 3)), seed, t, k, far > PLAIN)
      else {
        const thing = h < 0.66 ? LIES[seed % LIES.length]! : DROPPED[seed % DROPPED.length]![far > PLAIN ? 1 : 0]
        stamp(sink, thing(), turned(p, dice(seed + 4) * 6.28, 0.12 * (dice(seed + 5) - 0.5), 0.12 * (dice(seed + 6) - 0.5)), k * (0.85 + 0.45 * dice(seed + 7)))
      }
    }
  },
}

/** A bubble: a bright rim, and in it a window. One sees the water through it. */
export function bubble(s: Sink, o: V3, r: number, eye: V3): void {
  const n = unit([eye[0] - o[0], eye[1] - o[1], eye[2] - o[2]]), x = unit([n[2], 0, -n[0]]), y: V3 = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]
  const p = (a: number, k: number): V3 => add(add(o, x, Math.cos(a) * k * r), y, Math.sin(a) * k * r)
  for (let i = 0; i < 14; i++) {
    const [a, b] = [(i / 14) * 6.2832, ((i + 1) / 14) * 6.2832], thick = (q: number): number => 0.8 - 0.12 * Math.sin(q)
    s.quad(p(a, 1), p(b, 1), p(b, thick(b)), p(a, thick(a)), n, RIM, STUFF.flat)
  }
  for (const [from, to] of [[2, 2.35], [2.35, 2.7]] as const) s.quad(p(from, 0.68), p(to, 0.68), p(to, 0.4), p(from, 0.4), n, white, STUFF.flat)
}
const RIM: RGB = [0.68, 0.96, 1]
/** Fish have seen that one of them has gone up in the world, and come to look: they swim round the bowl. `many`: 0 to 1, how many are there by now. */
export function visitors(s: Sink, bowl: V3, level: number, t: number, many: number, eye: V3): void {
  // They come from behind him: whoever came out of the lens was half of the picture.
  const l = Math.hypot(bowl[0] - eye[0], bowl[2] - eye[2]) || 1, from: V3 = [(bowl[0] - eye[0]) / l, 0, (bowl[2] - eye[2]) / l]
  for (let i = 0; i < 9; i++) {
    const here = Math.min(1, Math.max(0, many * 1.6 - i * 0.07))
    if (!here) continue
    const pace = (i % 3 ? 0.75 : -0.6) * (0.8 + 0.4 * dice(i)), a = t * pace + i * 2.4, r = 1.2 + 0.85 * dice(i + 9), up = dice(i + 20) * 1.1 + 0.16 * Math.sin(t * 1.7 + i)
    // None of them can fly.
    const high = Math.min(0.5 + up, level - 0.45 - bowl[1] - 0.12 * (i % 4))
    if (high < -0.2) continue
    const f = sized(turned(add(add(bowl, from, (1 - here) * 11), [Math.cos(a) * r, high, Math.sin(a) * r]), -a - Math.sign(pace) * (Math.PI / 2 - 0.35), 0.12 * Math.sin(t * 5 + i), 0), 1.05 + 0.5 * dice(i + 5))
    show(s, FISH, { fish: f, tail: at(f, [-0.2, 0, 0], 0.55 * Math.sin(t * 9 + i * 2)) }, { gaze: [pace > 0 ? 0.6 : -0.6, 0], seed: i })
  }
}
