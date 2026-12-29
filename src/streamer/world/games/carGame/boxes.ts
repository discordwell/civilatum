import { atIn, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block } from '../../../roll/props/kit'
import { STUFF, type LooseKind, type Site, type V3 } from '../../types'
import { board, DARK, PALE, PAPER, pen, PEN, stroke, tape, type Point } from './paper'

// Cardboard boxes: what the title is made of, the walls, and whatever else is a box with its name on it.

/** The six sides of a box to write on: x right, y up, z out of it. */
export const sides = (f: Frame, [x, y, z]: V3): Record<'front' | 'back' | 'left' | 'right' | 'top', Frame> => ({
  front: { o: atIn(f, [x, 0, 0]), x: [-f.z[0], -f.z[1], -f.z[2]], y: f.y, z: f.x },
  back: { o: atIn(f, [-x, 0, 0]), x: f.z, y: f.y, z: [-f.x[0], -f.x[1], -f.x[2]] },
  right: { o: atIn(f, [0, 0, z]), x: f.x, y: f.y, z: f.z },
  left: { o: atIn(f, [0, 0, -z]), x: [-f.x[0], -f.x[1], -f.x[2]], y: f.y, z: [-f.z[0], -f.z[1], -f.z[2]] },
  top: { o: atIn(f, [0, y, 0]), x: [-f.z[0], -f.z[1], -f.z[2]], y: [-f.x[0], -f.x[1], -f.x[2]], z: f.y },
})

/** A closed box: worn edges, the slit of its flaps, a strip of tape over it. */
export function carton(s: Sink, f: Frame, half: V3, seed = 1): void {
  const [x, y, z] = half
  block(s, f, half, board(seed * 3), Math.min(x, y, z) * 0.05, STUFF.card)
  const n = sides(f, half)
  const w = Math.min(0.5, z * 0.3)
  stroke(s, n.top, [[-z * 0.98, 0], [z * 0.98, 0]], 0.03, DARK, 0.005)
  tape(s, n.top, 0, 0, z * 1.99, w, 0)
  for (const side of [n.left, n.right]) tape(s, side, 0, y * 0.78, w, y * 0.45)
  // Pale where it has been knocked.
  for (const [k, side] of [n.front, n.back].entries()) {
    const c = (k + seed) % 2 ? 1 : -1
    const corner = (u: number, v: number): Point => [c * (z - u), y - v]
    stroke(s, side, [corner(0.02, z * 0.22), corner(0.06, 0.05), corner(z * 0.3, 0.03)], 0.035, PALE, 0.006)
  }
}

const LETTER: V3 = [0.8, 1.5, 1.5]
/** One letter of a title, three metres high, on both sides of its box. */
export const letter = (c: string, seed: number): LooseKind => ({
  id: `carGame.letter.${c}.${seed}`, shape: 'box', half: LETTER, mass: 0.16, bounce: 0.2, noise: 'letter', back: 0,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    carton(s, f, LETTER, seed)
    const n = sides(f, LETTER)
    // One reads it from where he starts, behind the boxes' backs.
    pen(s, n.back, c, { high: 2.25, seed, fat: 0.62 })
    pen(s, n.front, c, { high: 2.25, seed: seed + 9, fat: 0.62 })
  },
})
const NEW: V3 = [0.6, 0.55, 1.15]
/** The box that says there is a newer one. */
export const small = (text: string, seed: number): LooseKind => ({
  id: `carGame.new.${text}`, shape: 'box', half: text.length > 5 ? [0.6, 0.7, 2.4] : NEW, mass: 0.08, bounce: 0.3, noise: 'letter', back: 0,
  draw(s) {
    const f = turned([0, 0, 0], 0), half: V3 = text.length > 5 ? [0.6, 0.7, 2.4] : NEW
    carton(s, f, half, seed)
    const n = sides(f, half)
    for (const side of [n.back, n.front]) pen(s, side, text, { high: half[1] * 1.25, wide: half[2] * 1.75, crowd: true, seed })
  },
})

const BRICK: V3 = [0.6, 0.6, 0.8]
/** Four that were written on one after the other, the last one faster than the first. */
const bricks = [1, 2, 3, 4].map((seed): LooseKind => ({
  id: `carGame.brick.${seed}`, shape: 'box', half: BRICK, mass: 0.09, bounce: 0.18, noise: 'box', back: 0,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    carton(s, f, BRICK, seed)
    const n = sides(f, BRICK)
    for (const side of [n.back, n.front]) pen(s, side, 'BRICK', { high: 0.43, wide: 1.4, crowd: true, seed: seed * 3, fat: 0.62 })
  },
}))
const WIDE = 10, HIGH = 4
/** What the two of them stand on. `y` is the ground's height. */
export interface Row { at: V3; yaw: number }
const beside = ({ at: [x, y, z], yaw }: Row, right: number, up: number): V3 => [x + Math.sin(yaw) * right, y + up, z + Math.cos(yaw) * right]

/** Forty boxes, ten wide and four high, across the way of whoever comes along `yaw`. `gap`: this one is left out. */
export function wall(site: Site, row: Row, gap?: readonly [column: number, line: number]): void {
  for (let j = 0; j < HIGH; j++) for (let i = 0; i < WIDE; i++) {
    if (gap && gap[0] === i && gap[1] === j) continue
    const [x, y, z] = beside(row, (i - (WIDE - 1) / 2) * BRICK[2] * 2.015, BRICK[1] * (2 * j + 1) + j * 0.004)
    site.loose(bricks[(i * 7 + j * 5) % 4]!, x, z, { y, abs: true, yaw: row.yaw + (site.dice() - 0.5) * 0.05 })
  }
}
export const WALL = { wide: WIDE * BRICK[2] * 2.015, high: HIGH * BRICK[1] * 2, brick: BRICK, column: (i: number) => (i - (WIDE - 1) / 2) * BRICK[2] * 2.015 }

/** Words of boxes, a letter on each, one row on top of the other: the lowest line last. */
export function title(site: Site, row: Row, lines: readonly string[], extra: readonly string[] = []): void {
  const kinds = new Map<string, LooseKind>()
  let seed = 0
  const one = (c: string) => {
    const again = kinds.get(c) ?? letter(c, ++seed)
    kinds.set(c, again)
    return again
  }
  lines.forEach((line, k) => {
    const up = (lines.length - 1 - k) * LETTER[1] * 2.003 + LETTER[1]
    // A gap between two words is half a box.
    const wide = (c: string) => (c === ' ' ? 1.1 : LETTER[2] * 2.02)
    const all = [...line].reduce((w, c) => w + wide(c), 0)
    let right = -all / 2
    for (const c of line) {
      if (c !== ' ') {
        const [x, y, z] = beside(row, right + LETTER[2], up)
        site.loose(one(c), x + (site.dice() - 0.5) * 0.24, z, { y, abs: true, yaw: row.yaw + (site.dice() - 0.5) * 0.12 })
      }
      right += wide(c)
    }
  })
  extra.forEach((text, k) => {
    const kind = small(text, k + 1)
    const [x, y, z] = beside(row, 5.4 + k * 0.5, LETTER[1] * 2.003 * (lines.length - 1) + kind.half[1] + k * kind.half[1] * 2.01)
    site.loose(kind, x, z, { y, abs: true, yaw: row.yaw + 0.16 - k * 0.3 })
  })
}

/** Holds in the wall, and says so. It is drawn by the wall it stands in and stands like a stone. */
export function heavy(s: Sink, f: Frame): void {
  carton(s, f, BRICK, 5)
  const n = sides(f, BRICK)
  for (const side of [n.back, n.front]) {
    pen(s, at(side, [0, 0.1, 0]), 'HEAVY', { high: 0.6, wide: 1.4, crowd: true, seed: 8, fat: 0.95 })
    stroke(s, side, [[-0.6, -0.36], [0.62, -0.32]], 0.05, PEN)
    stroke(s, side, [[-0.5, -0.45], [0.56, -0.43]], 0.04, PEN)
  }
  for (const side of [n.left, n.right]) tape(s, side, 0, 0, 1.1, 0.24, 0.5, PAPER)
}
