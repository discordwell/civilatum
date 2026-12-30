import { add, clamp, cross, dice, mix3, sub, unit } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { atIn, gold, hex, orange, paper, pink, red, sides, tau, thing, tri, white, type Brush, type RGB, type V3 }
  from './kit'

const bark = hex(0x995533), lime = hex(0xbddd41), leaf = hex(0x65be3d), fern = hex(0x199957)
const pine = hex(0x138761), mint = hex(0x52cf76), deep = hex(0x176454)

// Change paint up the crown as well as around the individual lobes, keeping the soft normals.
function crown(b: Brush, xyz: V3, r: V3, c: RGB, n = 10, rows = 5, low = deep) {
  const s = b.s, start = s.n, center = atIn(b.f, xyz)
  b.ball(xyz, r, c, n, rows, STUFF.leaves)
  for (let i = start; i < s.n; i += 10) {
    let y = 0
    for (let j = 0; j < 3; j++) y += (s.data[i + j] - center[j]) * b.f.y[j]
    const amount = clamp((y / r[1] + 0.99) * 0.68)
    for (let j = 0; j < 3; j++) s.data[i + 6 + j] = low[j] + (c[j] - low[j]) * amount
  }
}
// The round trees nearby. The same point must move the same distance on both sides of a triangle.
function bough(b: Brush, xyz: V3, r: V3, c: RGB, n = 10, rows = 5, low = deep) {
  const s = b.s, start = s.n, centre = atIn(b.f, xyz)
  crown(b, xyz, r, c, n * 2, rows + 1, low)
  for (let i = start; i < s.n; i += 10) {
    const [x, y, z] = [s.data[i], s.data[i + 1], s.data[i + 2]]
    const out = 0.038 * Math.sin(x * 4.7 + y * 3.2) * Math.cos(z * 3.1) + 0.022 * Math.sin(y * 7.3 - z * 5.1)
    for (let j = 0; j < 3; j++) s.data[i + j] += (s.data[i + j] - centre[j]) * out
  }
  // Clumps stick out past the coats of individual leaves.
  for (let j = 0; j < 3; j++) {
    const a = j * 2.4 + xyz[1] * 5
    const y = dice(a) * 1.2 - 0.48, h = Math.sqrt(1 - y * y)
    const size = (0.21 + 0.08 * dice(a + 8)) * r[0]
    const o = atIn(b.f, [xyz[0] + r[0] * h * Math.cos(a), xyz[1] + r[1] * y, xyz[2] + r[2] * h * Math.sin(a)])
    // A low spray tangent to the crown, buried at its edges.
    const n = unit(sub(o, centre)), u = unit(cross(n, b.f.y)), v = cross(n, u)
    const colour = mix3(low, c, clamp(0.77 + y * 0.6))
    const point = (j: number, outer: boolean) => {
      const t = j * tau / 7
      const d = add(add([0, 0, 0], u, Math.sin(t)), v, Math.cos(t))
      return {
        p: add(add(o, n, size * (outer ? -0.44 : 0.22)), d, size * (outer ? 1 : 0.58)),
        n: unit(add(n, d, outer ? 1 : 0.5)),
      }
    }
    const tip = { p: add(o, n, size * 0.34), n }
    s.room(63)
    for (let i = 0; i < 7; i++) {
      const a = point(i, true), b = point(i + 1, true), p = point(i, false), q = point(i + 1, false)
      for (const v of [a, p, b, b, p, q, q, p, tip]) s.corner(...v.p, ...v.n, colour, STUFF.leaves)
    }
  }
}
const trunk = (b: Brush) => b.spin([0, 0, 0], [[0, 0.583], [0.557, 0.364], [3.94, 0.247]], bark, 8)
const stem = (b: Brush) => b.spin([0, 0, 0], [[0, 0.41], [3.76, 0.246]], bark, 5)
const tree = { solid: trunk, floor: 'wood' } as const

export const oakTree = thing('oakTree', [6.58, 7.86, 5.7], b => {
  trunk(b)
  for (const j of sides) {
    b.pipe([[0, 1.671, 0], [j * 1.252, 2.671, 0.162], [j * 1.535, 4.02, 0.147]], 0.205, bark, 7, 0, false)
    bough(b, [1.619 * j, 4.092 + j * 0.311, 0.173], [1.644, 1.6, 1.802], j > 0 ? leaf : mint, 11)
  }
  bough(b, [0.018, 4.295, -1.099], [1.88, 1.769, 1.681], leaf, 11)
  bough(b, [0.254, 4.489, 1.36], [1.7, 1.427, 1.465], leaf, 11)
  bough(b, [-0.294, 5.474, 0.083], [2.281, 2.158, 2.203], lime, 13, 7, fern)
  bough(b, [-0.787, 6.743, -0.244], [1.382, 1.117, 1.218], lime)
}, b => {
  stem(b)
  crown(b, [0, 4.496, 0], [3.28, 2.309, 2.76], leaf, 7, 4)
  crown(b, [-0.43, 6.114, 0], [2.031, 1.742, 2.029], lime, 6, 3, fern)
}, tree)

export const fir = thing('fir', [5.38, 8.64, 5.38], b => {
  trunk(b)
  for (let i = 0; i < 3; i++) {
    const r = 2.67 - i * 0.582
    b.spin([0, 1.467 + 1.958 * i, 0], [[0, 0.434, deep], [0.114, r * 0.94], [0.336, r],
      [0.695, r * 0.926], [3.112, 0.253], [3.257, 0.067]], [pine, fern, mint][i], 11, STUFF.leaves)
  }
}, b => {
  stem(b)
  for (const i of [0, 1]) b.spin([0, 1.493 + i * 3.021, 0], [[0, 2.68 - i * 0.928],
    [4.11, 0.059]], i ? mint : pine, 7)
}, { ...tree, needles: true })

export const poplar = thing('poplar', [3.76, 9.43, 3.62], b => {
  trunk(b)
  const apple = hex(0xcddb35), shade = hex(0x619835)
  bough(b, [-0.12, 4.436, 0], [1.715, 2.774, 1.742], apple, 12, 7, shade)
  bough(b, [0.231, 6.189, 0], [1.635, 2.297, 1.513], apple, 12, 6, shade)
  bough(b, [0.016, 7.631, 0.038], [1.273, 1.79, 1.168], hex(0xf4df45), 12, 6, apple)
}, b => {
  stem(b)
  crown(b, [0, 5.558, 0], [1.876, 3.861, 1.775], hex(0xe4db37), 7, 5, fern)
}, tree)

export const bush = thing('bush', [3.6, 1.984, 2.43], b => {
  for (const j of sides) crown(b, [0.988 * j, 0.654, 0.16], [0.815, 0.654, 0.869], j > 0 ? leaf : fern, 9, 4)
  crown(b, [0, 0.992, -0.041], [1.172, 0.992, 1.12], lime, 12, 6)
  crown(b, [-0.344, 0.553, 0.728], [0.728, 0.553, 0.494], mint, 8, 4)
}, b => crown(b, [0, 0.969, 0], [1.793, 0.97, 1.187], leaf, 7, 4))

export const berryBush = thing('berryBush', [2.749, 2.38, 2.51], b => {
  crown(b, [0, 1.042, -0.126], [1.374, 1.042, 1.09], fern, 10, 6)
  crown(b, [0.258, 1.561, 0.036], [0.914, 0.813, 0.906], mint, 9, 4)
  crown(b, [-0.292, 0.738, 0.491], [0.986, 0.738, 0.751], leaf, 9, 4)
  for (const [x, y, z] of [[0.42, 1.873, 0.837], [0.696, 1.759, 0.786], [-0.698, 1.221, 0.917],
    [-0.426, 1.119, 1.102], [-1.239, 1.212, 0.336], [1.091, 0.954, 0.476], [0.018, 1.87, -0.786],
    [0.23, 1.765, -0.872]]) b.ball([x, y, z], [0.157, 0.143, 0.149], red, 5)
}, b => crown(b, [0, 1.184, 0], [1.364, 1.184, 1.255], mint, 7, 4))

/** Three of them, each where its stem stands and with the way it leans: from near and from afar the same three. */
const HEADS = [pink, paper, gold]
const stalks = (b: Brush, draw: (stem: Brush, head: Brush, h: number, i: number) => void) => {
  for (let i = -1; i <= 1; i++) {
    const h = 1.013 - 0.38 * Math.abs(i) + i * 0.081
    const g = b.at([i * 0.529, 0, -0.25 + 0.346 * Math.abs(i)], -0.375 * i, 0, -i * 0.149)
    draw(g, g.at([0, h, 0], 0, -0.542), h, i)
  }
}
export const flowers = thing('flowers', [1.89, 1.315, 1.01], b => stalks(b, (g, f, h, i) => {
  g.box([0, h / 2, 0], [0.029, h / 2, 0.029], deep)
  for (let k = 0; k < 5; k++) f.at([0, 0, 0], 0, 0, k * tau / 5).dot([0, 0.174, 0], 0.105, 0.149, HEADS[i + 1], 9)
  f.ball([0, 0, 0.024], [0.122, 0.122, 0.089], i === 1 ? orange : gold)
  for (const j of sides) g.at([0, 0.173, 0], j * 0.46, 0, j * 0.738).ball([0, 0.166, 0], [0.087, 0.238, 0.06], leaf, 5)
}), b => stalks(b, (g, f, h, i) => {
  // Two triangles a petal, and the yellow in the middle: a flower also in forty pixels.
  g.patch([0, h * 0.47, -0.02], 0.036, h * 0.47, deep)
  const face = (r: number, turn: number, z: number): V3 => atIn(f.f, [Math.sin(turn) * r, Math.cos(turn) * r, z])
  for (let k = 0; k < 5; k++) {
    const t = -k * tau / 5
    tri(g.s, f.f.o, face(0.33, t, 0), face(0.235, t - 0.46, 0), f.f.z, HEADS[i + 1])
    tri(g.s, f.f.o, face(0.235, t + 0.46, 0), face(0.33, t, 0), f.f.z, HEADS[i + 1])
  }
  f.dot([0, 0, 0.05], 0.115, 0.115, i === 1 ? orange : gold, 6)
  for (const j of sides) tri(g.s, atIn(g.f, [0, 0.12, 0]), atIn(g.f, [j * 0.3, 0.42, 0.02]), atIn(g.f, [j * 0.05, 0.36, 0]), g.f.z, leaf)
}), { plain: 13 })

export const cloud = thing('cloud', [8.4, 2.77, 4.8], b => {
  const low = hex(0x9cbeef)
  crown(b, [0, 0.758, 0], [3.574, 0.758, 2.4], white, 13, 6, low)
  for (const j of sides) {
    crown(b, [2.695 * j, 1.075, -0.076], [1.499, 1.051, 1.62], paper, 11, 5, low)
    crown(b, [0.794 * j, 1.025, 1.117 * j], [1.924, 0.96, 1.226], paper, 11, 5, low)
  }
  crown(b, [-0.619, 1.537, -0.169], [2.243, 1.233, 2.039], paper, 12, 6, low)
}, b => {
  crown(b, [0, 1.08, 0], [4.18, 1.071, 2.401], white, 8, 4, hex(0x9cbeef))
  b.ball([-0.665, 1.731, 0], [2.038, 1.031, 1.961], paper)
}, { floor: 'cloud', solid: true })

// Irregular polygon rings with a flat seat for a wheel. Light the planes separately.
function rock(id: string, w: number, h: number, d: number, colour: number, seed: number, lean: number) {
  const c = hex(colour)
  return thing(id, [w, h, d], b => {
    const n = 12, up = b.f.y
    const ring = (k: number, i: number): V3 => {
      const a = (i % n) * tau / n, noise = dice((i % n) + seed * n + k * 173)
      const y = k === 0 ? 0 : k === 4 ? 1 : 0.23 * k - 0.077 + noise * 0.17
      const r = [0.81, 1, 0.931, 0.84, 0.551][k] * (0.889 + noise * 0.111)
      return atIn(b.f, [(Math.cos(a) * r + lean * (y - 0.33)) * w / 2, h * y, Math.sin(a) * r * d / 2])
    }
    const facet = (a: V3, p: V3, q: V3, k: number) =>
      tri(b.s, a, p, q, unit(cross(sub(p, a), sub(q, a))), mix3(c, white, 0.044 * k), STUFF.stone)
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) {
        const a = ring(k, i), p = ring(k + 1, i), q = ring(k + 1, i + 1), t = ring(k, i + 1)
        facet(a, p, q, k)
        facet(a, q, t, k)
      }
      tri(b.s, atIn(b.f, [w * lean / 3, h, 0]), ring(4, i + 1), ring(4, i), up, mix3(c, white, 0.191), STUFF.stone)
      facet(b.f.o, ring(0, i), ring(0, i + 1), 0)
    }
  }, b => b.ball([0, h / 2, 0], [w / 2, h / 2, d / 2], c, 6, 4), { floor: 'stone', solid: true })
}
export const pebble = rock('pebble', 1.262, 0.471, 1.241, 0xbab2c6, 2, 0.183)
export const shale = rock('shale', 3.572, 0.588, 1.829, 0x827f9f, 3, -0.233)
export const basalt = rock('basalt', 1.81, 3.215, 1.546, 0x635773, 4, 0.361)
export const granite = rock('granite', 3.685, 2.759, 3.177, 0xa39694, 5, -0.117)
export const chalk = rock('chalk', 2.808, 1.564, 2.363, 0xead4ba, 6, 0.183)
export const sandstone = rock('sandstone', 4.52, 1.972, 3.536, 0xe58656, 7, -0.267)
