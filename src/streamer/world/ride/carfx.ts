import { atIn, box, cross, dice, hex, mul, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { lathe, puff } from '../../roll/props/kit'
import type { Car, State } from '../types'
import { slideOf } from './carbody'
import { CARS, frameOf } from './cars'

// What flies off a car: smoke and sparks in a slide, first orange, then white, so that one sees what straightening will give;
// a flame when it shoots off; dust where it comes down; sparks under a belly without wheels; water where it falls in, and off it
// when it shakes itself. All out of the state alone.

const smoke = hex(0xf3eee6), dust = hex(0xd9d3cf)
const DROP: readonly RGB[] = [hex(0xffffff), hex(0x8fe6f2), hex(0x4cc3e6)]
const SPARK: readonly RGB[] = [smoke, hex(0xff8a1f), hex(0xfffbe8)]
const FLAT = 3

/** Along the way something flies. */
function along(o: V3, v: V3): Frame {
  const x = unit(v), z = unit(cross(x, [0, 1, 0.01]))
  return { o, x, y: cross(z, x), z }
}
/** One spark: a splinter. */
const spark = (s: Sink, o: V3, v: V3, size: number, c: RGB) => box(s, along(o, v), [size * 3.2, size * 0.62, size * 0.62], c, FLAT)

/** Sparks that begin at a point: thrown back and up, and falling. */
function shower(s: Sink, tick: number, from: V3, back: V3, n: number, c: RGB, size: number, odd: number) {
  for (let i = 0; i < n; i++) {
    const life = 11 + dice(i + odd) * 7, born = tick / life + i / n
    const age = born % 1, round = Math.floor(born) * 13 + i * 7 + odd
    const [a, b, e] = [dice(round), dice(round + 1), dice(round + 2)]
    const v: V3 = [back[0] * (4 + 8 * a) - back[2] * (b - 0.5) * 9, 2 + 5 * e, back[2] * (4 + 8 * a) + back[0] * (b - 0.5) * 9]
    const t = (age * life) / 60
    spark(s, [from[0] + v[0] * t, from[1] + 0.08 + Math.max(0, v[1] * t - 14 * t * t), from[2] + v[2] * t], [v[0], v[1] - 28 * t, v[2]], size * (1 - age * 0.8), c)
  }
}
function puffs(s: Sink, tick: number, from: V3, back: V3, n: number, big: number, odd: number) {
  for (let i = 0; i < n; i++) {
    const born = tick / 26 + i / n, age = born % 1, r = dice(Math.floor(born) * 11 + i * 5 + odd)
    const size = big * (0.35 + age) * (1 - age * age)
    if (size < 0.05) continue
    puff(s, turned([from[0] + back[0] * age * 2.6 + (r - 0.5) * 0.8, from[1] + 0.15 + age * (0.6 + r * 0.6), from[2] + back[2] * age * 2.6 + (r - 0.5) * 0.6], r * 6), [size, size * 0.8, size],
      smoke, 7, FLAT)
  }
}

/** Water thrown up at a point, `age` seconds ago: two wings of drops beside whoever goes along `yaw`, the harder the higher. None behind him: the eye comes that way. */
function splash(s: Sink, at: V3, yaw: number, age: number, hard: number, odd: number) {
  for (let i = 0; i < 64; i++) {
    const [a, b, e] = [dice(odd + i * 3), dice(odd + i * 3 + 1), dice(odd + i * 3 + 2)]
    const turn = yaw + (i % 2 ? 1 : -1) * (0.45 + a * 1.2), out = 2 + b * 5 * hard, up = (2.5 + e * 7) * (0.4 + hard * 0.7)
    const y = up * age - 9 * age * age, r = 1.3 + out * age, size = (0.045 + (b * e) * 0.1) * (0.7 + hard * 0.5) * Math.min(1, age * 12)
    if (y < -0.3) continue
    const [x, z] = [Math.cos(turn), -Math.sin(turn)]
    puff(s, along([at[0] + x * r, at[1] + y, at[2] + z * r], [x * out, up - 18 * age, z * out]), [size * 1.8, size, size], DROP[i % 3], 8, FLAT)
  }
}

export function carFx(s: Sink, st: State, c: Car) {
  const k = CARS[c.model], f = frameOf(c), t = st.tick
  const fast = Math.hypot(c.v, c.side)
  // Back along the way it goes, which in a slide is not the way it points.
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw)
  const back: V3 = fast > 1 ? [-(c.v * cy + c.side * sy) / fast, 0, -(-c.v * sy + c.side * cy) / fast] : [-cy, 0, sy]
  const foot = (i: number): V3 => atIn(f, [k.wheels[i][0], 0.05, k.wheels[i][2]])
  if (c.drift && !c.air) {
    const got = slideOf(c)
    for (const i of [2, 3]) {
      puffs(s, t, foot(i), back, 4, got ? 0.3 : 0.5, i * 31)
      if (got) shower(s, t, foot(i), back, 9 + got * 4, SPARK[got], 0.09 + 0.035 * got, i * 17)
    }
  }
  // Its back wheels spin: smoke, and on ice what they scrape off it.
  const slip = c.slip ?? 0
  if (slip > 0.2 && !c.air && !c.drift && !c.lost.length) {
    const ice = c.floor === 'ice' || st.bugs.includes('iceRoad'), way = Math.sign(st.input.drive || 1)
    const off: V3 = [-cy * way, 0, sy * way]
    for (const i of [2, 3]) {
      if (ice) shower(s, t, foot(i), off, 9, DROP[i % 2], 0.1 * slip, i * 23)
      puffs(s, t, foot(i), off, ice ? 2 : 4, (ice ? 0.32 : 0.6) * slip, i * 31)
    }
  }
  if (c.lost.length && !c.air && fast > 1) for (const z of [-0.5, 0.5]) shower(s, t, atIn(f, [k.wheels[2][0] * 0.6, 0.2, z]), back, 10, SPARK[1], 0.12, z * 40)
  if (c.push > 0 && c.model !== 'wagon') flames(s, f, c, k.wheels[2][0], t)
  const wet = st.moments.filter((m) => m.kind === 'splash' && t - m.tick < 70).at(-1)
  // It lies a metre deep in it, and he hardly at all.
  if (wet) splash(s, [wet.at[0], wet.at[1] + (st.fall ? 0 : 0.9), wet.at[2]], c.yaw, (t - wet.tick) / 60, wet.power, wet.tick)
  if (c.bug.shakes) for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    // Off both its sides, each time it swings over.
    const born = t / 16 + i / 9, age = (born % 1) * 0.27, r = dice(Math.floor(born) * 9 + i * 5 + side)
    const from = atIn(f, [(r - 0.5) * k.wheels[0][0] * 2.2, 0.7 + (i % 3) * 0.5, side * (k.wheels[1][2] + age * (9 + r * 7))])
    const size = 0.17 * (1 - age * 2.4) * Math.min(1, c.bug.shakes / 9)
    puff(s, turned([from[0], from[1] + 2.4 * age - 9 * age * age, from[2]], r * 6), [size, size, size], DROP[i % 3], 6, FLAT)
  }
  const land = st.moments.filter((m) => m.kind === 'land' && t - m.tick < 20).at(-1)
  if (land && land.power > 0.25) {
    const age = (t - land.tick) / 20, big = 0.55 * clamp(land.power * 1.4) * Math.sin(Math.PI * Math.min(1, age + 0.15))
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + land.tick, r = 1.4 + age * 2.2
      if (big > 0.05) puff(s, turned([land.at[0] + Math.cos(a) * r, land.at[1] + 0.2 + age * 0.4, land.at[2] + Math.sin(a) * r], a), [big, big * 0.7, big], dust, 7, FLAT)
    }
  }
}

/** Out of the two pipes at its back. */
function flames(s: Sink, f: Frame, c: Car, x: number, tick: number) {
  const long = clamp(c.push * 2.2) * (1.1 + 0.5 * dice(tick >> 1))
  for (const z of [-0.36, 0.36]) {
    const g = { ...f, o: atIn(f, [x - 0.75, 0.62, z]), x: f.y, y: mul(f.x, -1) }
    lathe(s, g, [[0, 0.2], [long * 0.3, 0.27], [long, 0.02]], hex(0xff8a1f), 7, FLAT)
    lathe(s, g, [[0.02, 0.12], [long * 0.25, 0.16], [long * 0.62, 0.02]], hex(0xfff3b0), 6, FLAT)
  }
}
