import { box, dice, FLOATS, Sink, stamp, turned, type Frame, type RGB } from '../../../deadwatch/ending/mesh'
import { clamp, ease, wrap } from '../../../roll/math'
import { gold, white } from '../../../roll/props/kit'
import { F, LETTERS, RAMP } from '../../places/flips/plan'
import { say } from '../../ride/moments'
import { letter, measure, write } from '../../signs'
import { STUFF, type Car, type LooseKind, type State, type V3 } from '../../types'

// The title. Seven letters hop across the evening sky, one after the other. At the first key they squash flat and shoot up
// out of the picture. A quarter of a minute later they come down in the lot, and lie about there for the rest of the evening.

export interface Letter {
  /** up: it hops at its place; flat: it gets ready; off: gone; down: it has come down. */
  mode: 'up' | 'flat' | 'off' | 'down'
  /** Its foot, how it moves, and its turn: which way it faces, and how far it has gone over. */
  at: V3
  v: V3
  yaw: number
  over: number
  overV: number
  /** 1 squashed, -1 stretched, and how that swings. */
  squash: number
  squashV: number
}
const HIGH = 6, G = 16
const LINE = 'FLIP LOT'
/** How far in front of the deck they stand in the air, and how high their feet are. */
const SKY = { x: RAMP.x1 - 6, y: F + 12.5, z: -150.5 }
const kindOf = (i: number): LooseKind => letter('FLIPLOT'[i]!, 'jelly', HIGH, i + 1)

const homes = ((): V3[] => {
  const kinds = [...'FLIPLOT'].map((c, i) => letter(c, 'jelly', HIGH, i + 1))
  const gap = 0.55, word = 2.6
  const wide = kinds.reduce((w, k) => w + k.half[2] * 2 + gap, -gap) + word
  let u = -wide / 2
  return kinds.map((k, i) => {
    if (i === 4) u += word
    const z = u + k.half[2]
    u += k.half[2] * 2 + gap
    // Read from the west, the line goes from the north to the south.
    return [SKY.x + 0.012 * z * z, SKY.y, SKY.z + z]
  })
})()
export const TITLE = { ...SKY, high: HIGH, wide: Math.abs(homes[0]![2] - homes[6]![2]) + 5, text: LINE }

export const letters = (): Letter[] => homes.map((at) => ({ mode: 'up', at, v: [0, 0, 0], yaw: Math.PI, over: 0, overV: 0, squash: 0, squashV: 0 }))

/** The first key. */
export function shoot(list: Letter[]): void {
  for (const l of list) l.mode = 'flat'
}

/** Ticks after the first key at which they come down, and from one to the next. */
const FALLS = 13 * 60, NEXT = 18
export function stepLetters(list: Letter[], s: State, age: number, t: number, playing: boolean): void {
  const r = s.ride as Car
  const fast = Math.hypot(r.v, r.side)
  list.forEach((l, i) => {
    l.squashV += (-l.squash * 0.09 - l.squashV * 0.1)
    l.squash = clamp(l.squash + l.squashV, -0.8, 1)
    if (l.mode === 'up') {
      const k = (age - i * 9 + 900) % 108
      if (k < 42) l.at = [l.at[0], homes[i]![1] + 3.4 * 4 * (k / 42) * (1 - k / 42), l.at[2]]
      else l.at = [l.at[0], homes[i]![1], l.at[2]]
      if (k === 42) l.squashV = 0.3
      else if (k === 0) l.squashV = -0.24
    } else if (l.mode === 'flat') {
      const k = t - i * 2
      l.at = [l.at[0], l.at[1] + (homes[i]![1] - l.at[1]) * 0.4, l.at[2]]
      l.squash = k < 12 ? ease(k / 9) : -0.7
      if (k >= 12) l.at = [l.at[0], l.at[1] + 1.4 + (k - 12) * 0.12, l.at[2]]
      if (k > 60) l.mode = 'off'
    } else if (l.mode === 'off') {
      if (!playing || t < FALLS + i * NEXT) return
      const [, x, z] = LETTERS[i]!
      Object.assign(l, { mode: 'down', at: [x, F + 62, z], v: [0, -26, 0], yaw: Math.PI + (dice(i * 7.3) - 0.5) * 1.9, over: 0, overV: 0 })
    } else {
      const still = l.at[1] <= F + 0.01 && Math.abs(l.v[1]) < 0.3
      const size = kindOf(i).half[2] + 1.6
      const d = [r.at[0] - l.at[0], r.at[2] - l.at[2]]
      // Whoever drives into one sends it off. Through the O one can drive.
      if (fast > 3 && r.at[1] - l.at[1] < 5 && r.at[1] - l.at[1] > -3 && Math.hypot(d[0], d[1]) < size && l.v[1] <= 1 && 'FLIPLOT'[i] !== 'O') {
        const [cy, sy] = [Math.cos(r.yaw), Math.sin(r.yaw)]
        l.v = [(r.v * cy + r.side * sy) * 0.8 - d[0] * 0.8, 8 + fast * 0.35, (-r.v * sy + r.side * cy) * 0.8 - d[1] * 0.8]
        l.overV = -fast * 0.32
        l.squashV = -0.3
        say(s, 'letter', 2, l.at, Math.min(1, fast / 20), 'FLIPLOT'[i])
      }
      if (still && Math.hypot(l.v[0], l.v[2]) < 0.2) return
      l.v = [l.v[0] * 0.995, l.v[1] - G / 60, l.v[2] * 0.995]
      l.at = [l.at[0] + l.v[0] / 60, l.at[1] + l.v[1] / 60, l.at[2] + l.v[2] / 60]
      l.over += l.overV / 60
      const x = clamp(l.at[0], 146, 250), z = clamp(l.at[2], -202, -102)
      if (x !== l.at[0] || z !== l.at[2]) l.v = [x !== l.at[0] ? -l.v[0] : l.v[0], l.v[1], z !== l.at[2] ? -l.v[2] : l.v[2]]
      l.at = [x, Math.max(F, l.at[1]), z]
      if (l.at[1] > F || l.v[1] > 0) return
      // On its feet again, whichever side was down.
      const hard = -l.v[1]
      if (hard > 2) {
        l.squashV = Math.min(0.5, hard * 0.022)
        say(s, 'letterBoing', hard > 14 ? 2 : 1, l.at, Math.min(1, hard / 34), 'FLIPLOT'[i])
      }
      l.over = wrap(l.over) * 0.4
      l.overV = -l.over * 3
      if (hard < 2) l.over = l.overV = 0
      l.v = hard < 2 ? [0, 0, 0] : [l.v[0] * 0.7, hard * 0.52, l.v[2] * 0.7]
    }
  })
}

/** What it is called this time: the file has been final before. */
const NAMES = ['', 'final', 'final FINAL', 'final FINAL 2']
export const nameOf = (level: number): string => (level < NAMES.length ? NAMES[level]! : `final FINAL 2 (${level - 3})`)
const NEWS = ['', 'NOW WITH A BUCKET', 'NOW WITH 30 PINS', 'NOW WITH A MOON', 'THE JURY COMES CLOSER']
const news = (level: number): string => `UPDATE ${level + 1}: ${NEWS[level] ?? 'SAME BUT MORE'}`

/** Stuck on the letters, and it goes where they go. */
function stickers(list: Letter[], sink: Sink, level: number): void {
  const [p, o] = [list[3]!, list[5]!]
  if (!level || o.mode === 'off' || o.mode === 'down') return
  const strip = (l: Letter, off: V3, text: string, high: number, roll: number, c: RGB) => {
    const { w } = measure(text, high)
    const f = turned([l.at[0] - 1.35, l.at[1] + off[1] * Math.max(0.3, 1 - 0.62 * l.squash), l.at[2] + off[2]], -Math.PI / 2, 0, roll)
    box(sink, f, [w / 2 + high * 0.55, high * 0.92, 0.05], c, STUFF.flat)
    write(sink, { ...f, o: [f.o[0] - 0.07, f.o[1], f.o[2]] }, text, { high, middle: true, seed: level })
  }
  strip(o, [0, -1.15, -0.4], nameOf(level), 1.5, 0.05, white)
  strip(p, [0, 6.9, 3.6], news(level), 1.05, -0.045, gold)
}

const parts: Sink[] = []
export function drawLetters(list: Letter[], sink: Sink, level: number): void {
  stickers(list, sink, level)
  list.forEach((l, i) => {
    if (l.mode === 'off') return
    const kind = kindOf(i)
    const part = (parts[i] ??= new Sink())
    if (!part.n) {
      kind.draw(part)
      // The sun stands behind them: their faces shine by themselves.
      for (let k = 0; k < part.n; k += FLOATS) if (part.data[k + 3]! > 0.7) part.data[k + 9] = STUFF.flat
    }
    const k = Math.max(0.16, 1 - 0.62 * l.squash), wide = Math.min(1.7, 1 / Math.sqrt(k))
    const up = kind.half[1]
    const f: Frame = turned([l.at[0], l.at[1] + up * k, l.at[2]], l.yaw, 0, l.over)
    stamp(sink, part, f, [wide, k, wide])
  })
}
