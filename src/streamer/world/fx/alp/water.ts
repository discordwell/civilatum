import { add, dice, mul } from '../../../deadwatch/ending/mesh'
import type { Moment, V3, World } from '../../types'
import { drop, DROP, falls, foot, mark, MARK, soft, SOFT, type Thrown } from './thrown'
import { under, type Step } from './way'

// What water does when his wheel goes through it. To each side of it a skin stands up, highest right behind him, and bends over outwards; holes open in it, what is left between them draws together into threads, and the threads into drops. Behind him hangs a mist of the finest of it. When he is out again it runs off the rind.

const WHITE: V3 = [0.95, 0.985, 1]
const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
/** Soft numbers, 0 to 1, one after the other: no two fingers of a skin are as high. */
const waves = (x: number, own: number): number => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return dice(i * 7 + own) * (1 - u) + dice(i * 7 + 7 + own) * u }

/** Half the width of his tread, and how deep he goes in until as much water is thrown as can be. */
const HALF = 0.47, FULL = 0.2
/** Slower than this he only parts it. */
const PARTS = 0.9

/** Small drops are many and large ones few. */
const sizeOf = (u: number): number => 0.014 + 0.056 * u * u * u

/** Ticks in which a skin gets as high as it will be, and feet with which it goes down again: cut off there it had been a pane of glass. */
const SOON = 6, FADES = 5
function ends(t: Thrown, tick: number): void {
  for (const lane of [0, 1] as const) {
    const s = t.stands[lane]
    if (!s) continue
    const l = Math.hypot(...s.along) || 1
    for (let k = 1; k <= FADES; k++) foot(t, lane, tick, add(s.at, s.along, (0.09 * k) / l), mul(s.out, 1 - k / (FADES + 0.2)), s.along, s.much * (1 - k / (FADES + 1)), true)
    t.stands[lane] = null
  }
}
/** He rolls through it: a skin to both sides, and drops out of its rim. */
export function parts(t: Thrown, w: World, p: Step, last: Step | undefined, next: () => number): void {
  const v = Math.abs(p.v), way = Math.sign(p.v) || 1
  // Deep in it he is a log and only pushes a wave.
  const much = (p.rides || p.race) && p.deep >= 0.02 ? clamp((v - PARTS) / 4) * clamp(p.deep / FULL + 0.15) * (p.race ? 1 : 1 - 0.6 * clamp((p.deep - 0.55) / 0.5)) : 0, tight = p.race ? 0.5 : 1
  if (much < 0.04 || (last && Math.hypot(p.at[0] - last.at[0], p.at[1] - last.at[1], p.at[2] - last.at[2]) > 0.5)) return ends(t, p.tick)
  // Where his tread goes into the water, ahead of where it touches the ground.
  const ahead = mul(p.ahead, way), into = Math.min(0.8, Math.sqrt(Math.max(0, 2 * p.deep - p.deep * p.deep))) * 0.8, along = mul(ahead, 0.34 * v)
  for (const [lane, side] of [[0, -1], [1, 1]] as const) {
    const feet = t.stands[lane]?.feet ?? 0, soon = Math.min(1, (feet + 1) / SOON), leans = clamp(1 + 0.9 * p.lean * side, 0.5, 1.5), finger = (0.6 + 0.52 * waves(p.tick * 0.27, side * 131 + 400) + 0.2 * waves(p.tick * 0.6, side * 71 + 900)) * leans * soon
    const o: V3 = add(add([p.at[0], p.level - 0.03, p.at[2]], ahead, into), p.right, side * HALF)
    const high = (0.62 * v + 1.2) * Math.sqrt(much) * finger, wide = (0.3 * v + 0.6) * tight * (0.6 + 0.4 * much) * (0.8 + 0.4 * waves(p.tick * 0.31, side * 37 + 50))
    const out: V3 = add(add(mul(p.right, side * wide), [0, 1, 0], high), ahead, 0.1 * v)
    foot(t, lane, p.tick, o, out, along, much, feet > 0)
    t.stands[lane] = { at: o, out, along, much, feet: feet + 1 }
    // Out of its rim, once it has torn.
    for (let k = much * 4.6 * tight * finger * finger + next(); k >= 1; k--) {
      const u = next(), a = 0.78 + 0.42 * next(), shakes = 0.07 * v
      const go: V3 = [along[0] + out[0] * a + (next() - 0.5) * shakes, out[1] * a + (next() - 0.5) * shakes, along[2] + out[2] * a + (next() - 0.5) * shakes], lives = falls(0, go[1])
      const thread = next() < 0.16
      drop(t, p.tick, o, go, lives, thread ? 0.026 + 0.02 * u : sizeOf(u), next(), thread ? DROP.thread : DROP.bead, 0.05 + 0.16 * next())
      if (!thread && u > 0.45) mark(t, p.tick + Math.round(lives * 60), add(o, [go[0], 0, go[2]], lives), add(o, [go[0], 0, go[2]], lives), [0, 1, 0], 0.16 + 0.3 * u, 0.5 + 0.5 * u, 0.7, next(), MARK.ring)
    }
    // And right out of where the tread strikes it, fine and fast.
    for (let k = much * 3 + next(); k >= 1; k--) {
      const a = 0.3 + 0.8 * next(), go: V3 = [along[0] * 1.2 + out[0] * a * 1.5 + (next() - 0.5) * 1.6, 0.8 + out[1] * a * 1.1, along[2] * 1.2 + out[2] * a * 1.5 + (next() - 0.5) * 1.6]
      drop(t, p.tick, o, go, falls(0, go[1]), 0.009 + 0.012 * next(), next())
    }
    // It goes to the sides: behind him it would hang between his wheel and the eye.
    if (next() < 0.7 * much) soft(t, p.tick, add(add(o, [0, 0.25, 0]), p.right, side * 0.5), add(mul(out, 0.62), along, 0.35), 0.8 + 0.8 * next(), 0.16 + 0.16 * next(), 0.9, 0.3 * much, WHITE, next(), SOFT.mist)
  }
}

/** Something has come down in it, `hard` 0 to 1, and goes on along: a crown stands up all round, tears, and in its middle a thread shoots up where the water has closed again. */
export function crown(t: Thrown, tick: number, at: V3, along: V3, hard: number, next: () => number): void {
  // Round his wheel and not under it: there one had seen it a quarter of a second late.
  const n = Math.round(26 + 14 * hard), own = Math.floor(next() * 900), high = 4 + 4.6 * hard, wide = 1.5 + 2.2 * hard, r0 = 0.95 + 0.25 * hard
  for (let i = 0; i <= n; i++) {
    const a = ((i % n) / n) * 2 * Math.PI, d: V3 = [Math.cos(a), 0, Math.sin(a)], k = 0.72 + 0.42 * waves((i % n) * 0.42, own) + 0.12 * Math.sin((i / n) * 2 * Math.PI * 3 + own)
    const o = add(at, d, r0), out: V3 = [d[0] * wide * k, high * k, d[2] * wide * k]
    foot(t, 2, tick, [o[0], at[1] - 0.03, o[2]], out, along, 0.6 + 0.4 * hard, i > 0)
    for (let j = 0; j < 1 + 1.6 * hard; j++) {
      const u = next(), b = 0.8 + 0.4 * next(), go: V3 = [along[0] + out[0] * b + (next() - 0.5) * 0.7, out[1] * b, along[2] + out[2] * b + (next() - 0.5) * 0.7], thread = next() < 0.35, lives = falls(0, go[1])
      drop(t, tick, o, go, lives, thread ? 0.022 + 0.02 * u : sizeOf(u), next(), thread ? DROP.thread : DROP.bead, 0.07 + 0.16 * next())
      if (u > 0.5) { const q = add(o, [go[0], 0, go[2]], lives); mark(t, tick + Math.round(lives * 60), q, q, [0, 1, 0], 0.16 + 0.3 * u, 0.5 + 0.5 * u, 0.7, next(), MARK.ring) }
    }
  }
  for (let i = 0; i < 4 + 6 * hard; i++) {
    const up = (4 + 4.6 * hard) * (0.55 + 0.45 * next()), go: V3 = [along[0] * 0.5 + (next() - 0.5) * 0.9, up, along[2] * 0.5 + (next() - 0.5) * 0.9]
    drop(t, tick + 8 + i, at, go, falls(0, up), 0.02 + 0.035 * next(), next(), i % 2 ? DROP.bead : DROP.thread)
  }
  for (let i = 0; i < 5 + 4 * hard; i++) {
    const a = next() * 6.283, d: V3 = [Math.cos(a), 0, Math.sin(a)]
    soft(t, tick, add(at, d, r0), add(add(mul(d, 1.2), along, 0.8), [0, 1, 0], 1 + 1.4 * hard), 0.8 + 0.7 * next(), 0.22, 1.1, 0.13, WHITE, next(), SOFT.mist)
  }
}

/** Out again: it runs off the rind and the tread, and what the wheel takes up with it flies off behind. `soaked`, 1 to 0, is how much there is left on him. */
export function drips(t: Thrown, w: World, p: Step, last: Step | undefined, soaked: number, next: () => number): void {
  if (soaked < 0.03 || p.race) return
  const v = p.v
  for (let k = soaked * (0.8 + 0.2 * Math.abs(v)) + next(); k >= 1; k--) {
    // Most of it leaves where the rim goes up at the back; standing it falls from below.
    const turn = Math.abs(v) > 1 ? -Math.sign(v) * (0.25 + 1.5 * next()) : (next() - 0.5) * 2.2, [c, n] = [1 - Math.cos(turn), Math.sin(turn)], side = next() < 0.5 ? -1 : 1
    const at = add(add(add(p.at, p.up, c), p.ahead, n), p.right, side * (0.34 + 0.14 * next()))
    const go: V3 = add(add(mul(p.ahead, v * c * 0.8 + v * 0.15), [0, 1, 0], -v * n * 0.55 + (next() - 0.5) * 0.5), p.right, side * (0.2 + 0.6 * next()))
    const lives = falls(at[1] - p.at[1], go[1]), q = add(at, [go[0], 0, go[2]], lives), y = under(w, p, q[0], q[2])
    drop(t, p.tick, at, go, falls(at[1] - y, go[1]), 0.018 + 0.034 * next() ** 2, next(), next() < 0.18 ? DROP.thread : DROP.bead)
    if (p.deep < 0.02 && p.floor !== 'grass') mark(t, p.tick + Math.round(lives * 60), [q[0], y, q[2]], [q[0], y, q[2]], p.up, 0.07 + 0.09 * next(), 0.9, 5 + 3 * next(), next())
  }
  // And where he rolls it is wet: a band as wide as his tread, that dries from its edges inwards.
  if (last && !p.air && !last.air && p.rides && p.deep < 0.02 && p.floor !== 'grass' && Math.hypot(p.at[0] - last.at[0], p.at[2] - last.at[2]) > 0.02) mark(t, p.tick, last.at, p.at, p.up, 0.4, Math.min(1, soaked * 1.25), 3 + 5 * soaked, next())
}

/** He shakes his ears: what was in them goes off all round, in a plane that stands across his way. */
export function shaken(t: Thrown, w: World, p: Step, much: number, next: () => number): void {
  const head = add(p.at, [0, 1, 0], 3.3)
  for (let k = much * 4 + next(); k >= 1; k--) {
    const a = next() * 6.283, v = 2.4 + 2.6 * next(), d = add(add(mul(p.right, Math.cos(a)), [0, 1, 0], Math.sin(a) * 0.8 + 0.25), p.ahead, (next() - 0.5) * 0.5), go = add(mul(d, v), p.ahead, p.v), at = add(head, d, 0.5)
    drop(t, p.tick, at, go, falls(at[1] - p.at[1], go[1]), 0.012 + 0.02 * next() ** 2, next())
  }
}

/** Where a splash has been said (ride/moments.ts): how he goes on from there. */
export const splashes = (m: Moment): boolean => m.kind === 'splash' && m.what === undefined
