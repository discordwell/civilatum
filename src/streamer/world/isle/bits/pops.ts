import { add, clamp, cross, dice, FLOATS, hex, mul, sub, turned, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { line, puff } from '../../../roll/props/kit'
import { write } from '../../signs'
import { besides } from '../../signs/besides'
import { STUFF, type Shot, type State } from '../../types'
import type { Bits } from './index'

// What is to be seen when one of them answers: a word the hand of the marker has written into the air, a ring that runs off, sparks, a flame, crumbs.

export interface Pop { what: 'word' | 'ring' | 'spark' | 'flame' | 'puff' | 'crumbs'; at: V3; tick: number; long: number; big: number; text?: string; /** It goes along with that loose thing. */ on?: number; n?: number }
const LONG: Record<Pop['what'], number> = { word: 78, ring: 26, spark: 30, flame: 200, puff: 40, crumbs: 48 }
const MOST = 16

export function floats(b: Bits, s: State, at: V3, p: Partial<Pop> & Pick<Pop, 'what'>): void {
  b.pops = [...b.pops, { at, tick: s.tick, long: LONG[p.what], big: 1, ...p }].slice(-MOST)
}
const ink: RGB = hex(0x2f2a38), zap = hex(0xfff3a8), hot = hex(0xffb43a), core = hex(0xfff1c0), smoke = hex(0xcfc8c0), crumb = hex(0xe9b04a)

export function drawPops(b: Bits, sink: Sink, s: State, shot: Shot): void {
  for (const p of b.pops) {
    const t = s.tick - p.tick, u = t / p.long
    if (u < 0 || u >= 1) continue
    const o = (p.on !== undefined && s.loose.find((l) => l.i === p.on)?.at) || p.at
    const z = unit(sub(shot.at, o)), x = unit(cross(shot.up, z)), y = cross(z, x)
    if (p.what === 'word') {
      // Up it goes, and stands; the longer it is the smaller it is written.
      const up = 1.5 + 1.5 * (1 - (1 - Math.min(1, u * 3)) ** 3), k = Math.min(1, t / 7) * Math.min(1, (p.long - t) / 9), a = 0.1 * Math.sin(p.tick)
      const text = p.text ?? '', high = (text.length < 5 ? 0.7 : text.length < 12 ? 0.55 : 0.42) * p.big
      // Never before his face: at the very first keys on the floor three letters had hung there (2026-12-31).
      const [hx, hy, hz] = s.fall?.him.at ?? s.ride.at, at = besides(add(o, [0, 1, 0], up), [hx, hy + 2, hz], shot, 1.5 + text.length * high * 0.32)
      const f = { o: at, x: add(mul(x, Math.cos(a)), y, Math.sin(a)), y: add(mul(y, Math.cos(a)), x, -Math.sin(a)), z }
      write(sink, f, text, { high: high * k, colour: ink, fat: 0.7, middle: true, stuff: STUFF.flat })
    } else if (p.what === 'ring') {
      const r = 0.4 + 2.6 * u * p.big, wide = 0.1 * (1 - u), n = 22
      for (let i = 0; i < n; i++) {
        const q = (a: number, d: number): V3 => add(add(add(o, [0, 1, 0], 0.4), x, Math.cos(a) * d), y, Math.sin(a) * d), [c, e] = [(i / n) * 6.2832, ((i + 0.7) / n) * 6.2832]
        sink.quad(q(c, r), q(e, r), q(e, r + wide), q(c, r + wide), z, zap, STUFF.flat)
      }
    } else if (p.what === 'spark') {
      const g = turned([0, 0, 0], 0)
      for (let i = 0; i < 6; i++) {
        const a = dice(i * 7 + Math.floor(t / 3) + p.tick) * 6.283, long = p.big * (0.7 + dice(i + t) * 0.9) * (1 - u), go: V3 = [Math.cos(a), 0.5 + dice(i * 3 + t), Math.sin(a)]
        const mid = add(add(o, go, long * 0.5), [dice(i + t * 3) - 0.5, dice(i * 5 + t) - 0.5, dice(i * 2 + t) - 0.5], 0.45)
        const from = sink.n
        line(sink, g, o, mid, 0.035, zap, 4)
        line(sink, g, mid, add(o, go, long), 0.022, zap, 4)
        for (let j = from + 9; j < sink.n; j += FLOATS) sink.data[j] = STUFF.glow
      }
    } else if (p.what === 'flame') {
      const k = Math.min(1, t / 8) * clamp((1 - u) * 3), lick = 1 + 0.16 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.3)
      const f = add(o, [0, 1, 0], 0.12)
      puff(sink, turned(add(f, [0, 1, 0], 0.26 * k), 0), [0.17 * k, 0.42 * k * lick, 0.17 * k], hot, 10, STUFF.glow)
      puff(sink, turned(add(f, [0, 1, 0], 0.16 * k), 0), [0.09 * k, 0.24 * k * lick, 0.09 * k], core, 8, STUFF.glow)
    } else if (p.what === 'puff') {
      for (let i = 0; i < 4; i++) puff(sink, turned(add(o, [Math.sin(i * 2 + u * 3) * 0.4 * u, 0.3 + (0.5 + i * 0.3) * u * 1.6, Math.cos(i * 2.6) * 0.4 * u]), 0), [0.2 * p.big * (1 - u), 0.2 * p.big * (1 - u), 0.2 * p.big * (1 - u)], smoke, 8)
    } else {
      // As many as it says, in a row, one after the other.
      for (let i = 0; i < (p.n ?? 4); i++) {
        const v = clamp((t - i * 4) / 26), at = add(add(o, x, (i - ((p.n ?? 4) - 1) / 2) * 0.42), [0, 1, 0], 0.15 + 5 * v * (1 - v) * 0.9), k = v > 0 && v < 1 ? 0.13 : 0
        if (k) puff(sink, turned(at, i + t * 0.2, t * 0.16), [k, k * 0.8, k], crumb, 7, STUFF.gloss, 4)
      }
    }
  }
}
