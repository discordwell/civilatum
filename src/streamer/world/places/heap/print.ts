import type { Frame, RGB, Sink } from '../../types'

// What a till prints: letters of five by seven dots, stretched along the paper so that whoever rolls over them can read them.

const DOTS: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 01110', '$': '00100 01111 10100 01110 00101 11110 00100', '-': '00000 00000 00000 11111 00000 00000 00000',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '%': '11001 11010 00010 00100 01000 01011 10011', '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00110 00100 00000 00100',
  '\'': '00100 00100 01000 00000 00000 00000 00000', '/': '00001 00010 00010 00100 01000 01000 10000', '*': '00000 10101 01110 11111 01110 10101 00000',
}

/** Metres a letter takes across the paper with its gap, at most, and a dot along it. */
const WIDE = 0.78, LONG = 0.42

/** How long a printed line is, along the paper. */
export const TALL = 7 * LONG

/**
 * One line, across a paper `room` metres wide. `lay` gives the frame of the paper so many metres on from the foot of the line:
 * x to the right as one rides over it, y up, z back to him.
 */
export function print(s: Sink, text: string, room: number, lay: (d: number) => Frame, colour: RGB): void {
  const letters = [...text.toUpperCase()]
  const wide = Math.min(WIDE, room / letters.length)
  const dot = wide / 6
  const left = -((letters.length * 6 - 1) * dot) / 2
  for (let row = 0; row < 7; row++) {
    const [near, far] = [lay((6 - row) * LONG), lay((7 - row) * LONG)]
    // The paper rises a little to both sides (receipt.ts ACROSS).
    const at = (f: Frame, x: number): readonly [number, number, number] => {
      const up = 0.05 + 0.042 * Math.abs(x)
      return [f.o[0] + f.x[0] * x + f.y[0] * up, f.o[1] + f.x[1] * x + f.y[1] * up, f.o[2] + f.x[2] * x + f.y[2] * up]
    }
    letters.forEach((c, i) => {
      const line = DOTS[c]?.split(' ')[row]
      if (!line) return
      for (let a = 0; a < 5; a++) {
        if (line[a] !== '1') continue
        let b = a
        while (line[b + 1] === '1') b++
        const [x0, x1] = [left + (i * 6 + a) * dot, left + (i * 6 + b + 1) * dot]
        s.quad(at(near, x0), at(near, x1), at(far, x1), at(far, x0), near.y, colour, 3)
        a = b
      }
    })
  }
}
