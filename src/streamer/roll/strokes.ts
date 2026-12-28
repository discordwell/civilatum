import { atIn, type Frame, type RGB, type Sink } from '../deadwatch/ending/mesh'

// Writing on things that whirl and fall: letters out of flat strokes, for there is no text in WebGL. A letter is its lines, a
// line its points on a grid: across from 0, up from the foot of the line, x-height 4, capitals 6.

const LINES: Record<string, [wide: number, lines: string]> = {
  M: [5, '00 06 2.5,2.4 56 50'], O: [4.4, '1.3,0 0,1.4 0,4.6 1.3,6 3.1,6 4.4,4.6 4.4,1.4 3.1,0 1.3,0'],
  U: [4.2, '06 0,1.3 1.2,0 3,0 4.2,1.3 4.2,6'], S: [4, '0,.9 1.1,0 2.9,0 4,1.2 3.7,2.6 .4,3.5 0,4.8 1.1,6 2.9,6 3.9,5.2'],
  E: [3.6, '3.6,0 00 06 3.6,6|0,3.1 3.1,3.1'], I: [0, '00 06'], N: [4.4, '00 06 4.4,0 4.4,6'],
  T: [4, '06 46|2,6 20'], L: [3.4, '06 00 3.4,0'],
  G: [4.4, '4.2,5 3.1,6 1.3,6 0,4.6 0,1.4 1.3,0 3.1,0 4.4,1.2 4.4,2.8 2.6,2.8'], Z: [4, '06 46 00 40'],
  a: [2.8, '0,3.6 .8,4 2,4 2.8,3.2 2.8,0|2.8,2.3 .8,2.3 0,1.5 0,.7 .7,0 1.7,0 2.8,1'], c: [2.6, '2.6,3.4 1.9,4 .9,4 0,3 0,1 .9,0 1.9,0 2.6,.6'],
  d: [2.8, '2.8,6 2.8,0|2.8,3 1.9,4 .9,4 0,3 0,1 .9,0 1.9,0 2.8,1'], e: [2.8, '0,2.1 2.8,2.1 2.8,3 1.9,4 .9,4 0,3 0,1 .9,0 2,0 2.7,.6'],
  h: [2.7, '06 00|0,3 .9,4 1.8,4 2.7,3 2.7,0'], i: [0, '00 04|0,5.5 0,5.7'], j: [0.9, '.9,4 .9,-1 0,-1.7|.9,5.5 .9,5.7'],
  k: [2.6, '00 06|2.5,4 0,1.7|.9,2.5 2.7,0'], l: [0, '00 06'], m: [4.2, '00 04|0,3.1 .7,4 1.5,4 2.1,3.1 2.1,0|2.1,3.1 2.8,4 3.6,4 4.2,3.1 4.2,0'],
  n: [2.7, '00 04|0,3 .9,4 1.8,4 2.7,3 2.7,0'], o: [2.8, '.9,0 0,1 0,3 .9,4 1.9,4 2.8,3 2.8,1 1.9,0 .9,0'],
  p: [2.8, '04 0,-1.8|0,3 .9,4 1.9,4 2.8,3 2.8,1 1.9,0 .9,0 0,1'], r: [1.7, '00 04|0,2.8 .8,3.9 1.7,4'], s: [2.5, '0,.7 .8,0 1.8,0 2.5,.7 2.2,1.8 .3,2.3 .1,3.3 .8,4 1.7,4 2.4,3.4'], t: [1.8, '.7,5.4 .7,.7 1.2,0 1.8,0|0,4 1.8,4'],
  u: [2.7, '04 0,1 .9,0 1.8,0 2.7,1|2.7,4 2.7,0'], v: [2.8, '04 1.4,0 2.8,4'], '.': [0, '0,0 0,.15'], ',': [0.4, '.4,.2 0,-1'], ' ': [1.6, ''],
}
const point = (p: string): [number, number] => p.includes(',') ? (p.split(',').map(Number) as [number, number]) : [+p[0], +p[1]]
const glyphs = new Map(Object.entries(LINES).map(([k, [wide, lines]]) => [k, { wide, lines: lines ? lines.split('|').map((l) => l.split(' ').map(point)) : [] }]))
const GAP = 1.55

/** Lines of text round a frame's middle, on its face: `size` a unit of the grid in metres, `fat` half a stroke. */
export function write(m: Sink, f: Frame, text: readonly string[], size: number, color: RGB, fat = 0.42, leading = 8.6) {
  text.forEach((line, n) => {
    // One that nobody has drawn yet leaves a gap.
    const known = [...line].map((k) => glyphs.get(k) ?? glyphs.get(' ')!)
    let x = -(known.reduce((w, g) => w + g.wide + GAP, 0) - GAP) / 2
    const foot = ((text.length - 1) / 2 - n) * leading - 2.6
    for (const g of known) {
      for (const l of g.lines) for (let i = 1; i < l.length; i++) {
        const [[a, b], [c, d]] = [l[i - 1], l[i]]
        const k = fat / (Math.hypot(c - a, d - b) || 1)
        // Longer by its own half width at both ends, which closes the corners.
        const [u, v] = [(c - a) * k, (d - b) * k]
        const p = (px: number, py: number) => atIn(f, [(x + px) * size, (foot + py) * size, 0])
        m.quad(p(a - u - v, b - v + u), p(a - u + v, b - v - u), p(c + u + v, d + v - u), p(c + u - v, d + v + u), f.z, color, 3)
      }
      x += g.wide + GAP
    }
  })
}
