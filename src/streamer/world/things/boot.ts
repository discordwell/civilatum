import { mattress as bed, suitcase as caseModel, tent as pitched } from '../../roll/props/family'
import { blue, cream, cuboid, dark, gold, hex, honey, ink, lemon, metal, oak, orange, paper, pink, quarter, red,
  sides, sky, steel, teal, thing, turned, wheat, white, wine } from './kit'

export const toolbox = thing('toolbox', [1.82, 0.8, 0.91], b => {
  b.soft([0, 0.278, 0], [0.91, 0.278, 0.41], blue, 0.072)
  b.soft([0, 0.652, 0], [0.9, 0.148, 0.408], hex(0x359cff), 0.095, 1)
  b.box([0, 0.49, 0], [0.907, 0.028, 0.411], dark)
  for (const j of sides) {
    const f = b.at([0, 0, 0], j < 0 ? Math.PI : 0)
    for (const i of sides) {
      f.box([0.57 * i, 0.475, 0.41], [0.092, 0.15, 0.022], steel)
      f.box([0.57 * i, 0.485, 0.437], [0.078, 0.1, 0.014], metal, 1)
      f.patch([0.57 * i, 0.43, 0.454], 0.051, 0.018, white)
    }
    f.patch([0, 0.245, 0.412], 0.222, 0.085, gold)
    f.patch([0, 0.245, 0.414], 0.14, 0.026, ink)
  }
  // Recessed folding handle. The next thing sits flush.
  const top = b.at([0, 0.8, 0], 0, -quarter)
  top.patch([0, 0, 0.001], 0.43, 0.19, steel)
  for (const j of sides) top.patch([0.32 * j, 0, 0.003], 0.037, 0.126, metal)
  top.patch([0, -0.094, 0.005], 0.347, 0.041, ink)
}, b => {
  b.box([0, 0.4, 0], [0.91, 0.4, 0.41], blue)
  for (const j of sides) b.patch([0.54 * j, 0.47, 0.42], 0.1, 0.16, white)
}, { floor: 'metal', solid: cuboid(1.82, 0.8, 0.83, blue) })

export const tape = thing('tape', [0.966, 0.4, 0.82], b => {
  b.spin([-0.035, 0, 0], [[0, 0.41], [0.378, 0.41], [0.4, 0.393], [0.4, 0.23, wheat],
    [0.39, 0.202, oak], [0, 0.202]], metal, 16, 0, 'loop')
  const tail = b.at([0.26, 0.2, 0.252], -0.51)
  tail.box([0, 0, 0], [0.194, 0.199, 0.018], hex(0xc5d4e1))
  tail.box([0.195, 0, 0], [0.046, 0.2, 0.021], gold)
}, b => b.spin([0, 0, 0], [[0, 0.41], [0.4, 0.41], [0.4, 0.2]], metal, 6, 0, 'none'))

export const water = thing('water', [1.48, 0.9, 0.52], b => {
  for (const i of [-1, 0, 1]) {
    const x = i * 0.49
    b.spin([x, 0, 0], [[0, 0.19], [0.07, 0.236], [0.61, 0.236], [0.747, 0.116],
      [0.79, 0.116, blue], [0.9, 0.124, blue]], sky, 8, 1)
    b.spin([x, 0, 0], [[0.17, 0.241], [0.45, 0.241, paper], [0.51, 0.241]], blue, 8, 0, 'none')
    b.dot([x, 0.32, 0.244], 0.075, 0.084, paper, 7)
    b.cut([[x - 0.068, 0.348], [x, 0.455], [x + 0.068, 0.348]], 0.245, paper)
  }
}, b => {
  b.box([0, 0.364, 0], [0.72, 0.364, 0.239], sky)
  b.patch([0, 0.314, 0.242], 0.72, 0.16, blue)
  for (const x of [-0.49, 0, 0.49]) b.patch([x, 0.81, 0], 0.12, 0.09, blue)
})

export const snacks = thing('snacks', [1.22, 1.1, 0.7], b => {
  // Two giant bags of crisps, crimped shut.
  for (const j of sides) {
    const f = b.at([j * 0.279, 0, j * 0.061], j * 0.1)
    const c = j < 0 ? red : hex(0x8a47c6)
    f.soft([0, 0.544, 0], [0.299, 0.466, 0.219], c, 0.14, 1)
    for (const k of sides) {
      f.box([0, 0.55 + k * 0.485, 0], [0.31, 0.065, 0.055], c)
      f.patch([0, 0.55 + k * 0.474, 0.057], 0.31, 0.02, gold)
    }
    f.dot([0, 0.569, 0.222], 0.226, 0.231, white, 12)
    f.dot([0, 0.569, 0.225], 0.201, 0.197, orange)
    for (const i of sides) f.at([i * 0.064, 0.562, 0.23 + i * 0.002], 0, 0, i * 0.56)
      .dot([0, 0, 0], 0.082, 0.147, i < 0 ? gold : lemon)
    f.patch([0, 0.261, 0.221], 0.112, 0.021, white)
  }
}, b => {
  for (const j of sides) b.box([0.3 * j, 0.55, 0], [0.295, 0.55, 0.24], j > 0 ? red : dark)
})

export const dogCrate = thing('dogCrate', [1.68, 1.5, 1.9], b => {
  b.soft([0, 0.73, 0], [0.82, 0.73, 0.85], cream, 0.21)
  b.soft([0, 0.332, 0], [0.84, 0.332, 0.866], red, 0.105)
  b.box([0, 0.659, 0], [0.84, 0.044, 0.875], wine)
  b.soft([0, 0.72, 0.852], [0.592, 0.537, 0.041], ink, 0.05)
  for (let i = -2; i <= 2; i++) b.box([i * 0.215, 0.72, 0.893], [0.021, 0.526, 0.016], metal)
  b.box([0, 0.73, 0.912], [0.59, 0.028, 0.018], steel)
  b.box([0.55, 0.73, 0.927], [0.083, 0.104, 0.023], gold)
  for (const j of sides) {
    const f = b.at([0, 0, 0], j * quarter)
    for (let i = -2; i <= 2; i++) f.patch([i * 0.256, 1, 0.825], 0.064, 0.16, dark)
  }
  b.box([0, 1.478, 0], [0.314, 0.022, 0.116], steel)
}, b => {
  b.box([0, 0.75, 0], [0.84, 0.75, 0.875], cream)
  b.patch([0, 0.72, 0.88], 0.58, 0.535, dark)
  for (const x of [-0.2, 0.2]) b.patch([x, 0.72, 0.89], 0.045, 0.53, metal)
}, { solid: cuboid(1.68, 1.5, 1.75, cream) })

export const tv = thing('tv', [2.55, 1.7, 1.34], b => {
  b.soft([0, 0.89, -0.07], [1.245, 0.81, 0.59], oak, 0.15)
  b.soft([0, 0.87, 0.51], [1.275, 0.761, 0.11], dark, 0.103)
  b.soft([-0.226, 0.873, 0.607], [0.922, 0.634, 0.051], ink, 0.064)
  const screen = b.at([-0.23, 0.892, 0.66])
  const colours = [white, lemon, sky, hex(0x6dee79), pink, red, blue]
  colours.forEach((c, i) => {
    screen.patch([(i - 3) * 0.234, 0.1, 0], 0.117, 0.434, c, 3)
    screen.patch([(i - 3) * 0.234, -0.38, 0], 0.117, 0.046, i % 2 ? ink : colours[6 - i], 3)
  })
  screen.patch([-0.446, -0.48, 0], 0.16, 0.054, paper, 3)
  screen.patch([-0.186, -0.48, 0], 0.1, 0.054, violetBlue, 3)
  for (const j of sides) {
    b.box([0.865 * j, 0.055, -0.09], [0.17, 0.055, 0.45], ink)
    const g = b.at([0.931, 1.097 + j * 0.183, 0.618], 0, 0, j * 0.601)
    g.at([0, 0, 0], 0, quarter).spin([0, 0, 0], [[0, 0.137], [0.055, 0.135]], metal, 9, 1, 'top')
    g.patch([0, 0.048, 0.056], 0.021, 0.084, ink)
  }
  for (let i = 0; i < 5; i++) b.patch([0.931, 0.316 + i * 0.071, 0.625], 0.143, 0.021, ink)
  b.dot([1.067, 0.721, 0.625], 0.043, 0.043, lemon, 8, 3)
}, b => {
  b.box([0, 0.85, 0], [1.26, 0.85, 0.655], dark)
  for (let i = 0; i < 4; i++) b.patch([-0.85 + i * 0.45, 0.89, 0.66], 0.225, 0.576, [lemon, sky, pink, blue][i], 3)
}, { label: turned([0, 0.87, -0.666], Math.PI), solid: cuboid(2.55, 1.7, 1.34, oak) })
const violetBlue = hex(0x5540a4)

export const lamp = thing('lamp', [1.06, 2.6, 1.06], b => {
  b.spin([0, 0, 0], [[0, 0.41], [0.075, 0.41, honey], [0.16, 0.31], [0.21, 0.095]], oak, 12, 1)
  b.spin([0, 0, 0], [[0.2, 0.059], [1.671, 0.048], [1.75, 0.153], [1.99, 0.112]], honey, 7)
  b.spin([0, 0, 0], [[1.75, 0.53, orange], [1.821, 0.512, hex(0xffdf61)], [2.456, 0.35, orange],
    [2.52, 0.337]], lemon, 16, 3)
  b.ball([0, 1.774, 0], [0.204, 0.182, 0.204], paper, 8, 3, 3)
  b.pipe([[0.32, 1.76, 0], [0.32, 1.296, 0]], 0.015, oak, 4)
  b.ball([0.32, 1.29, 0], [0.066, 0.087, 0.066], red)
  b.ball([0, 2.521, 0], [0.074, 0.079, 0.074], honey)
}, b => {
  b.spin([0, 0, 0], [[1.75, 0.53], [2.6, 0.337]], lemon, 6, 3)
  b.box([0, 0.875, 0], [0.068, 0.875, 0.068], oak)
})

export const gasCan = thing('gasCan', [0.86, 0.9, 0.43], b => {
  b.soft([0, 0.331, 0], [0.364, 0.331, 0.189], red, 0.065, 1)
  b.pipe([[-0.105, 0.64, 0], [-0.069, 0.827, 0], [0.234, 0.827, 0], [0.304, 0.64, 0]], 0.061, red, 7)
  const cap = b.at([-0.257, 0.64, 0], 0, 0, 0.35)
  cap.spin([0, 0, 0], [[0, 0.088], [0.063, 0.088], [0.069, 0.126, ink], [0.155, 0.126, ink]], gold, 10)
  for (const i of sides) {
    const f = b.at([0, 0.333, i * 0.192], i === 1 ? 0 : Math.PI)
    for (const j of sides) f.at([0, 0, 0], 0, 0, j * 0.699).box([0, 0, 0], [0.303, 0.035, 0.017], wine)
    f.dot([0, 0, 0.023], 0.105, 0.105, gold)
  }
}, b => {
  b.box([0, 0.331, 0], [0.36, 0.331, 0.19], red)
  b.box([0.104, 0.77, 0], [0.214, 0.11, 0.08], wine)
})

// On the roof the tent travels rolled up in its own flysheet.
export const tentRoll = thing('tentRoll', [2.412, 0.8, 0.862], b => {
  const roll = b.at([0, 0.4, 0], 0, 0, -quarter)
  roll.spin([0, 0, 0], [[-1.19, 0.327], [-1.09, 0.383], [1.09, 0.383], [1.19, 0.327]], orange, 12)
  for (const j of sides) {
    roll.spin([0, 0.686 * j, 0], [[-0.073, 0.4], [0.073, 0.4]], teal, 12, 0, 'none')
    b.box([0.686 * j, 0.453, 0.397], [0.097, 0.088, 0.031], gold)
    b.patch([0.686 * j, 0.453, 0.431], 0.068, 0.031, ink)
    const end = b.at([1.19 * j, 0.4, 0], j * quarter)
    for (let i = 0; i < 4; i++) end.dot([0, 0, 0.004 * (i + 1)], 0.302 - i * 0.072, 0.302 - i * 0.072,
      i % 2 ? gold : oak, 12)
  }
}, b => b.at([0, 0.4, 0], 0, 0, -quarter).spin([0, 0, 0], [[-1.19, 0.4], [1.19, 0.4]], orange, 8))

// The three pieces of luggage already in the climb.
export const suitcase = thing('suitcase', [1.78, 1.375, 0.836],
  b => caseModel(b.s, b.at([0, 0.013, 0]).f),
  cuboid(1.78, 1.1, 0.76, red), { solid: cuboid(1.78, 1.1, 0.76, red) })
export const mattress = thing('mattress', [4.83, 1.11, 2.924], b => bed(b.s, b.f),
  cuboid(4.22, 1.08, 2.82, cream), { floor: 'cloth', solid: cuboid(4.22, 1.08, 2.82, cream) })
export const tent = thing('tent', [3.82, 2.683, 3.88], b => {
  pitched(b.s, b.at([0, 0.036, 0]).f)
  for (const j of sides) b.box([1.841 * j, 0.065, 1.628], [0.059, 0.065, 0.103], ink)
},
  b => b.cut([[-1.87, 0], [0, 2.31], [1.87, 0]], 0, gold, 3.26, orange), { floor: 'cloth' })
