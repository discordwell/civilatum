// The fireworks: each shell goes up, bursts on its beat and falls, all worked out from the moment alone. Streaks of
// light in the sky far behind, and the colour each throws on everything below while it burns.
import { add, clamp, cross, dice, hex, lerp, mix3, mul, smooth, sub, unit } from './mesh'
import type { RGB, V3 } from './mesh'

/** Numbers to a corner of a streak: place 3, across and along 2, colour 3. */
export const SPARK_FLOATS = 8

export class Sparks {
  data = new Float32Array(1 << 17)
  n = 0
  clear(): void {
    this.n = 0
  }
  /** A round glow. */
  disc(o: V3, r: number, c: RGB, k: number, eye: V3): void {
    this.streak(add(o, [0, -1e-3, 0]), o, r, c, k, eye)
    for (let i = this.n - 6 * SPARK_FLOATS + 4; k > 0.003 && i < this.n; i += SPARK_FLOATS) this.data[i]! += 2
  }
  /** A streak from its tail to its head, `w` wide, facing the eye; the colour is as bright as it is. */
  streak(a: V3, b: V3, w: number, c: RGB, k: number, eye: V3): void {
    if (k <= 0.003) return
    if (this.n + 6 * SPARK_FLOATS > this.data.length) {
      const more = new Float32Array(this.data.length * 2)
      more.set(this.data)
      this.data = more
    }
    let d = sub(b, a)
    if (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] < 1e-8) d = [0, 1e-3, 0]
    const side = mul(unit(cross(d, sub(eye, b))), w)
    const on = mul(unit(d), w)
    const [p, q] = [add(a, on, -1), add(b, on)]
    for (const [o, s, x, y] of [[p, -1, -1, 0], [p, 1, 1, 0], [q, 1, 1, 1], [p, -1, -1, 0], [q, 1, 1, 1],
      [q, -1, -1, 1]] as const) {
      const m = this.data
      m[this.n++] = o[0] + side[0] * s
      m[this.n++] = o[1] + side[1] * s
      m[this.n++] = o[2] + side[2] * s
      m[this.n++] = x
      m[this.n++] = y
      m[this.n++] = c[0] * k
      m[this.n++] = c[1] * k
      m[this.n++] = c[2] * k
    }
  }
}

export type Kind = 'peony' | 'willow' | 'ring' | 'palm' | 'crackle' | 'seven'
export interface Shell {
  /** Seconds into the ending it bursts. */
  at: number
  o: V3
  size: number
  kind: Kind
  c: RGB
  c2: RGB
  seed: number
}

const PAINT: readonly (readonly [RGB, RGB])[] = [
  [hex(0xff4a3d), hex(0xffd27a)], [hex(0x35e0ff), hex(0xffffff)], [hex(0xffc93a), hex(0xff7a1c)],
    [hex(0xff5fc8), hex(0x8ffcff)], [hex(0x7dff5a), hex(0xfff6a0)], [hex(0x9a7bff), hex(0xff9adf)],
]
export const paintOf = (i: number): readonly [RGB, RGB] => PAINT[((i % PAINT.length) + PAINT.length) % PAINT.length]!

const LIFE: Record<Kind, number> = { peony: 1.7, willow: 3, ring: 1.6, palm: 2.1, crackle: 1.9, seven: 2.3 }

/** The strokes of an 07, in a box 2 wide and 1.5 high about the middle. */
const SEVEN: V3[] = (() => {
  const out: V3[] = []
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 2 * Math.PI
    out.push([-0.56 + 0.36 * Math.cos(a), 0.62 * Math.sin(a), 0])
  }
  for (let i = 0; i < 14; i++) out.push([0.2 + (0.78 * i) / 13, 0.62, 0])
  for (let i = 1; i < 18; i++) out.push([0.98 - (0.52 * i) / 17, 0.62 - (1.24 * i) / 17, 0])
  return out
})()

/** How brightly a shell burns, 0 to 1, for the light it throws. */
export function burning(s: Shell, t: number): number {
  const u = t - s.at
  if (u < 0 || u > LIFE[s.kind]) return 0
  return smooth(u / 0.05) * (1 - smooth(u / (LIFE[s.kind] * 0.75)))
}

export function drawShell(out: Sparks, s: Shell, t: number, eye: V3): void {
  const u = t - s.at
  // Going up: half a second of a wavering spark and its trail.
  if (u < 0) {
    if (u < -0.5) return
    const y = (v: number): V3 => {
      const k = clamp((v + 0.5) / 0.5)
      return [s.o[0] + Math.sin(k * 9 + s.seed) * 0.03 * s.size * (1 - k), lerp(1.5, s.o[1], 1 - (1 - k) ** 2), s.o[2]]
    }
    for (let i = 0; i < 6; i++) out.streak(y(u - 0.035 * (i + 1)), y(u - 0.035 * i), 0.02 * s.size, [1, 0.75, 0.4],
      0.8 * (1 - i / 6), eye)
    return
  }
  const life = LIFE[s.kind]
  if (u > life) return
  const fade = (1 - u / life) ** 1.4
  // The flash at the heart of it.
  if (u < 0.2) out.disc(s.o, s.size * lerp(0.5, 0.2, u / 0.2), mix3(s.c, [1, 0.95, 0.85], 0.5), 0.9 * (1 - u / 0.2),
    eye)
  const drag = s.kind === 'willow' ? 1.6 : 2.7
  const go = (v: number): number => (1 - Math.exp(-drag * v)) / (1 - Math.exp(-drag * 1.2))
  const place = (d: V3, v: number, heavy = 1): V3 => {
    const k = go(Math.max(0, v)) * s.size
    return [s.o[0] + d[0] * k, s.o[1] + d[1] * k - 0.32 * s.size * heavy * v * v * (s.kind === 'willow' ? 1 : 0.5),
      s.o[2] + d[2] * k]
  }
  const twinkle = (i: number): number => 0.72 + 0.28 * Math.sin(u * 26 + i * 2.4)
  const fine = s.size * 0.024
  if (s.kind === 'seven') {
    SEVEN.forEach((d, i) => {
      const k = Math.min(1, go(u) * 1.02)
      const p = (v: number): V3 => {
        const g = Math.min(1, go(Math.max(0, v)) * 1.02)
        return [s.o[0] + d[0] * g * s.size * 0.95, s.o[1] + d[1] * g * s.size * 0.95 - 0.08 * s.size * v * v, s.o[2]]
      }
      out.streak(p(u - 0.05), p(u), fine * 1.7, k > 0.8 ? s.c2 : s.c, fade * twinkle(i) * 1.25, eye)
    })
    return
  }
  if (s.kind === 'ring') {
    const tilt = 0.5 + 0.7 * dice(s.seed)
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * 2 * Math.PI
      const d: V3 = [Math.cos(a), Math.sin(a) * Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]
      out.streak(place(d, u - 0.07), place(d, u), fine * 1.2, s.c, fade * twinkle(i), eye)
      if (i % 2) out.streak(place(mul(d, 0.45), u - 0.06), place(mul(d, 0.45), u), fine, s.c2, fade * 0.9, eye)
    }
    return
  }
  const n = s.kind === 'palm' ? 13 : s.kind === 'willow' ? 64 : s.kind === 'crackle' ? 70 : 96
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996 + s.seed
    const d = mul([r * Math.cos(a), y, r * Math.sin(a)], 0.86 + 0.2 * dice(i + s.seed * 3))
    if (s.kind === 'palm') {
      const up: V3 = [d[0], d[1] * 0.7 + 0.35, d[2]]
      for (let j = 0; j < 9; j++) {
        const v = u - j * 0.045
        if (v < 0) break
        out.streak(place(up, v - 0.05, 1.5), place(up, v, 1.5), fine * (2.2 - j * 0.16), j < 2 ? s.c2 : s.c,
          fade * (1 - j / 10) * 1.1, eye)
      }
      continue
    }
    const trail = s.kind === 'willow' ? 7 : 3
    for (let j = 0; j < trail; j++) {
      const step = s.kind === 'willow' ? 0.075 : 0.045
      const v = u - j * step
      if (v < 0) break
      const hot = clamp(1 - u / 0.5)
      const c: RGB = s.kind === 'willow' ? [1, lerp(0.55, 0.8, hot), lerp(0.16, 0.5, hot)] : j === 0 ? [lerp(s.c[0],
        s.c2[0], hot), lerp(s.c[1], s.c2[1], hot), lerp(s.c[2], s.c2[2], hot)] : s.c
      out.streak(place(d, v - step), place(d, v), fine * (j ? 0.75 : 1.15), c,
        fade * (1 - j / trail) * (j ? 0.75 : twinkle(i)), eye)
    }
    // Each star of a crackle goes off by itself.
    if (s.kind !== 'crackle') continue
    const pop = 0.65 + 0.8 * dice(i * 3.3 + s.seed)
    const w = u - pop
    if (w < 0 || w > 0.22) continue
    const p = place(d, pop)
    for (let j = 0; j < 5; j++) {
      const b = j * 1.257 + i
      const e: V3 = add(p, [Math.cos(b), Math.sin(b), 0], (0.03 + w * 0.7) * s.size)
      out.streak(add(p, sub(e, p), 0.55), e, fine * 0.8, [1, 0.95, 0.75], 1.3 * (1 - w / 0.22), eye)
    }
  }
}
