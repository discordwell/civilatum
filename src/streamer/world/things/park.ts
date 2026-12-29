import { tyre } from '../../roll/props/road'
import { cream, cuboid, gold, hex, honey, ink, metal, oak, paper, quarter, red, sides, steel, thing, wheat, white,
  type Brush } from './kit'

const wood = hex(0xcf6735), spruce = hex(0x137574)
export const bench = thing('bench', [3.74, 1.664, 1.258], b => {
  for (const j of sides) {
    const f = b.at([j * 1.41, 0, 0])
    f.box([0, 0.539, 0], [0.086, 0.096, 0.544], spruce)
    for (const i of sides) f.box([0, 0.264, i * 0.418], [0.076, 0.264, 0.082], spruce)
    f.at([0, 1.062, -0.465], 0, -0.211).box([0, 0, 0], [0.08, 0.522, 0.06], spruce)
    f.pipe([[0, 0.731, 0.432], [0, 1.026, 0.368], [0, 1.091, 0.272], [0, 1.09, -0.406]], 0.047, spruce)
  }
  for (let i = -1; i <= 1; i++) b.box([0, 0.693, 0.34 * i + 0.09], [1.87, 0.072, 0.152], i ? honey : wood)
  for (const i of sides) {
    const plank = b.at([0, 1.306 + i * 0.188, -0.384 - i * 0.041], 0, -0.211)
    plank.box([0, 0, 0], [1.87, 0.16, 0.069], i > 0 ? honey : wood)
    for (const j of sides) plank.dot([j * 1.409, 0, 0.073], 0.038, 0.038, ink, 6)
  }
}, b => {
  b.box([0, 0.67, 0.059], [1.87, 0.093, 0.561], honey)
  b.box([0, 1.306, -0.384], [1.87, 0.346, 0.074], wood)
  for (const j of sides) b.box([j * 1.408, 0.33, 0], [0.072, 0.33, 0.092], spruce)
}, { solid: b => {
  b.box([0, 0.383, 0.06], [1.87, 0.383, 0.509], honey)
  b.box([0, 1.155, -0.423], [1.87, 0.5, 0.109], wood)
}, floor: 'wood' })

export const streetLamp = thing('streetLamp', [1.235, 6.671, 1.235], b => {
  b.spin([0, 0, 0], [[0, 0.422], [0.214, 0.422], [0.362, 0.291], [1.058, 0.255, gold],
    [1.153, 0.246], [1.225, 0.165], [4.912, 0.129], [5.175, 0.42]], steel, 9)
  b.spin([0, 0, 0], [[5.139, 0.341], [6.016, 0.525]], hex(0xffea82), 8, 3)
  b.spin([0, 0, 0], [[5.989, 0.617], [6.094, 0.617], [6.426, 0.207], [6.491, 0.092]], steel, 8)
  b.ball([0, 6.536, 0], [0.114, 0.135, 0.114], gold, 7)
  for (let i = 0; i < 4; i++) b.at([0, 0, 0], i * quarter)
    .pipe([[0, 5.102, 0.348], [0, 6.02, 0.538]], 0.049, steel, 4, 0, false)
}, b => {
  b.box([0, 2.582, 0], [0.16, 2.582, 0.16], steel)
  b.box([0, 5.589, 0], [0.446, 0.44, 0.446], gold, 3)
  b.spin([0, 0, 0], [[6.023, 0.617], [6.587, 0.056]], steel, 5)
}, { solid: b => b.spin([0, 0, 0], [[0, 0.231], [6.28, 0.19]], steel, 6), floor: 'metal' })

export const bin = thing('bin', [1.7, 2.18, 1.328], b => {
  b.spin([0, 0, 0], [[0, 0.491], [1.17, 0.634], [1.18, 0.661, metal], [1.312, 0.661, ink]], spruce, 12)
  for (let i = 0; i < 10; i++) b.at([0, 0, 0], i * Math.PI / 5).at([0, 0.648, 0.577], 0, 0.118)
    .patch([0, 0, 0], 0.033, 0.481, steel)
  b.ball([-0.136, 1.403, -0.052], [0.546, 0.535, 0.536], ink, 8, 4)
  b.at([-0.231, 1.842, 0], 0, 0, 0.28).spin([0, 0, 0], [[0, 0.075], [0.274, 0.222]], steel, 7)
  b.at([0.334, 1.308, 0.183], 0, 0, -0.529).spin([0, 0, 0], [[0, 0.157], [0.544, 0.221, white],
    [0.617, 0.234, white]], red, 8)
  b.at([-0.41, 1.289, 0.476], 0, -0.572, 0.398).soft([0, 0, 0], [0.196, 0.257, 0.044], paper)
  b.at([0.301, 1.291, -0.267], 0, -0.382, -0.289).box([0, 0, 0], [0.214, 0.335, 0.227], wheat)
}, b => {
  b.spin([0, 0, 0], [[0, 0.505], [1.293, 0.648]], spruce, 7)
  b.ball([0, 1.488, 0], [0.549, 0.525, 0.52], ink, 5)
}, { solid: true, floor: 'metal' })

export const picnic = thing('picnic', [4.14, 1.462, 3.538], b => {
  for (let i = -2; i <= 2; i++) b.box([0, 1.389, i * 0.353], [2.07, 0.073, 0.167], i % 2 ? honey : wheat)
  for (const j of sides) {
    b.box([0, 0.693, j * 1.507], [2.06, 0.068, 0.262], honey)
    const g = b.at([1.288 * j, 0, 0])
    g.box([0, 0.548, 0], [0.094, 0.087, 1.643], oak)
    g.box([0, 1.252, 0], [0.096, 0.071, 0.837], oak)
    for (const k of sides) {
      g.at([0.193 * j, 0.672, k * 0.701], 0, -k * 0.501).box([0, 0, 0], [0.105, 0.698, 0.124], wood)
      g.at([0.301 * j, 0.548, k * 0.767], j * quarter).dot([0, 0, 0], 0.058, 0.058, steel, 6)
    }
  }
}, b => {
  b.box([0, 1.389, 0], [2.07, 0.073, 0.87], wheat)
  for (const j of sides) {
    b.box([0, 0.693, j * 1.507], [2.06, 0.068, 0.262], honey)
    b.box([1.391 * j, 0.663, 0], [0.094, 0.663, 0.794], wood)
  }
}, { floor: 'wood', solid: b => {
  b.box([0, 0.73, 0], [2.07, 0.73, 0.87], wheat)
  for (const j of sides) b.box([0, 0.38, j * 1.495], [2.06, 0.38, 0.274], honey)
} })

function plankModel(b: Brush, i: number) {
  b.soft([0, 0.093, 0], [2.015, 0.093, 0.336], [wood, honey, wheat][i % 3], 0.031)
  const top = b.at([0, 0.189, 0], 0, -quarter)
  for (const j of sides) {
    top.at([j * 1.581, 0, 0], 0, 0, i + 0.7 * j)
      .patch([0, 0, 0.017], 0.055, 0.012, ink)
    top.at([j * 1.581, 0, 0], 0, quarter).spin([0, 0, 0], [[0, 0.077], [0.015, 0.073]], steel, 8, 1, 'top')
    top.cut([[j * 1.99, 0.161], [j * 1.677, 0.101], [j * 1.99, 0.096]], 0, oak)
  }
  top.dot([0.243, -0.124, 0], 0.269, 0.048, oak, 9)
  top.dot([0.243, -0.124, 0.002], 0.161, 0.028, honey, 8)
}
export const plank = thing('plank', [4.03, 0.206, 0.672], b => plankModel(b, 1), cuboid(4.03, 0.19, 0.672, honey),
  { floor: 'wood', solid: cuboid(4.03, 0.19, 0.672, honey) })

// A repeatable section with the same individual boards as the ones that can come loose.
export const bridge = thing('bridge', [4.06, 1.641, 5.76], b => {
  for (let i = 0; i < 8; i++) plankModel(b.at([0, 0.241, (i - 3.5) * 0.72], 0.008 * Math.cos(i * 4)), i)
  for (const j of sides) {
    b.box([1.58 * j, 0.125, 0], [0.135, 0.125, 2.88], oak)
    const f = b.at([j * 1.902, 0, 0])
    for (const k of sides) f.box([0, 0.821, 2.585 * k], [0.113, 0.821, 0.114], oak)
    f.pipe([[0, 1.472, -2.585], [0, 1.173, -1.35], [0, 1.106, 0], [0, 1.173, 1.35], [0, 1.472, 2.585]],
      0.055, cream, 4, 0, false)
  }
}, b => {
  b.box([0, 0.21, 0], [2.01, 0.21, 2.88], honey)
  for (const j of sides) {
    b.box([j * 1.902, 1.25, 0], [0.072, 0.062, 2.88], cream)
    for (const k of sides) b.box([j * 1.902, 0.797, k * 2.585], [0.108, 0.797, 0.108], oak)
  }
}, { floor: 'wood', solid: cuboid(4.03, 0.43, 5.76, honey) })

export const swing = thing('swing', [1.92, 5.012, 0.804], b => {
  const hoop = b.at([0, 0.936, -0.315], 0, quarter)
  tyre(b.s, hoop.f)
  for (const j of sides) {
    b.pipe([[0, 5, 0], [0, 1.918, j * 0.356], [0, 1.426, j * 0.356], [0, 1.421, 0]], 0.052, wheat, 6)
    for (const y of [2.03, 2.126, 2.224]) b.box([0, y, j * 0.332], [0.092, 0.044, 0.062], oak)
  }
}, b => {
  b.at([0, 0.961, -0.28], 0, quarter).spin([0, 0, 0], [[0, 0.952], [0.561, 0.952],
    [0.561, 0.452], [0, 0.452]], ink, 7, 0, 'loop')
  b.box([0, 3.427, 0], [0.064, 1.573, 0.063], wheat)
}, { solid: true, floor: 'rubber' })
