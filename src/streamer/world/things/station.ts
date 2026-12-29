import { cream, cuboid, dark, gold, hex, ink, lemon, metal, oak, orange, quarter, red, sides, sky, steel, thing,
  turned, wheat, white, wine, type Brush, type Motion } from './kit'

const glow = hex(0xffdc5d)
const roof = (b: Brush) => {
  b.soft([0, 6.506, 0], [9, 0.494, 6], red, 0.227)
  b.box([0, 6.406, 0], [9.012, 0.108, 6.012], glow, 3)
  b.box([0, 5.992, 0], [8.492, 0.071, 5.491], cream)
  for (const j of sides) {
    b.box([6.79 * j, 3.017, 0], [0.47, 3.017, 0.51], white)
    b.box([6.79 * j, 0.828, 0], [0.526, 0.828, 0.567], red)
    b.box([6.79 * j, 1.668, 0], [0.527, 0.083, 0.566], gold)
    for (const i of sides) b.box([i * 3.972, 5.907, j * 3.341], [2.411, 0.062, 0.397], glow, 3)
  }
}
const distantRoof = (b: Brush) => {
  b.box([0, 6.5, 0], [9, 0.5, 6], red)
  for (const j of sides) b.box([j * 6.79, 3, 0], [0.5, 3, 0.51], cream)
}
export const canopy = thing('canopy', [18.025, 7, 12.025], roof, distantRoof, { solid: distantRoof, floor: 'metal' })

const pumpModel = (b: Brush) => {
  b.box([0, 0.076, 0], [0.639, 0.076, 0.515], steel)
  b.soft([0, 0.816, 0], [0.571, 0.706, 0.42], red, 0.078, 1)
  b.soft([0, 1.903, 0], [0.654, 0.541, 0.458], cream, 0.111)
  b.box([0, 1.317, 0], [0.617, 0.063, 0.445], wine)
  for (const j of sides) {
    const f = b.at([0, 0, 0], j < 0 ? Math.PI : 0)
    f.patch([0, 1.984, 0.46], 0.518, 0.262, ink)
    for (let i = -1; i <= 1; i++) f.patch([i * 0.284, 1.997, 0.464], 0.098, 0.161, glow, 3)
    f.patch([0, 1.568, 0.46], 0.412, 0.037, red)
    f.dot([0, 0.749, 0.424], 0.274, 0.274, white)
    f.cut([[-0.127, 0.71], [0, 0.954], [0.127, 0.71], [0.08, 0.633], [-0.052, 0.604]], 0.43, orange)
  }
  b.pipe([[0.46, 1.212, 0], [0.759, 0.297, 0], [1.073, 0.227, 0], [1.33, 0.502, 0],
    [1.243, 1.51, 0], [0.997, 1.662, 0]], 0.058, ink, 6)
  b.at([0.971, 1.684, 0], 0, 0, 0.631).box([0, 0, 0], [0.104, 0.244, 0.129], orange)
  b.pipe([[0.87, 1.806, 0], [0.783, 1.947, 0], [0.633, 1.901, 0]], 0.06, steel)
}
const distantPump = (b: Brush) => {
  b.box([0, 0.703, 0], [0.61, 0.703, 0.462], red)
  b.box([0, 1.884, 0], [0.647, 0.568, 0.466], white)
  b.patch([0, 1.94, 0.467], 0.521, 0.246, ink)
}
export const pump = thing('pump', [2.8, 2.444, 1.03], pumpModel, distantPump, { solid: distantPump, floor: 'metal' })

function sign(b: Brush, { time = 0 }: Motion) {
  b.spin([0, 0, 0], [[0, 0.51], [0.48, 0.512], [0.693, 0.174], [6.191, 0.144]], steel, 8)
  const g = b.at([0, 6.953, 0], time * 1.21)
  g.at([0, 0, 0], 0, quarter).spin([0, 0, 0], [[-0.266, 1.81], [0.266, 1.81]], red, 18)
  for (const j of sides) {
    const f = g.at([0, 0, 0], j < 0 ? Math.PI : 0)
    f.dot([0, 0, 0.27], 1.566, 1.566, glow, 18, 3)
    f.cut([[0, 1.263], [-0.658, 0.103], [-0.767, -0.433], [-0.437, -0.961],
      [0, -1.107], [0.524, -0.968], [0.803, -0.381], [0.69, 0.121]], 0.28, red)
    f.dot([-0.395, -0.441, 0.285], 0.119, 0.23, cream)
  }
  b.box([0, 3.933, 0], [1.47, 0.758, 0.228], red)
  for (const j of sides) b.patch([0, 3.933, j * 0.231], 1.307, 0.601, white)
}
const distantSign = (b: Brush) => {
  b.box([0, 3.13, 0], [0.176, 3.13, 0.167], steel)
  b.at([0, 6.95, 0], 0, quarter).spin([0, 0, 0], [[-0.24, 1.81], [0.24, 1.81]], red, 8)
}
export const gasSign = thing('gasSign', [3.62, 8.77, 3.62], sign, distantSign,
  { label: turned([0, 3.933, 0.24], 0), floor: 'metal' })

export const station = thing('station', [24, 9.002, 17], (b, m) => {
  b.box([0, 0.109, 0], [12, 0.109, 8.5], metal)
  const pad = b.at([0, 0.218, 0])
  roof(pad)
  for (const j of sides) {
    pumpModel(pad.at([j * 5.481, 0, 2.989], j < 0 ? 0 : -quarter))
    pad.at([j * 4.462, 0.008, 0], 0, -quarter).patch([0, 0, 0], 0.088, 8.013, white)
  }
  sign(pad.at([-9.88, 0, 6.412]), m)
}, b => {
  b.box([0, 0.109, 0], [12, 0.109, 8.5], metal)
  distantRoof(b.at([0, 0.218, 0]))
  distantSign(b.at([-9.88, 0.218, 6.412]))
  for (const j of sides) b.box([5.481 * j, 1.402, 2.989], [0.61, 1.184, 0.451], red)
}, { solid: b => {
  b.box([0, 0.109, 0], [12, 0.109, 8.5], metal)
  distantRoof(b.at([0, 0.218, 0]))
  for (const j of sides) b.box([5.481 * j, 1.402, 2.989], [0.61, 1.184, 0.451], red)
  b.box([-9.88, 3.284, 6.412], [0.253, 3.284, 0.253], steel)
}, floor: 'metal' })

export const kiosk = thing('kiosk', [10, 5, 7], b => {
  b.box([0, 2.265, -0.161], [4.713, 2.265, 3.309], cream)
  b.box([0, 4.643, 0], [5, 0.357, 3.5], red)
  b.box([0, 4.491, 0], [5.01, 0.078, 3.51], glow, 3)
  b.box([0, 0.462, -0.137], [4.731, 0.462, 3.319], wine)
  for (const j of sides) {
    b.box([j * 2.823, 2.328, 3.196], [1.562, 1.239, 0.073], dark)
    for (const i of sides) b.patch([j * 2.823 + i * 0.74, 2.328, 3.278], 0.681, 1.094, sky)
    b.patch([j * 2.823, 3.162, 3.283], 1.421, 0.265, lemon)
  }
  b.box([0, 1.793, 3.24], [1.028, 1.793, 0.078], red)
  b.patch([0, 2.028, 3.325], 0.811, 1.306, steel)
  b.box([0.682, 1.568, 3.334], [0.061, 0.53, 0.055], white)
  b.box([0, 3.913, 3.218], [4.604, 0.121, 0.282], red)
}, b => {
  b.box([0, 2.191, 0], [4.722, 2.191, 3.372], cream)
  b.box([0, 4.631, 0], [5, 0.369, 3.5], red)
  b.patch([0, 2.317, 3.38], 4.148, 1.133, steel)
}, { solid: cuboid(10, 5, 7, cream), floor: 'metal' })

export const loo = thing('loo', [3, 4, 4.1], (b, { open = 0 }) => {
  b.box([0, 1.893, -1.761], [1.367, 1.893, 0.095], oak)
  b.box([0, 0.062, 0], [1.34, 0.062, 1.823], dark)
  for (const j of sides) {
    b.box([j * 1.278, 1.891, 0], [0.105, 1.891, 1.846], wheat)
    b.box([j * 1.195, 1.891, 1.81], [0.197, 1.891, 0.09], oak)
  }
  b.box([0, 3.84, 0], [1.5, 0.16, 2], red)
  b.box([0, 3.496, 1.81], [1.331, 0.192, 0.09], oak)
  const door = b.at([-1, 0, 1.867], -1.631 * open).at([1, 0, 0])
  door.box([0, 1.706, 0], [0.987, 1.558, 0.064], wheat)
  for (let i = -2; i <= 2; i++) door.patch([0.374 * i, 1.705, 0.067], 0.013, 1.552, oak)
  for (const j of sides) door.box([0, 1.711 + j * 1.322, 0.076], [0.984, 0.089, 0.057], oak)
  door.cut([[0, 2.016], [-0.478, 2.479], [-0.478, 2.743], [-0.323, 2.874], [-0.125, 2.847],
    [0, 2.713], [0.141, 2.845], [0.331, 2.866], [0.489, 2.695], [0.453, 2.438]], 0.071, wine)
  door.ball([0.796, 1.592, 0.089], [0.109, 0.114, 0.105], gold, 7, 3, 1)
}, b => {
  b.box([0, 1.904, 0], [1.368, 1.904, 1.846], wheat)
  b.box([0, 3.84, 0], [1.5, 0.16, 2], red)
  b.patch([0, 1.64, 1.852], 0.98, 1.64, oak)
}, { label: turned([0, 1.31, 1.953], 0), solid: true, floor: 'wood' })
