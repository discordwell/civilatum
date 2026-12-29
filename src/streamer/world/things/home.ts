import { cream, cuboid, dark, gold, hex, honey, ink, lemon, metal, oak, orange, quarter, red, sides, sky, steel,
  teal, thing, tyreBlack, wheat, white, type Brush } from './kit'

const slate = hex(0x463c65)
const windows = (b: Brush) => {
  b.box([0, 0, 0], [1.457, 1.356, 0.116], white)
  for (const i of sides) for (const j of sides) b.patch([0.66 * i, j * 0.6, 0.124], 0.584, 0.521, sky)
  b.box([0, -1.368, 0.062], [1.588, 0.102, 0.106], red)
  for (const j of sides) b.box([1.78 * j, 0, 0], [0.273, 1.323, 0.092], slate)
}
const gable = (b: Brush) => {
  b.cut([[-6.83, 0], [6.83, 0], [6.83, 5.613], [0, 8.658], [-6.83, 5.613]], -0.189, cream, 10.461)
  b.cut([[-7, 5.475], [0, 8.581], [7, 5.475], [7, 5.894], [0, 9], [-7, 5.894]], -0.19, slate, 11.043)
}
export const house = thing('house', [14, 9, 12], b => {
  gable(b)
  b.box([3.971, 7.018, -2.751], [0.797, 1.432, 0.868], oak)
  b.box([3.971, 8.387, -2.751], [0.913, 0.172, 0.977], red)
  b.box([0, 0.308, -0.169], [6.856, 0.308, 5.243], honey)
  for (const j of sides) {
    windows(b.at([4.247 * j, 2.614, 5.041]))
    for (const i of sides) windows(b.at([6.83 * j, 2.614, 2.38 * i], j * quarter))
    b.at([0, 8.668, 5.349], 0, 0, -j * 0.417).box([3.731 * j, 0, 0], [3.782, 0.071, 0.04], white)
    b.box([j * 1.607, 2.05, 5.742], [0.102, 2.05, 0.102], white)
  }
  b.box([0, 4.164, 5.386], [2.01, 0.151, 0.614], red)
  b.box([0, 2.016, 5.122], [1.198, 1.882, 0.094], white)
  b.box([0, 1.921, 5.216], [1.038, 1.758, 0.058], red)
  b.dot([0, 2.679, 5.279], 0.622, 0.632, cream)
  b.dot([0, 2.679, 5.283], 0.515, 0.521, sky)
  b.ball([0.737, 1.529, 5.299], [0.129, 0.129, 0.129], gold)
  b.box([0, 0.164, 5.509], [1.842, 0.164, 0.491], wheat)
  b.dot([0, 6.466, 5.051], 0.99, 0.99, white, 16)
  b.dot([0, 6.466, 5.059], 0.806, 0.806, steel, 16)
  for (const y of [-0.357, 0, 0.357]) b.patch([0, 6.466 + y, 5.072], 0.742, 0.074, cream)
}, b => {
  gable(b)
  b.patch([0, 1.883, 5.111], 1.142, 1.877, red)
  for (const j of sides) b.patch([j * 4.319, 2.824, 5.111], 1.536, 1.357, steel)
}, { solid: gable, floor: 'wood' })

export const drive = thing('drive', [8.4, 0.195, 13], b => {
  b.box([0, 0.044, 0], [4.2, 0.044, 6.499], steel)
  for (let i = -2; i <= 2; i++) b.box([0, 0.104, i * 2.593], [3.833, 0.039, 1.271], metal)
  for (const j of sides) b.at([3.566 * j, 0.149, 5.716], 0, -quarter)
    .patch([0, 0, 0], 0.114, 0.299, gold)
  for (const j of sides) b.box([j * 4.017, 0.123, 0], [0.183, 0.072, 6.496], cream)
}, cuboid(8.4, 0.17, 13, metal), { floor: 'stone', solid: cuboid(8.4, 0.144, 13, metal) })

const rust = hex(0x944c42)
export const bus = thing('bus', [11.95, 5.44, 4.7], b => {
  b.soft([-0.533, 1.813, -0.378], [5.412, 1.598, 1.823], rust, 0.288)
  b.soft([-0.533, 3.286, -0.378], [5.427, 0.197, 1.832], steel, 0.195)
  b.soft([5.093, 1.044, -0.378], [0.867, 0.69, 1.624], dark, 0.213)
  b.box([5.449, 0.472, -0.379], [0.481, 0.114, 1.923], steel)
  const front = b.at([4.887, 2.394, -0.378], quarter)
  front.patch([0, 0, 0], 1.593, 0.623, ink)
  front.cut([[0.482, 0.623], [1.581, 0.623], [1.581, -0.58], [1.146, -0.398],
    [0.953, 0.226], [0.617, 0.005]], 0.012, metal)
  front.patch([0, 0, 0.017], 0.052, 0.609, dark)
  for (const j of sides) {
    front.dot([1.217 * j, -1.217, 1.082], 0.247, 0.247, j > 0 ? cream : ink)
    for (let i = 1; i < 5; i++) front.patch([0.178 * i * j, -1.325, 1.084], 0.055, 0.39, ink)
    const wall = b.at([-0.533, 0, -0.378 + j * 1.836], j < 0 ? Math.PI : 0)
    wall.patch([0, 1.468, 0], 5.16, 0.114, honey)
    for (let i = 0; i < 7; i++) {
      const pane = wall.at([j * (i - 3) * 1.438, 2.397, 0.012])
      pane.patch([0, 0, 0], 0.676, 0.689, ink)
      if (i === 2 || i === 4) {
        pane.patch([0, 0, 0.006], 0.57, 0.575, lemon, 3)
        for (const k of sides) pane.cut([[k * 0.578, -0.573], [k * 0.578, 0.573], [k * 0.107, 0.573],
          [k * 0.416, 0.066], [k * 0.285, -0.531]], 0.013, red)
        pane.patch([0, 0, 0.019], 0.037, 0.61, oak)
      } else if (i % 3) {
        for (const k of sides) pane.at([0, 0, 0.021 + 0.019 * k], 0, 0, 0.416 * k)
          .patch([0, 0, 0], 0.849, 0.117, i > 3 ? honey : wheat)
      } else pane.cut([[-0.64, 0.64], [0.59, 0.64], [0.043, 0.354], [-0.45, 0.469],
        [-0.38, -0.13], [-0.646, -0.437]], 0.012, steel)
    }
    for (const x of [-3.516, 3.929]) {
      const wheel = wall.at([x * j, 0.639, -0.064])
      wheel.at([0, 0, 0], 0, quarter).spin([0, 0, 0], [[-0.314, 0.639], [0.176, 0.636]], tyreBlack, 12)
      wheel.dot([0, 0, 0.184], 0.38, 0.37, steel, 10)
      wheel.dot([0, 0, 0.192], 0.214, 0.217, rust)
    }
  }
  b.box([-0.57, 1.65, 1.524], [0.741, 1.525, 0.093], oak)
  b.patch([-0.57, 2.197, 1.623], 0.552, 0.641, gold, 3)
  b.ball([-0.08, 1.278, 1.621], [0.107, 0.114, 0.107], metal)
  b.box([-0.55, 0.136, 1.926], [1.133, 0.136, 0.423], wheat)
  b.at([-3.744, 3.415, -0.648], 0, 0, 0.156).spin([0, 0, 0], [[0, 0.259], [1.637, 0.259],
    [1.637, 0.474], [1.894, 0.466]], dark, 10)
  b.pipe([[1.882, 3.29, -0.212], [1.882, 4.278, -0.212], [2.571, 5.399, -0.212]], 0.054, steel)
  b.pipe([[1.882, 4.278, -0.212], [1.077, 5.158, -0.212]], 0.054, steel)
  for (let i = 0; i < 4; i++) {
    b.spin([-2.117 + i * 0.773, 3.412, 0.749], [[0, 0.216], [0.415, 0.304]], orange, 7)
    b.ball([-2.117 + i * 0.773, 3.965, 0.749], [0.391, 0.385, 0.344], i % 2 ? teal : hex(0x70be46))
  }
}, b => {
  b.box([-0.53, 1.816, -0.38], [5.391, 1.622, 1.82], rust)
  b.box([5.112, 0.991, -0.38], [0.822, 0.715, 1.628], dark)
  b.box([-3.738, 4.331, -0.648], [0.303, 0.936, 0.303], steel)
  for (const j of sides) {
    const f = b.at([0, 0, -0.38 + j * 1.835], j < 0 ? Math.PI : 0)
    f.patch([-0.526 * j, 2.419, 0], 5.094, 0.685, ink)
    for (const k of sides) {
      f.patch([-0.526 * j + k * 1.44, 2.419, 0.018], 0.579, 0.574, lemon, 3)
      f.dot([k * 3.748, 0.593, 0.02], 0.679, 0.593, ink, 8)
    }
  }
}, { side: true, solid: b => {
  b.box([-0.53, 1.745, -0.38], [5.41, 1.745, 1.82], rust)
  b.box([5.112, 0.894, -0.38], [0.822, 0.894, 1.628], dark)
}, floor: 'metal' })
