import { deckChair as sling } from '../../roll/props/family'
import { blue, cream, cuboid, dark, gold, green, hex, ink, lemon, metal, oak, orange, peach, pink, quarter, red,
  sides, sky, steel, tau, teal, thing, tyreBlack, wheat, white, wine, type Brush } from './kit'

function face(b: Brush, lady: boolean) {
  b.ball([0, 0, 0], [0.338, 0.353, 0.345], peach, 9, 4)
  for (const j of sides) {
    b.dot([0.143 * j, 0.022, 0.321], 0.041, 0.059, ink, 7)
    b.ball([j * 0.305, -0.016, -0.032], [0.064, 0.094, 0.071], peach, 5)
    if (lady) {
      b.ball([j * 0.209, 0.233, -0.046], [0.224, 0.201, 0.24], white, 6)
      b.dot([0.209 * j, -0.096, 0.27], 0.065, 0.038, pink, 6)
    } else b.ball([j * 0.091, -0.131, 0.301], [0.127, 0.072, 0.086], dark, 6)
  }
  b.ball([0, -0.063, 0.352], [0.097, 0.086, 0.083], hex(0xff805c))
  if (lady) {
    b.ball([0, 0.438, -0.108], [0.201, 0.192, 0.183], white)
    b.dot([0, -0.185, 0.288], 0.064, 0.026, red, 6)
  }
}

function wheel(b: Brush, r: number) {
  b.at([0, 0, 0], 0, quarter).spin([0, 0, 0], [[-0.34 * r, r], [0.34 * r, r]], tyreBlack, 10)
  b.dot([0, 0, 0.352 * r], r * 0.605, r * 0.605, cream)
  b.dot([0, 0, 0.36 * r], r * 0.232, r * 0.232, steel, 6)
}

// The knees are walking. Everything above the belt takes no notice.
export const hobbs = thing('hobbs', [3.46, 2.47, 1.26], (b, { time = 0 }) => {
  const walk = Math.sin(time * tau)
  const man = b.at([-1.048, 0, 0])
  man.ball([0, 1.127, 0], [0.405, 0.551, 0.422], lemon, 9, 5)
  man.spin([0, 0, 0], [[0.53, 0.299], [0.847, 0.415, ink], [0.926, 0.427]], blue, 10)
  const head = man.at([0.132, 1.867 + walk * walk * 0.025, 0], quarter - 0.32, 0.141)
  face(head, false)
  head.spin([0, 0, 0], [[0.154, 0.377], [0.308, 0.374], [0.457, 0.266], [0.507, 0.101]], green, 10)
  head.soft([0, 0.209, 0.334], [0.332, 0.031, 0.197], green)
  for (const j of sides) {
    head.ball([0.349 * j, 0.023, 0], [0.104, 0.166, 0.161], red)
    const k = j * walk, x = 0.304 * k, y = 0.124 + Math.max(0, -j * Math.cos(time * tau)) * 0.146
    man.pipe([[0, 0.652, 0.203 * j], [0.137 + x * 0.6, 0.412, 0.195 * j], [x, y, 0.197 * j]],
      0.109, peach, 6, 0, false)
    man.ball([x + 0.049, y, 0.197 * j], [0.239, 0.124, 0.142], ink, 6, 4)
    man.pipe([[0.049, 1.418, 0.319 * j], [0.298, 1.129, 0.427 * j], [0.68, 1.199, 0.32 * j]],
      0.089, peach, 6, 0, false)
    man.ball([0.68, 1.199, 0.32 * j], [0.112, 0.118, 0.13], peach, 5)
    b.pipe([[-0.378, 1.199, j * 0.381], [0.487, 0.307, j * 0.381]], 0.037, metal)
    for (const i of sides) wheel(b.at([0.889 + i * 0.51, 0.184, 0.551 * j], j < 0 ? Math.PI : 0), 0.184)
  }
  b.box([-0.379, 1.199, 0], [0.052, 0.052, 0.451], ink)
  b.soft([0.88, 0.269, 0], [0.793, 0.156, 0.488], red, 0.108, 1)
  b.soft([0.81, 0.535, 0], [0.352, 0.171, 0.366], steel, 0.085)
  b.spin([0.81, 0.701, 0], [[0, 0.301], [0.084, 0.301]], ink, 8)
  for (let i = 0; i < 4; i++) b.patch([0.623 + i * 0.128, 0.536, 0.368], 0.031, 0.071, ink)
}, b => {
  b.box([-1.054, 0.811, 0], [0.269, 0.811, 0.286], blue)
  b.ball([-0.998, 1.201, 0], [0.46, 0.534, 0.46], lemon)
  b.ball([-0.901, 1.911, 0], [0.435, 0.473, 0.422], peach)
  b.box([-0.881, 2.233, 0], [0.429, 0.114, 0.369], green)
  b.box([0.868, 0.253, 0], [0.789, 0.253, 0.51], red)
  b.at([0, 0.81, 0], 0, 0, -0.624).box([0, 0, 0], [0.688, 0.054, 0.04], steel)
}, { side: true })

export const caravan = thing('caravan', [5, 3, 2.4], b => {
  b.soft([0, 1.601, 0], [2.496, 1.277, 1.155], cream, 0.489)
  b.soft([0, 0.751, 0], [2.497, 0.404, 1.158], orange, 0.32)
  b.soft([-0.57, 2.858, 0], [0.66, 0.142, 0.621], white)
  for (const j of sides) {
    const f = b.at([0, 0, 0], j < 0 ? Math.PI : 0)
    f.patch([0, 1.273, 1.157], 2.012, 0.055, red)
    wheel(f.at([-0.582 * j, 0.384, 1.05]), 0.404)
    const door = f.at([1.269 * j, 1.411, 1.166])
    door.patch([0, 0, 0], 0.519, 0.949, wine)
    door.patch([0, 0, 0.006], 0.471, 0.907, white)
    door.dot([0, 0.458, 0.011], 0.318, 0.318, dark, 12)
    door.dot([0, 0.458, 0.017], 0.253, 0.253, sky)
    door.patch([0.3, -0.099, 0.024], 0.087, 0.065, ink)
    const pane = f.at([-0.707 * j, 1.906, 1.166])
    pane.patch([0, 0, 0], 1.058, 0.492, wine)
    pane.patch([0, 0, 0.005], 0.98, 0.423, steel)
    for (const k of sides) {
      pane.cut([[0.98 * k, -0.423], [0.98 * k, 0.423], [0.204 * k, 0.423], [0.826 * k, -0.187],
        [0.643 * k, -0.423]], 0.009, red)
      pane.patch([k * 0.894, -0.182, 0.014], 0.103, 0.045, lemon)
    }
    pane.patch([0, 0, 0.016], 0.042, 0.422, cream)
    const end = b.at([j * 2.499, 1.825, 0], j * quarter)
    end.patch([0, 0, 0], 0.654, 0.469, dark)
    end.patch([0, 0, 0.005], 0.588, 0.409, sky)
  }
}, b => {
  b.box([0, 1.625, 0], [2.461, 1.208, 1.16], cream)
  b.box([0, 0.731, 0], [2.473, 0.326, 1.18], orange)
  for (const j of sides) {
    const f = b.at([0, 0, 0], j < 0 ? Math.PI : 0)
    f.dot([-0.582 * j, 0.404, 1.193], 0.41, 0.41, ink, 7)
    f.patch([-0.707 * j, 1.906, 1.171], 1.058, 0.492, dark)
  }
}, { side: true, solid: cuboid(5, 2.9, 2.4, cream), floor: 'metal' })

const chairFar = (b: Brush) => {
  b.at([-0.546, 1.492, 0], 0, 0, 0.478).box([0, 0, 0], [0.07, 0.797, 0.661], blue)
  b.box([0.26, 0.89, 0], [0.647, 0.082, 0.656], white)
}
export const deckChair = thing('deckChair', [2.03, 2.25, 1.47], b => sling(b.s, b.at([0, 0.029, 0]).f), chairFar,
  { side: true, floor: 'cloth' })

function holiday(lady: boolean) {
  const colour = lady ? pink : blue
  return thing(lady ? 'mrsHenderson' : 'mrHenderson', [2.57, lady ? 2.58 : 2.34, 1.603], (b, { wave = 0 }) => {
    const chair = b.at([-0.242, 0.029, 0])
    sling(b.s, chair.f, lady ? 1 : 0)
    const g = chair.at([0.098, 0.916, 0], quarter - 0.098, -0.25)
    g.ball([0, 0.369, 0], [0.455, 0.526, 0.362], colour, 8, 4)
    const head = g.at([0, 1.014, 0.086], 0, 0.187)
    face(head, lady)
    if (!lady) head.spin([0, 0, 0], [[0.159, 0.476], [0.218, 0.466], [0.221, 0.298], [0.367, 0.249]], wheat, 10)
    for (const k of sides) {
      const knee = 0.274 * k
      chair.pipe([[0.16, 1.053, knee], [0.922, 1.201, knee], [1.233, 0.394, knee]], 0.143, peach, 7)
      chair.ball([1.298, 0.345, knee], [0.231, 0.139, 0.172], wine)
      const x = k * (0.527 + wave * 0.18), y = 0.37 + wave * 0.802
      g.pipe([[0.354 * k, 0.61, 0], [k * 0.585, 0.298, 0.238], [x, y, 0.554]], 0.096, peach, 6)
      g.ball([x, y, 0.554], [0.146, 0.159, 0.121], peach)
      if (k > 0) g.at([x - 0.143, y - 0.081, 0.706], 0, 0.25)
        .spin([0, 0, 0], [[0, 0.111], [0.231, 0.155], [0.234, 0.122, oak]], white, 9)
    }
  }, b => {
    chairFar(b)
    b.ball([0, 1.372, 0], [0.49, 0.552, 0.486], colour)
    b.ball([-0.312, 1.98, 0], [0.368, 0.359, 0.371], peach)
    for (const j of sides) b.box([0.916, 0.772, j * 0.31], [0.14, 0.384, 0.135], peach)
  }, { side: true })
}
export const mrHenderson = holiday(false)
export const mrsHenderson = holiday(true)

function bird(b: Brush, flap: number, sleep: number) {
  const grey = hex(0x9391b0)
  for (const j of sides) b.box([0.089, 0.052, j * 0.102], [0.099, 0.052, 0.041], orange)
  b.at([-0.332, 0.266, 0], 0, 0, -0.211).box([0, 0, 0], [0.234, 0.047, 0.142], dark)
  b.ball([0, 0.348, 0], [0.405, 0.325, 0.308], grey, 8, 4)
  b.ball([0.194, 0.577, 0], [0.218, 0.208, 0.204], teal)
  b.ball([0.182, 0.746, 0], [0.221, 0.219, 0.219], steel, 8, 4)
  b.cut([[0.373, 0.795], [0.563, 0.69], [0.332, 0.673]], 0, gold, 0.117)
  for (const j of sides) {
    const g = b.at([0.263, 0.779, j * 0.181], j === 1 ? 0.378 : Math.PI - 0.378)
    if (sleep) g.patch([0, 0, 0.024], 0.065, 0.012, ink)
    else {
      g.dot([0, 0, 0.01], 0.077, 0.077, gold, 9)
      g.dot([0, 0, 0.015], 0.046, 0.046, ink, 8)
      g.dot([0.015, 0.022, 0.019], 0.014, 0.014, white, 5)
    }
    const wing = b.at([-0.108, 0.464, j * 0.183], 0, -j * 2.45 * flap, 0.241)
    wing.ball([0, -0.118, j * 0.072], [0.321, 0.177, 0.09], steel, 7)
    for (const x of [-0.159, -0.064]) wing.at([x, -0.125, j * 0.161], 0, 0, -0.422)
      .patch([0, 0, 0], 0.026, 0.071, dark)
  }
}
const little = (b: Brush) => {
  b.ball([0, 0.387, 0], [0.447, 0.371, 0.318], metal, 5)
  b.ball([0.164, 0.75, 0], [0.223, 0.226, 0.213], steel, 5)
}
export const pigeon = thing('pigeon', [1.172, 0.966, 0.7], (b, { flap = 0, sleep = 0 }) => bird(b, flap, sleep),
  little, { side: true })
export const pigeons = thing('pigeons', [5.6, 1.163, 1.17], (b, { time = 0 }) => {
  b.pipe([[-2.78, 0.197, 0], [0, 0.035, 0], [2.78, 0.197, 0]], 0.043, ink)
  for (const j of [-1, 0, 1]) bird(b.at([1.473 * j, 0.071 + 0.083 * Math.abs(j), 0],
    j === 1 ? -2.416 : -0.58 + j * 0.311 + Math.sin(time * 3) * 0.207), 0, j === 0 ? 1 : 0)
}, b => {
  b.box([0, 0.047, 0], [2.78, 0.047, 0.047], ink)
  for (const j of [-1, 0, 1]) little(b.at([1.47 * j, 0.079, 0]))
}, { side: true })
