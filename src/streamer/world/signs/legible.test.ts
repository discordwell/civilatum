import { describe, expect, it } from 'vitest'
import { FLOATS, hex, Sink, type Frame, type RGB } from '../../deadwatch/ending/mesh'
import { BOARD } from '../draw/kept'
import { STUFF } from '../types'
import { board } from './boards'
import { CHALK, lightOf, write } from './hand'
import { USUAL, type BoardKind } from './kinds'

// An art director could read none of the signs that lay in the shade: HATS 1.4 to 1, NOT A RAMP 1.2, "closed. nobody died" 1.3 (2026-12-31). What a sign has to bring for the light of the painter (draw/surface.ts,
// legible) to be enough for it: a board that says that it is one, ink dark enough for it, or a board dark enough for chalk. scripts/signs.mjs measures the pictures themselves.

const WALL: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
const corners = (s: Sink): { c: RGB; stuff: number; z: number }[] => Array.from({ length: s.n / FLOATS }, (_, i) => ({ c: [s.data[i * FLOATS + 6]!, s.data[i * FLOATS + 7]!, s.data[i * FLOATS + 8]!], stuff: s.data[i * FLOATS + 9]!, z: s.data[i * FLOATS + 5]! }))
const inked = (stuff: number): boolean => stuff === STUFF.written || stuff === STUFF.marker || stuff === STUFF.chalked
/** The board that words of this colour on a wall of that one end up on, and the words. */
function written(on: RGB, ink: RGB) {
  const s = new Sink()
  s.quad([-4, -1, 0], [4, -1, 0], [4, 1, 0], [-4, 1, 0], [0, 0, 1], on, STUFF.wood)
  write(s, WALL, 'NOT A RAMP', { high: 0.6, colour: ink })
  const all = corners(s)
  return { wall: all[0]!, word: all.at(-1)! }
}

describe('what is written can be read in the shade too', () => {
  it.each(Object.keys(USUAL) as BoardKind[])('on %s the ink is dark enough and its board is a board, or the board is dark enough for chalk', (kind) => {
    const s = new Sink()
    board('HATS', kind).draw(s)
    const all = corners(s), words = all.filter((k) => inked(k.stuff))
    expect(words.length).toBeGreaterThan(30)
    // The one kind with white words is green.
    if (kind === 'green') {
      for (const w of words) expect(w.stuff).toBe(STUFF.chalked)
      return expect(Math.max(...all.filter(({ c }) => c[1] > c[0] * 2).map((k) => lightOf(k.c)))).toBeLessThan(0.16)
    }
    const boards = all.filter((k) => k.stuff >= BOARD), darkest = Math.min(...boards.map((k) => lightOf(k.c)))
    expect(boards.length).toBeGreaterThan(5)
    // (A marker's third number says where across the nib a corner is.)
    for (const { c, stuff } of words) expect(lightOf(stuff === STUFF.marker ? [c[0], c[1], c[0] * 1.14] : c)).toBeLessThan(darkest * 0.11)
  })

  it('a red pen is darker on white, and a red board under white words', () => {
    const red = hex(0xef273a), pen = written(CHALK, red), wall = written(red, CHALK)
    expect(lightOf(pen.word.c)).toBeLessThan(lightOf(red) * 0.5)
    expect(pen.wall.stuff).toBe(STUFF.wood + BOARD)
    expect(lightOf(wall.wall.c)).toBeLessThan(lightOf(red) * 0.85)
    expect(wall.word.stuff).toBe(STUFF.chalked)
  })

  it('white words stay white on a green face that takes no light, whatever is behind that', () => {
    const s = new Sink()
    s.quad([-5, -2, -0.05], [5, -2, -0.05], [5, 2, -0.05], [-5, 2, -0.05], [0, 0, 1], CHALK, STUFF.metal)
    s.quad([-4, -1, 0], [4, -1, 0], [4, 1, 0], [-4, 1, 0], [0, 0, 1], hex(0x11915b), STUFF.flat)
    write(s, WALL, 'LAST EXIT', { high: 0.9, colour: CHALK })
    expect(corners(s).at(-1)).toMatchObject({ stuff: STUFF.chalked })
    expect(lightOf(corners(s).at(-1)!.c)).toBeGreaterThan(0.8)
  })

  it('the wall that a board hangs on stays what it is', () => {
    const s = new Sink(), teal = hex(0x2a8f95)
    s.quad([-9, -3, -0.1], [9, -3, -0.1], [9, 3, -0.1], [-9, 3, -0.1], [0, 0, 1], teal, STUFF.wood)
    s.quad([-4, -1, 0], [4, -1, 0], [4, 1, 0], [-4, 1, 0], [0, 0, 1], hex(0xe8c48a), STUFF.wood)
    write(s, WALL, 'PIANOS', { high: 0.9 })
    const [wall, sign] = [corners(s)[0]!, corners(s)[6]!]
    expect(wall.stuff).toBe(STUFF.wood)
    expect(sign.stuff).toBe(STUFF.wood + BOARD)
  })
})
