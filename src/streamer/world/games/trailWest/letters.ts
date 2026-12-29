// The letters of 1985: five dots wide and seven high, as on the title of the build (builds/titles/TrailWest.tsx).

const FONT: Record<string, string> = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010', G: '0e11101713110f',
  H: '1111111f111111', I: '1f04040404041f', J: '0702020202120c', K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191915131311',
  O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e',
  V: '11111111110a04', W: '1111111515150a', X: '11110a040a1111', Y: '11110a04040404', Z: '1f01020408101f',
  0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e',
  7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  '.': '00000000000c0c', ',': '000000000c0408', ':': '000c0c000c0c00', '-': '0000001f000000', '?': '0e110102040004', '!': '04040404040004', "'": '04040800000000',
  '(': '02040808080402', ')': '08040202020408', '/': '01010204081010', '_': '0000000000001f', '%': '18190204081303', '>': '08040201020408',
}
/** Dots from the beginning of one letter to that of the next. */
export const STEP = 6

export const long = (text: string): number => text.length * STEP - 1

/** Calls `dot` for every dot of a text whose upper left corner is at (x, y). `big`: each dot so many wide and high. */
export function letters(text: string, x: number, y: number, dot: (x: number, y: number) => void, big = 1): void {
  for (const [i, c] of [...text].entries()) {
    const rows = FONT[c]?.match(/../g)
    rows?.forEach((row, j) => {
      const bits = parseInt(row, 16)
      for (let k = 0; k < 5; k++) if (bits & (16 >> k)) for (let a = 0; a < big; a++) for (let b = 0; b < big; b++) dot(x + (i * STEP + k) * big + a, y + j * big + b)
    })
  }
}
/** The dots of one letter, from its foot up: for letters that stand in the world. */
export function dots(c: string): readonly (readonly [x: number, y: number])[] {
  const out: [number, number][] = []
  letters(c, 0, 0, (x, y) => out.push([x, 6 - y]))
  return out
}
