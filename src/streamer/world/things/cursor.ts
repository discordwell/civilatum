import { blue, gold, ink, paper, red, sides, sky, steel, thing, type Brush, type XY } from './kit'

function icon(b: Brush, outer: XY[], inner: XY[]) {
  b.cut(outer, 0, ink, 0.394, ink, 3)
  for (const j of sides) b.cut(inner, j * 0.2, paper, 0, paper, 3)
}

const arrow: XY[] = [[-1.76, 5], [-1.76, 0.535], [-0.606, 1.592], [0.173, 0], [1.186, 0.495],
  [0.419, 2.037], [1.769, 2.037]]
const inside: XY[] = [[-1.532, 4.516], [-1.532, 1.047], [-0.53, 1.962], [0.276, 0.295],
  [0.888, 0.59], [0.056, 2.254], [1.152, 2.254]]
export const pointer = thing('pointer', [3.538, 5, 0.4], b => {
  b.cut(arrow, 0, ink, 0.293, steel)
  // A raised white enamel inset on each face, with a rounded inside corner.
  const insert: XY[] = []
  inside.forEach(([x, y], i) => {
    for (const j of sides) {
      const [u, v] = inside[(i + j + inside.length) % inside.length]
      const r = 0.052 / Math.hypot(u - x, v - y)
      insert.push([x + (u - x) * r, y + (v - y) * r])
    }
  })
  for (const j of sides) b.cut(insert, j * 0.172, paper, 0.056, sky, 3)
}, b => b.cut(arrow, 0, paper, 0.4, ink, 3))

const glove: XY[] = [[-0.836, 0], [-0.836, 0.54], [-1.062, 0.84], [-2.073, 2.175],
  [-2.118, 2.491], [-1.944, 2.741], [-1.61, 2.823], [-1.343, 2.735], [-0.999, 2.438],
  [-0.999, 4.624], [-0.884, 4.889], [-0.622, 5], [-0.323, 5], [-0.087, 4.864], [0.009, 4.632],
  [0.009, 3.485], [0.457, 3.485], [0.74, 3.285], [1.179, 3.285], [1.46, 3.047], [1.87, 3.047],
  [2.119, 2.752], [2.119, 1.346], [1.912, 0.522], [1.912, 0]]
const lining: XY[] = [[-0.626, 0.194], [-0.626, 0.613], [-1.887, 2.277], [-1.874, 2.504],
  [-1.653, 2.591], [-1.477, 2.547], [-0.781, 1.924], [-0.781, 4.6], [-0.67, 4.773],
  [-0.354, 4.773], [-0.215, 4.613], [-0.215, 2.513], [-0.024, 2.513], [-0.024, 3.256],
  [0.384, 3.256], [0.534, 3.125], [0.534, 2.401], [0.712, 2.401], [0.712, 3.058], [1.111, 3.058],
  [1.276, 2.912], [1.276, 2.303], [1.458, 2.303], [1.458, 2.815], [1.761, 2.815],
  [1.898, 2.667], [1.898, 1.359], [1.699, 0.566], [1.699, 0.194]]
export const hand = thing('hand', [4.24, 5, 0.4], b => {
  icon(b, glove, lining)
  for (const j of sides) {
    for (let i = 0; i < 3; i++) b.patch([0.034 + 0.552 * i, 1.384, j * 0.203], 0.078, 0.44, ink, 3)
    b.patch([0.544, 0.538, j * 0.203], 1.234, 0.081, ink, 3)
  }
}, b => b.cut([[-0.836, 0], [-2.09, 2.6], [-1, 2.19], [-1, 5], [0, 5], [0, 3.48], [2.1, 3], [1.9, 0]],
  0, paper, 0.4, ink, 3))

export const hourglass = thing('hourglass', [3.91, 5, 0.4], (b, { time = 0 }) => {
  const t = time / 3 % 1
  for (const j of sides) {
    const g = b.at([0, 2.5, 0], 0, 0, j > 0 ? 0 : Math.PI)
    icon(g, [[-1.64, 2.338], [1.64, 2.338], [1.64, 1.369], [0.241, -0.011], [-0.241, -0.011], [-1.64, 1.369]],
      [[-1.421, 2.117], [1.421, 2.117], [1.421, 1.47], [0.028, 0.081], [-0.028, 0.081], [-1.421, 1.47]])
    g.box([0, 2.314, 0], [1.955, 0.186, 0.2], ink, 3)
    for (const k of sides) {
      const r = 1.17 * (1 - t) + 0.045
      const sand: XY[] = j > 0 ? [[-r, r + 0.193], [0, 0.174], [r, r + 0.193]]
        : [[-1.32, 2.069], [0, 1.923 - t * 1.327], [1.32, 2.069]]
      g.cut(sand, k * 0.204, gold, 0, gold, 3)
      g.patch([-1.106, 1.709, k * 0.206], 0.082, 0.214, sky, 3)
      g.patch([-1.106, 1.363, k * 0.206], 0.082, 0.067, sky, 3)
    }
    b.patch([0, 1.625, j * 0.208], 0.058, 1.045, gold, 3)
  }
}, b => {
  for (const j of sides) b.at([0, 2.5, 0], 0, 0, j > 0 ? 0 : Math.PI)
    .cut([[-1.79, 2.5], [1.79, 2.5], [1.39, 1.168], [0, 0], [-1.39, 1.168]], 0, paper, 0.4, ink, 3)
})

// Four corners that join even when the selected thing is smaller than a dash.
export function frame(w: number, h: number) {
  const line = Math.min(0.128, w * 0.065, h * 0.065)
  const dashes = (b: Brush, n: number) => {
    for (const j of sides) {
      const row = b.at([0, h / 2, 0], 0, 0, j > 0 ? 0 : Math.PI)
      for (const upright of [false, true]) {
        const g = upright ? row.at([0, 0, 0], 0, 0, Math.PI / 2) : row
        const length = upright ? h : w, y = ((upright ? w : h) - line) / 2
        const count = Math.max(2, Math.round(n * length / (w + h)))
        const gap = length / (count - 0.38), r = gap * 0.31
        for (let i = 0; i < count; i++) {
          const p = (i - (count - 1) / 2) * gap
          if (n === 4) g.patch([p, y, 0], r, line / 2, blue, 3)
          else g.box([p, y, 0], [r, line / 2, line / 3], blue, 3)
        }
      }
    }
  }
  const id = w === 7 && h === 4 ? 'selection' : 'selection-' + w + '-' + h
  return thing(id, [w, h, line], b => dashes(b, 16), b => dashes(b, 4))
}
export const selection = frame(7, 4)
export const close = thing('close', [0.874, 0.874, 0.185], b => {
  b.soft([0, 0.437, -0.023], [0.437, 0.437, 0.068], ink)
  b.soft([0, 0.449, 0.032], [0.385, 0.385, 0.039], red, 0.035)
  for (const j of sides) b.at([0, 0.451, 0.081], 0, 0, j * Math.PI / 4).box([0, 0, 0], [0.28, 0.058, 0.01], paper, 3)
}, b => {
  b.box([0, 0.437, 0], [0.437, 0.437, 0.091], red)
  for (const j of sides) b.at([0, 0.451, 0.093], 0, 0, j * Math.PI / 4).patch([0, 0, 0], 0.28, 0.058, paper, 3)
})
