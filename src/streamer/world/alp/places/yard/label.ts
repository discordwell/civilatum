import { add, cross, mul, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../stuff'

// What is printed on the small round cheeses in the cellar, in plain corners: a round paper, THE LAUGHING MOUSE round its rim, and in its middle a mouse that laughs, head back and eyes shut (user, 2027-01-02). It stands in for the picture of the
// artists (draw/alp/label.ts): whoever has that changes `label` and nothing else. On his own cheese it is the painter's affair.

type P2 = readonly [x: number, y: number]
const PAPER: RGB = [0.83, 0.77, 0.6], INK: RGB = [0.07, 0.035, 0.03], GOLD: RGB = [0.78, 0.53, 0.12], RED: RGB = [0.62, 0.05, 0.06], CREAM: RGB = [0.86, 0.79, 0.62]
/** As wide as it is on a cheese of radius 1, and as high as one layer of print lies over the next: from ten metres away two that lie closer fight for the same point. */
export const WIDE = 0.62
const LAYER = 0.0035

/** The sixteen letters are made of these, in a box 1 wide and 1 high: one stroke after the other. */
const LETTERS: Readonly<Record<string, readonly (readonly P2[])[]>> = {
  T: [[[0.02, 1], [0.98, 1]], [[0.5, 1], [0.5, 0]]], H: [[[0.1, 0], [0.1, 1]], [[0.9, 0], [0.9, 1]], [[0.1, 0.52], [0.9, 0.52]]], E: [[[0.88, 1], [0.12, 1], [0.12, 0], [0.9, 0]], [[0.12, 0.53], [0.76, 0.53]]], L: [[[0.14, 1], [0.14, 0], [0.9, 0]]],
  A: [[[0.02, 0], [0.5, 1], [0.98, 0]], [[0.2, 0.32], [0.8, 0.32]]], U: [[[0.1, 1], [0.1, 0.26], [0.3, 0.02], [0.7, 0.02], [0.9, 0.26], [0.9, 1]]], G: [[[0.9, 0.84], [0.66, 1], [0.34, 1], [0.08, 0.72], [0.08, 0.28], [0.34, 0], [0.66, 0], [0.92, 0.2], [0.92, 0.46], [0.56, 0.46]]],
  I: [[[0.5, 0], [0.5, 1]]], N: [[[0.1, 0], [0.1, 1], [0.9, 0], [0.9, 1]]], M: [[[0.04, 0], [0.12, 1], [0.5, 0.3], [0.88, 1], [0.96, 0]]], O: [[[0.34, 1], [0.66, 1], [0.94, 0.72], [0.94, 0.28], [0.66, 0], [0.34, 0], [0.06, 0.28], [0.06, 0.72], [0.34, 1]]],
  S: [[[0.88, 0.84], [0.64, 1], [0.34, 1], [0.1, 0.8], [0.18, 0.58], [0.8, 0.42], [0.9, 0.2], [0.66, 0], [0.34, 0], [0.1, 0.16]]],
}
/** Round a few points a soft line that ends where it began, so many pieces from one to the next. */
const soft = (p: readonly P2[], k: number): P2[] => p.flatMap((b, i) => {
  const at = (j: number): P2 => p[(i + j + p.length) % p.length]!, [a, c, d] = [at(-1), at(1), at(2)]
  return Array.from({ length: k }, (_, n): P2 => { const t = n / k, on = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return [on(0), on(1)] })
})
const round = (x: number, y: number, rx: number, ry: number, n: number): P2[] => Array.from({ length: n }, (_, i): P2 => { const a = (i / n) * 2 * Math.PI; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] })
const both = (p: readonly P2[]): P2[] => [...p, ...p.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])]
/** The same a little larger all round: what a brush leaves beside the colour, thicker below. */
const wider = (p: readonly P2[], by: number): P2[] => {
  const [x, y] = [0, 1].map((k) => p.reduce((n, q) => n + q[k]!, 0) / p.length) as [number, number]
  return p.map(([a, b]): P2 => { const l = Math.hypot(a - x, b - y) || 1, k = 1 + (by * (1.15 - (0.45 * (b - y)) / l)) / l; return [x + (a - x) * k, y + (b - y) * k] })
}

const HEAD = both([[0, 0.3], [0.19, 0.27], [0.33, 0.1], [0.35, -0.1], [0.24, -0.33], [0, -0.42]]), MOUTH = both([[0, -0.1], [0.14, -0.085], [0.235, -0.03], [0.19, -0.24], [0, -0.345]])
/**
 * `f`: the middle of a flat side, x to the right and y up as one reads it, z to whoever does, in measures of the cheese. `fine` 2: every letter; 1: the mouse, and a dark band where the words are; 0: as it looks from the other end of the cellar.
 */
export function label(s: Sink, f: Frame, fine: 0 | 1 | 2): void {
  const n = unit(f.z), at = ([x, y]: P2, layer: number): V3 => add(add(add(f.o, f.x, x * WIDE), f.y, y * WIDE), n, LAYER * (layer + 1))
  const tri = (a: V3, b: V3, c: V3, k: RGB): void => s.quad(a, b, c, c, n, k, ALP.wax)
  const fills = (p: readonly P2[], layer: number, c: RGB): void => {
    const m = at([0, 1].map((k) => p.reduce((a, q) => a + q[k]!, 0) / p.length) as unknown as P2, layer)
    for (let i = 0; i < p.length; i++) tri(m, at(p[i]!, layer), at(p[(i + 1) % p.length]!, layer), c)
  }
  const ring = (r0: number, r1: number, layer: number, c: RGB, n_: number): void => {
    const p = round(0, 0, r0, r0, n_), q = round(0, 0, r1, r1, n_)
    for (let i = 0; i < n_; i++) { const j = (i + 1) % n_; tri(at(p[i]!, layer), at(q[i]!, layer), at(q[j]!, layer), c); tri(at(p[i]!, layer), at(q[j]!, layer), at(p[j]!, layer), c) }
  }
  /** A stroke, from point to point, thick in the middle of it. */
  const line = (p: readonly P2[], half: number, layer: number, c: RGB, thins = false): void => {
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = (k: number): number => (thins ? half * (0.25 + 0.75 * Math.sin((Math.PI * k) / (p.length - 1))) : half), [g, h] = [w(i), w(i + 1)], e = thins ? 0 : half * 0.7
      const A: P2 = [a[0] - u * e, a[1] - v * e], B: P2 = [b[0] + u * e, b[1] + v * e]
      const [p0, p1, p2, p3] = [at([A[0] + v * g, A[1] - u * g], layer), at([B[0] + v * h, B[1] - u * h], layer), at([B[0] - v * h, B[1] + u * h], layer), at([A[0] - v * g, A[1] + u * g], layer)]
      tri(p0, p1, p2, c)
      tri(p0, p2, p3, c)
    }
  }
  const many = [12, 28, 44][fine]!, k = [1, 2, 4][fine]!
  fills(round(0, 0, 1, 1, many), 0, PAPER)
  fills(round(0, 0, fine ? 0.63 : 0.84, fine ? 0.63 : 0.84, many), 1, fine ? INK : GOLD)
  if (fine) { fills(round(0, 0, 0.6, 0.6, many), 2, GOLD); ring(0.955, 0.975, 1, INK, many) }
  // The words: round over him the first two, and under him the third, upright too.
  for (const [text, over, each, r] of [['THE LAUGHING', 1, 0.322, 0.755], ['MOUSE', -1, 0.33, 0.9]] as const) for (const [i, ch] of [...text].entries()) {
    const a = over * (Math.PI / 2 + ((text.length - 1) / 2 - i) * each), out: P2 = [Math.cos(a), Math.sin(a)], up: P2 = [out[0] * over, out[1] * over], right: P2 = [up[1], -up[0]], w = ch === 'I' ? 0.05 : ch === 'M' ? 0.19 : 0.155
    const on = ([x, y]: P2): P2 => [out[0] * r + right[0] * (x - 0.5) * w + up[0] * y * 0.15, out[1] * r + right[1] * (x - 0.5) * w + up[1] * y * 0.15]
    if (fine === 2) for (const stroke of LETTERS[ch] ?? []) line(stroke.map(on), 0.0165, 1, INK)
    else if (fine && ch !== ' ') line([on([0.5, 0.1]), on([0.5, 0.9])], 0.045, 1, mul(INK, 3))
  }
  if (fine === 2) for (const side of [-1, 1]) fills(round(side * 0.72, -0.41, 0.032, 0.032, 8), 1, RED)
  // He: his ears go out over the ring, his head is thrown back, his eyes are two bows, and there is one tooth in his mouth. (From afar he is larger, and his ears are as pale as he is: two black discs are somebody else's.)
  const big = fine ? 1 : 1.4, grown = (p: readonly P2[]): P2[] => p.map(([x, y]): P2 => [x * big, y * big])
  const ears = [-1, 1].map((d) => soft(grown([[d * 0.17, 0.2], [d * 0.2, 0.45], [d * 0.37, 0.58], [d * 0.56, 0.48], [d * 0.55, 0.27], [d * 0.32, 0.1]]), k))
  for (const e of ears) { fills(wider(e, 0.03), 3, INK); fills(e, 4, CREAM); fills(wider(e, -0.075 * big), 5, RED) }
  const head = soft(grown(HEAD), k)
  fills(wider(head, 0.034), 6, INK)
  fills(head, 7, CREAM)
  const mouth = soft(grown(MOUTH), k)
  if (fine) fills(wider(mouth, 0.022), 8, INK)
  fills(mouth, 9, RED)
  for (const d of [-1, 1]) {
    line(grown([[d * 0.07, 0.06], [d * 0.1, 0.13], [d * 0.165, 0.155], [d * 0.23, 0.12], [d * 0.26, 0.045]]), fine ? 0.024 : 0.035, 8, INK, !!fine)
    if (fine < 2) continue
    line([[d * 0.13, 0.235], [d * 0.19, 0.255], [d * 0.245, 0.23]], 0.014, 8, INK, true)
    for (const [y, to, tip] of [[-0.02, 0.06, 0.55], [-0.06, -0.03, 0.57], [-0.1, -0.12, 0.54]] as const) line([[d * 0.27, y], [d * 0.42, (y + to) / 2 + 0.02], [d * tip, to]], 0.008, 8, INK, true)
  }
  if (!fine) return
  fills([[-0.045, -0.102], [0.05, -0.1], [0.046, -0.185], [-0.038, -0.188]], 10, PAPER)
  fills(soft(both([[0, -0.255], [0.09, -0.26], [0.1, -0.3], [0, -0.33]]), k), 10, [0.75, 0.25, 0.2])
  fills(round(0, -0.035, 0.066, 0.046, 6 * k), 10, INK)
}
/** The flat side of a cheese that looks along `z`, its picture turned round by `turn`. */
export function side(o: V3, z: V3, turn = 0): Frame {
  const n = unit(z), x0 = unit(cross(Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0], n)), y0 = cross(n, x0), [c, d] = [Math.cos(turn), Math.sin(turn)]
  return { o, x: add(mul(x0, c), y0, d), y: add(mul(y0, c), x0, -d), z: n }
}
