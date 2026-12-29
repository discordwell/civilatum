import { add, box, dice, turned, WORLD, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { at, line, puff } from '../../../../roll/props/kit'
import { DT } from '../../../ride/tuning'
import { STUFF } from '../../../types'
import { FLOAT } from '../float'
import { BANKS, drift, land, TINT, river, WATER } from '../course'
import type { Splash } from '../run'

// What moves on the river: streaks that go with it, waves, foam, spray. All of it in flat pieces of one colour.

const UP: V3 = [0, 1, 0]
const flat = STUFF.flat
/** A flat piece on the water, `long` along the way it lies. */
function slab(s: Sink, x: number, y: number, z: number, yaw: number, long: number, wide: number, c: RGB): void {
  const [cx, cz, sx, sz] = [Math.cos(yaw) * long / 2, -Math.sin(yaw) * long / 2, Math.sin(yaw) * wide / 2, Math.cos(yaw) * wide / 2]
  s.quad([x - cx - sx, y, z - cz - sz], [x - cx + sx, y, z - cz + sz], [x + cx + sx, y, z + cz + sz], [x + cx - sx, y, z + cz - sz], UP, c, flat)
}

export function streaks(s: Sink, tick: number, from: number): void {
  const n = 90
  for (let i = 0; i < n; i++) {
    const span = n * 3.1
    const d = ((i * 3.1 + tick * DT * FLOAT.flow - from + 50) % span + span) % span + from - 50
    if (d < 4 || d > river.long - 4) continue
    const u = (dice(i * 3 + 1) * 2 - 1) * (BANKS - 1.5)
    const p = river.at(d, u)
    const k = 0.6 + dice(i * 7 + 2)
    slab(s, p.x, WATER + 0.05, p.z, p.yaw, 2.6 * k, 0.28, i % 3 ? TINT.ice : TINT.white)
  }
}

/** White all round what stands in the water; it is another one five times a second. */
export function foam(s: Sink, o: V3, yaw: number, rx: number, rz: number, seed: number, c: RGB = TINT.white): void {
  const n = 16
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)]
  const p = (i: number, k: number): V3 => {
    const a = ((i % n) / n) * Math.PI * 2
    const [x, z] = [Math.cos(a) * (rx + k), Math.sin(a) * (rz + k)]
    return [o[0] + x * cy + z * sy, WATER + 0.07, o[2] - x * sy + z * cy]
  }
  for (let i = 0; i < n; i++) {
    const [j, k] = [0.35 + 0.5 * dice(i + seed * 17), 0.35 + 0.5 * dice(((i + 1) % n) + seed * 17)]
    s.quad(p(i, -0.7), p(i + 1, -0.7), p(i + 1, k), p(i, j), UP, c, flat)
  }
}

/** A crest, 14 m long, with white on top. */
export function crest(s: Sink, d: number, u: number, side: number, now: number): void {
  const n = 9, long = 15
  const near = Math.min(1, (BANKS + 0.5 - Math.abs(u)) / 2.5)
  if (near <= 0) return
  const row = (i: number) => {
    const v = (i / n) * 2 - 1
    const high = 1.25 * (1 - v * v) ** 0.6 * near
    const q = (off: number, h: number): V3 => { const p = drift.at(d + v * long / 2, u + off * side); return [p.x, WATER + 0.03 + h * high, p.z] }
    // Steep in front (where it goes), long behind.
    return [q(-0.9, 0), q(-0.5, 0.7), q(-0.2, 1), q(0.35, 0.74), q(1.5, 0)]
  }
  let a = row(0)
  for (let i = 1; i <= n; i++) {
    const b = row(i)
    for (let k = 0; k < 4; k++) s.quad(a[k]!, a[k + 1]!, b[k + 1]!, b[k]!, UP, k === 1 ? TINT.white : k === 0 ? TINT.blue : k === 2 ? TINT.ice : TINT.sky, flat)
    a = b
  }
  // It breaks: lumps of white tumble along its top.
  for (let i = 0; i < 9; i++) {
    const v = ((i + 0.5) / 9) * 2 - 1
    const p = drift.at(d + v * long / 2, u - 0.25 * side)
    const r = (0.3 + 0.24 * dice(i + Math.floor(now / 5))) * near * (1 - 0.6 * v * v)
    puff(s, turned([p.x, WATER + 1.25 * (1 - v * v) ** 0.6 * near, p.z], i), [r, r, r], TINT.white, 6)
  }
}

export function spray(s: Sink, { tick, at: o, big }: Splash, now: number): void {
  const t = (now - tick) * DT
  if (t < 0 || t > 1.9) return
  const n = Math.round(22 * big)
  for (let i = 0; i < n; i++) {
    const [a, k, m] = [dice(i + tick) * Math.PI * 2, dice(i * 5 + tick + 1), dice(i * 9 + tick + 2)]
    const up = (3.2 + 6 * k) * Math.sqrt(big)
    const y = up * t - 7.5 * t * t
    if (y < -0.2) continue
    const out = 0.5 + (0.8 + 3.2 * m) * t * Math.sqrt(big)
    const r = (0.17 + 0.2 * m) * (1 - 0.3 * t)
    box(s, { o: [o[0] + Math.cos(a) * out, WATER + y, o[2] + Math.sin(a) * out], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [r, r, r], i % 3 ? TINT.white : TINT.ice, flat)
  }
  if (t < 0.7) {
    const r = 1 + 7 * t * Math.sqrt(big)
    foam(s, o, 0, r, r, tick + Math.floor(now / 6))
  }
}

/** What grows on the bed, tall and slow. */
export function weeds(s: Sink, near: number, now: number): void {
  for (let i = Math.floor((near - 7) / 2.3); i < (near + 44) / 2.3; i++) {
    const side = i % 2 ? 1 : -1
    const p = drift.at(i * 2.3, side * (5.2 + 3.4 * dice(i * 3 + 5)))
    const foot = land(p.x, p.z)
    const high = Math.min(1.6 + 3 * dice(i * 7 + 1), WATER - foot - 0.6)
    if (high < 0.8) continue
    for (let k = 0; k < 3; k++) {
      const bend = Math.sin(now / 34 + i + k * 0.5) * 0.5
      const [x, z] = [p.x + (k - 1) * 0.55, p.z + (k % 2) * 0.5]
      const tall = high * (1 - 0.25 * k)
      line(s, WORLD, [x, foot - 0.2, z], [x + bend * 0.4, foot + tall * 0.55, z], 0.2, i % 3 ? TINT.lime : TINT.green, 5)
      line(s, WORLD, [x + bend * 0.4, foot + tall * 0.55, z], [x + bend, foot + tall, z], 0.12, i % 3 ? TINT.lime : TINT.green, 5)
    }
  }
}

/** A stone, and the water that does not like it. */
export function rock(s: Sink, d: number, u: number, now: number): void {
  const p = drift.at(d, u)
  puff(s, turned([p.x, WATER - 0.2, p.z], p.yaw), [1.7, 1.5, 1.5], TINT.purple, 9)
  puff(s, turned([p.x + 0.5, WATER, p.z - 0.6], 0.7), [0.9, 1.9, 0.9], TINT.grey, 8)
  foam(s, [p.x, 0, p.z], p.yaw, 1.9, 1.7, Math.floor(now / 11) + Math.round(d))
}

/** Air from below. */
export function bubbles(s: Sink, o: V3, yaw: number, t: number): void {
  for (let i = 0; i < 9; i++) {
    const age = (t / 26 + dice(i)) % 1
    const f = turned(add(o, [0, 0, 0]), yaw)
    const r = 0.14 + 0.34 * age
    puff(s, at(f, [(dice(i * 3 + 7) - 0.5) * 7, WATER + 0.05 - o[1] + 0.2 * age, (dice(i * 5 + 3) - 0.5) * 4.5]), [r, r, r], TINT.white, 6)
  }
}
