import { atIn, dirIn, mul, unit, type V3 } from '../../deadwatch/ending/mesh'
import { blue, cream, cuboid, gold, green, hex, ink, lemon, orange, paper, quarter, sides, sky, tau, thing, turned,
  wheat, white, type Brush, type XY } from './kit'

import { STUFF } from '../types'
import { kraft, packing as tape } from './packing'

const torn = hex(0xf4ca8c), fold = hex(0xaa6233)

function carton(id: string, w: number, h: number, d: number) {
  const x = w / 2, z = d / 2
  return thing(id, [w, h, d], b => {
    const flap = h * 0.034
    b.soft([0, h * 0.476, 0], [x, h * 0.476, z], kraft, 0.032, STUFF.card)
    for (const j of sides) {
      b.at([0, h - flap * 1.32, z * j * 0.503], 0, j * 0.014)
        .box([0, 0, 0], [x * 0.995, flap, z * 0.489], j === 1 ? mul(kraft, 1.06) : kraft, STUFF.card)
      const f = b.at([0, 0, 0], j * quarter)
      f.patch([0, 0.861 * h, x + 0.004], 0.174 * z, 0.135 * h, tape, STUFF.tape)
      f.patch([0, 0.883 * h, x + 0.006], 0.01 * z, 0.111 * h, torn)
      f.cut([[-z, h * 0.1], [-z, 0.01], [-z * 0.68, 0.01], [-z * 0.924, h * 0.039]], x + 0.002, torn)
      const face = b.at([0, 0, 0], j < 0 ? Math.PI : 0)
      face.at([0.768 * x, 0.151 * h, z + 0.002], 0, 0, -0.28)
        .patch([0, 0, 0], 0.067 * x, 0.014 * h, torn)
      face.patch([0, 0.939 * h, z + 0.001], x * 0.987, h * 0.009, fold)
      face.at([-0.751 * x, h * 0.935, z + 0.003], 0, 0, -0.22).patch([0, 0, 0], x * 0.132, h * 0.041, tape, STUFF.tape)
      face.cut([[x, 0], [x, h * 0.18], [x * 0.951, h * 0.048], [x * 0.714, 0]], z + 0.002, torn)
    }
    const top = b.at([0, h - flap * 0.04, 0], 0, -quarter)
    top.patch([0, 0, 0], x, z * 0.173, tape, STUFF.tape)
    top.patch([0, 0, 0.001], x, z * 0.014, torn)
  }, b => {
    b.box([0, h / 2, 0], [x, h / 2, z], kraft, STUFF.card)
    b.at([0, h + 0.003, 0], 0, -quarter).patch([0, 0, 0], x, z * 0.17, tape, STUFF.tape)
  }, { floor: 'card', solid: cuboid(w, h, d, kraft), label: turned([0, h * 0.477, z + 0.01], 0) })
}

export const smallBox = carton('smallBox', 0.8, 0.75, 0.76)
export const brickBox = carton('brickBox', 1.6, 1.2, 1.2)
export const longBox = carton('longBox', 2.3, 1.1, 1.2)
export const tallBox = carton('tallBox', 1.72, 2.63, 1.61)
export const titleBox = carton('titleBox', 3, 3, 1.6)

export const cardTree = thing('cardTree', [4.2, 6.2, 4.2], b => {
  b.spin([0, 0, 0], [[0, 0.427], [1.57, 0.412]], kraft, 9)
  b.spin([0, 0, 0], [[1.137, 2.1, torn], [1.224, 2.076], [6.2, 0.034]], hex(0x60a545), 14)
  const f = b.at([0, 2.456, 1.608], 0, -0.391)
  f.box([0, 0, 0], [1.398, 0.483, 0.03], kraft, STUFF.card)
  for (const i of sides) f.at([i * 1.169, 0.338, 0.034], 0, 0, i * 0.41).patch([0, 0, 0], 0.155, 0.306, tape, STUFF.tape)
}, b => {
  b.spin([0, 0, 0], [[0, 0.44], [1.22, 0.42]], kraft, 4, 0, 'none')
  b.spin([0, 0, 0], [[1.137, 2.1], [6.2, 0.043]], hex(0x60a545), 7)
}, { floor: 'card', solid: true, label: turned([0, 2.474, 1.655], 0, -0.391) })

// Triangles glued behind a round disc. When the shark has been, leave the torn edges showing.
function disc(b: Brush, bitten: boolean) {
  const arc: XY[] = []
  for (let i = 0; i < 32; i++) {
    const a = i * tau / 32
    if (bitten && (i > 29 || i < 3)) continue
    arc.push([3.49 * Math.cos(a), 3.49 * Math.sin(a)])
    if (!(i % 2)) b.at([0, 0, -0.061], 0, 0, a)
      .cut([[3.136, -0.507], [4.5, 0.044], [3.113, 0.584]], 0, orange, 0.121, torn)
  }
  if (bitten) arc.push([2.782, -0.786], [2.35, -0.934], [2.091, -0.12], [1.788, 0.038], [2.545, 1.283])
  b.cut(arc, 0, gold, 0.25, torn)
  b.dot([-1.934, 1.81, 0.129], 0.395, 0.381, lemon)
  b.dot([-2.641, 1.318, 0.129], 0.206, 0.223, lemon)
}
const farSun = (b: Brush) => b.at([0, 4.5, 0], 0, quarter).spin([0, 0, 0], [[-0.12, 3.912], [0.12, 3.912]], gold, 9)
const labelSun = turned([0, 4.5, 0.136], 0)
export const sun = thing('sun', [9, 11.6, 0.37], b => {
  disc(b.at([0, 4.5, 0]), false)
  b.box([0, 9.506, 0.114], [0.052, 2.094, 0.043], ink)
  b.at([0, 7.516, 0.164], 0, 0, -0.12).patch([0, 0, 0], 0.423, 0.136, tape, STUFF.tape)
}, b => {
  farSun(b)
  b.patch([0, 9.508, 0.13], 0.07, 2.092, ink)
}, { label: labelSun, floor: 'card' })
export const bittenSun = thing('bittenSun', [9, 9, 0.25], b => disc(b.at([0, 4.5, 0]), true),
  farSun, { label: labelSun, floor: 'card' })

export const waves = thing('waves', [8, 2.04, 0.29], b => {
  const crest: XY[] = []
  for (let i = 0; i < 4; i++) {
    const x = i * 2 - 4
    crest.push([x, 1.476], [x + 0.586, 1.531], [x + 1.136, 1.927], [x + 1.517, 2.04],
      [x + 1.859, 1.968], [x + 1.593, 1.78], [x + 1.717, 1.531])
    b.cut([[x + 0.66, 1.478], [x + 1.278, 1.93], [x + 1.684, 1.972], [x + 1.312, 1.779]],
      0.13, paper)
    b.dot([x + 1.193, 1.392, 0.13], 0.085, 0.077, sky, 7)
  }
  b.cut([[-4, 0], ...crest, [4, 1.476], [4, 0]], 0, hex(0x3f95db), 0.25, torn)
  for (const j of sides) b.box([j * 3.184, 0.098, 0], [0.276, 0.098, 0.145], fold)
}, b => b.cut([[-4, 0], [-4, 1.48], [-2.5, 2], [-2, 1.48], [1.5, 2], [2, 1.48], [3.5, 2], [4, 1.48], [4, 0]],
  0, blue, 0.25), { label: turned([0, 0.789, 0.136], 0), floor: 'card', solid: true })

export const shark = thing('shark', [4, 3.04, 0.25], b => {
  b.box([0, 0.624, 0], [0.09, 0.624, 0.072], wheat)
  const shape: XY[] = [[-2, 0.554], [-1.757, 1.364], [-2, 2.226], [-1.214, 1.641], [-0.671, 1.883],
    [-0.369, 1.963], [-0.592, 3.04], [0.096, 2.682], [0.424, 2.037], [1.181, 1.951],
    [1.803, 1.779], [2, 1.55], [0.94, 1.415], [1.813, 0.915], [1.322, 0.744], [0.134, 0.692],
    [-0.459, 0.278], [-0.335, 0.797], [-1.269, 1.194]]
  b.cut(shape, 0, hex(0x78abca), 0.185, torn)
  for (const j of sides) {
    const z = j * 0.098
    b.cut([[-1.269, 1.194], [-0.256, 0.923], [0.956, 0.999], [1.67, 0.887], [1.272, 0.771],
      [0.162, 0.723], [-0.346, 0.819]], z, cream)
    b.dot([1.156, 1.717, z], 0.188, 0.196, white)
    b.dot([1.218, 1.683, j * 0.102], 0.104, 0.113, ink)
    b.at([1.106, 1.853, j * 0.107], 0, 0, -0.29).patch([0, 0, 0], 0.261, 0.042, ink)
    for (let i = 0; i < 3; i++) b.at([0.542 + i * 0.118, 1.408, z], 0, 0, -0.169)
      .patch([0, 0, 0], 0.024, 0.169, ink)
  }
  for (let i = 0; i < 4; i++) {
    const x = 1.085 + i * 0.215, y = 1.51 + i * 0.022
    b.cut([[x, y], [x + 0.105, y - 0.151 - i * 0.034], [x + 0.207, y + 0.018]], 0, paper, 0.115)
    const v = 1.248 - i * 0.116
    b.cut([[x, v], [x + 0.141, v + 0.078 + i * 0.031], [x + 0.193, v - 0.103]], 0, paper, 0.103)
  }
}, b => {
  b.cut([[-2, 0.554], [-2, 2.226], [-1.2, 1.6], [-0.4, 2], [-0.59, 3.04], [0.42, 2], [2, 1.55],
    [0.94, 1.415], [1.81, 0.915], [0, 0.69], [-1.2, 1.2]], 0, sky, 0.2)
}, { side: true, floor: 'card', label: turned([-0.325, 1.373, 0.105], 0) })

export const cardHouse = thing('cardHouse', [7, 8, 0.354], b => {
  b.cut([[-3.5, 0], [-3.5, 5.61], [-2.84, 6.062], [-2.843, 7.543], [-1.963, 7.538], [-1.938, 6.621],
    [0.152, 8], [3.5, 5.486], [3.5, 0], [1.22, 0], [1.22, 3.296], [-1.22, 3.296], [-1.22, 0]],
  0, kraft, 0.25, torn)
  b.cut([[-3.5, 5.61], [0.152, 8], [3.5, 5.486], [3.5, 5.268], [0.157, 7.664], [-3.5, 5.337]], 0.129, fold)
  for (const j of sides) {
    const g = b.at([2.374 * j, 2.129, 0.132], 0, 0, 0.032 * j)
    g.patch([0, 0, 0], 0.81, 0.91, fold)
    for (const i of sides) for (const k of sides) g.patch([0.374 * i, 0.428 * k, 0.004], 0.316, 0.369, cream)
    b.at([j * 2.724, 0.233, 0.13], 0, 0, j * 0.09).patch([0, 0, 0], 0.478, 0.163, tape, STUFF.tape)
    b.at([j * 1.204, 3.283, 0.131], 0, 0, -j * 0.51).patch([0, 0, 0], 0.41, 0.122, tape, STUFF.tape)
    b.box([2.831 * j, 2.705, -0.13], [0.106, 2.705, 0.047], fold)
  }
  b.dot([0, 6.52, 0.131], 0.513, 0.512, fold)
  b.dot([0, 6.52, 0.136], 0.39, 0.39, cream)
}, b => b.cut([[-3.5, 0], [-3.5, 5.6], [0, 8], [3.5, 5.6], [3.5, 0], [1.22, 0], [1.22, 3.3],
  [-1.22, 3.3], [-1.22, 0]], 0, kraft, 0.25), { label: turned([0, 4.493, 0.146], 0), solid: true, floor: 'card' })

export const moon = thing('moon', [6, 6, 0.51], b => {
  b.at([0, 3, 0], 0, quarter).spin([0, 0, 0], [[-0.242, 2.253], [-0.097, 2.677], [0.163, 3],
    [0.245, 2.939, white], [0.182, 2.59], [-0.127, 2.17]], paper, 24)
  for (let i = 0; i < 24; i++) b.at([0, 3, 0], 0, 0, i * tau / 24)
    .at([0, 2.773, 0.217], 0, 0.146).patch([0, 0, 0], 0.041, 0.132, hex(0xd5cbcd))
  for (const [x, y, r] of [[-1.148, 4.134, 0.378], [-0.593, 4.59, 0.196], [0.873, 1.744, 0.317]])
    b.dot([x, y, -0.122], r, r, hex(0xd9cdc7))
}, b => b.at([0, 3, 0], 0, quarter).spin([0, 0, 0], [[-0.23, 2.5], [0.21, 3]], white, 10),
{ label: turned([0, 3, -0.119], 0), floor: 'paper' })

export const greenThing = thing('greenThing', [2, 2, 2], (b, { squash = 0, hop = 0, lean = 0 }) => {
  const r = 1 + squash * 0.45, h = Math.max(0.04, 1 - squash)
  const y = hop + h * Math.cos(lean) + r * Math.abs(Math.sin(lean))
  const f = b.at([0, y, 0], 0, 0, lean).f
  // Two facets around each rolled edge. Even when he goes flat, the corners stay round.
  const e = Math.min(0.094, h * 0.8)
  const half = [r - e, h - e, r - e]
  b.s.room(324)
  for (const j of sides) for (let k = 0; k < 3; k++) {
    const put = (a: number, v: number) => {
      const t = [a, v, 2 * j]
      const d: V3 = [t[(2 - k) % 3], t[(3 - k) % 3], t[(4 - k) % 3]]
      const axis = (i: number) => Math.abs(d[i]) === 2 ? d[i] : 0
      const n = unit([axis(0), axis(1), axis(2)])
      const p = (i: number) => Math.sign(d[i]) * half[i] + n[i] * e
      b.s.corner(...atIn(f, [p(0), p(1), p(2)]), ...dirIn(f, n), green, 0)
    }
    const grid = [-2, -1, 1, 2]
    for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) {
      const a = grid[x], u = grid[x + 1], v = grid[z], w = grid[z + 1]
      put(a, v)
      put(u, v)
      put(u, w)
      put(a, v)
      put(u, w)
      put(a, w)
    }
  }
}, cuboid(2, 2, 2, green), { solid: cuboid(2, 2, 2, green) })
