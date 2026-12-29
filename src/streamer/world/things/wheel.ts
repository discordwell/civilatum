import { tube } from '../../deadwatch/ending/mesh'
import { cream, gold, honey, ink, lemon, oak, orange, paper, quarter, red, sides, tau, thing, turned, wheat, white,
  wine, type XY } from './kit'

// The note tucks under the string. The corner of the wrapper has come open.
export const cheese = thing('cheese', [2, 2, 0.89], b => {
  const f = b.at([0, 1, 0])
  f.at([0, 0, 0], 0, quarter).spin([0, 0, 0], [[-0.4, 0.928], [-0.34, 1, red], [0.34, 1],
    [0.4, 0.938]], gold, 20)
  for (const j of sides) {
    const g = f.at([0, 0, 0], j === 1 ? 0 : Math.PI)
    for (const [x, y, r] of [[0.524, 0.479, 0.138], [0.755, 0.147, 0.082], [0.3, 0.733, 0.065]]) {
      g.dot([x, y, 0.402], r, r, lemon, 8)
      g.dot([x - 0.007, y + 0.012, 0.404], r * 0.89, r * 0.87, honey, 8)
    }
    const edge: XY[] = [[0.215, 0.21], [0.446, 0.238], [0.491, 0.134], [0.86, 0.091]]
    for (let i = 0; i <= 15; i++) {
      const a = (20 - i) * tau / 20
      edge.push([0.963 * Math.cos(a), 0.963 * Math.sin(a)])
    }
    edge.push([0.067, 0.67], [0.168, 0.647])
    g.cut(edge, 0.406, cream)
    g.cut([[0.223, 0.214], [0.031, 0.54], [0.134, 0.106]], 0.409, white)
    for (const k of sides) {
      g.at([0, 0, 0], 0, 0, k === 1 ? 0 : quarter).patch([0, 0, 0.412 + k * 0.001], 0.023, 0.991, oak)
      f.at([0, 0, 0], 0, 0, k * quarter + (j > 0 ? quarter : 0)).box([0, 0.992, 0], [0.023, 0.008, 0.414], oak)
    }
  }
  const knot = f.at([-0.013, -0.004, 0.427], 0, 0, 0.27)
  for (const j of sides) {
    knot.pipe([[0, 0, 0], [j * 0.199, 0.133, 0], [j * 0.251, 0.057, 0], [0, 0, 0]], 0.024, wine, 4, 0, false)
    knot.at([0, 0, 0], 0, 0, j * 0.61).patch([0, -0.17, 0.002], 0.023, 0.17, wine)
  }
  knot.box([0.115, -0.462, 0.005], [0.47, 0.171, 0.009], paper)
}, b => {
  b.at([0, 1, 0], 0, quarter).spin([0, 0, 0], [[-0.4, 1, red], [0.4, 1, cream]], cream, 10)
  b.patch([0, 1, 0.41], 0.033, 0.99, oak)
  b.patch([0, 1, 0.42], 0.99, 0.033, oak)
}, { label: turned([0.22, 0.58, 0.448], 0, 0, 0.27), floor: 'paper', solid: true })

export const kayak = thing('kayak', [4.81, 0.846, 1.26], b => {
  const { f } = b
  const rings = [-1, -0.8, -0.51, -0.274, 0, 0.274, 0.51, 0.8, 1].map(t => ({
    o: b.at([t * 2.4, 0.29958 + t * t * 0.35242, 0]).f.o, x: f.z, z: f.y,
    rx: 0.605 - 0.57 * t * t, rz: 0.315 - 0.207 * t * t, c: t < -0.9 || t >= 0.8 ? red : orange,
  }))
  tube(b.s, rings, { c: orange, segs: 10, stuff: 1 })
  const seat = b.at([0, 0.635, 0], 0, -quarter)
  seat.dot([0, 0, 0], 0.78, 0.413, wheat, 16)
  seat.dot([0, 0, 0.006], 0.687, 0.35, ink, 16)
  b.soft([-0.417, 0.727, 0], [0.077, 0.118, 0.288], red)
  for (const j of sides) {
    b.pipe([[0, 0.347, 0.599 * j], [0.68, 0.373, j * 0.556], [1.25, 0.413, j * 0.45],
      [1.95, 0.562, 0.238 * j], [2.39, 0.66, 0]], 0.03, white, 4, 0, false)
    for (const k of sides) b.pipe([[j * 1.211, 0.589, k * 0.33], [j * 1.483, 0.684, 0],
      [j * 1.779, 0.652, -k * 0.182]], 0.027, ink, 4, 0, false)
  }
}, b => {
  b.ball([0, 0.35, 0], [2.4, 0.35, 0.61], orange, 8, 4)
  b.at([0, 0.71, 0], 0, -quarter).dot([0, 0, 0], 0.73, 0.36, ink)
}, { side: true })

export const tuba = thing('tuba', [1.62, 2.033, 0.96], b => {
  b.pipe([[0.32, 1.27, 0], [0.33, 0.427, 0], [0.199, 0.209, 0], [-0.095, 0.141, 0], [-0.432, 0.188, 0],
    [-0.592, 0.409, 0], [-0.592, 1.04, 0], [-0.435, 1.165, 0], [-0.069, 1.155, 0], [0.012, 1, 0]],
  0.141, gold, 6, 1, false)
  b.spin([0.32, 0, 0], [[1.137, 0.156], [1.543, 0.215], [1.819, 0.317], [1.98, 0.481, lemon],
    [2.03, 0.465], [2.03, 0.399, honey], [1.795, 0.211, oak]], gold, 12, 1, 'top')
  for (let i = -1; i <= 1; i++) {
    const x = -0.174 + i * 0.145
    b.spin([x, 0, 0.144], [[0.475, 0.054], [1.288, 0.054, cream], [1.35, 0.073]], lemon, 5, 1)
  }
  b.pipe([[0.192, 0.702, 0.091], [-0.267, 0.708, 0.111], [-0.502, 0.856, 0.102],
    [-0.513, 1.431, 0], [-0.719, 1.472, 0]], 0.059, honey, 4, 1, false)
  b.at([-0.709, 1.472, 0], 0, 0, quarter).spin([0, 0, 0], [[0, 0.055], [0.101, 0.098]], white, 6)
}, b => {
  b.spin([0.325, 0, 0], [[0.183, 0.173], [1.506, 0.205], [2.03, 0.484, oak]], gold, 6)
  b.box([-0.301, 0.61, 0], [0.439, 0.61, 0.12], gold)
}, { floor: 'metal' })
