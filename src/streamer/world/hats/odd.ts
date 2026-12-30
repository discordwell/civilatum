import { along, atIn, box, clamp, hex, mix3, mul, tube, turned, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { at, block, blue, gold, honey, ink, lathe, line, metal, orange, puff, red, sides, tau, teal,
  tri, tyreBlack, wheat, white } from '../../roll/props/kit'
import { STUFF } from '../types'
import { cherry, flare, hat, lemon, mint, navy, pos, star } from './millinery'

const lamps = [hex(0x28ff60), hex(0xffdc00), hex(0xff3034)]
/** One face looks ahead and one back, a little to the side: from behind too one sees what it says. */
const FACES = Math.PI / 2 - 0.42
const signal = (k: number, i: number) => turned([0, 0.365 + 0.404 * i, 0], FACES + (k < 0 ? Math.PI : 0))

export const light = hat('light', 1.46, 1.7, s => {
  lathe(s, WORLD, [[0, 0.25], [0.086, 0.231], [0.094, 0.092], [0.24, 0.092]], navy, 8)
  const f = turned([0, 0.793, 0], FACES)
  block(s, f, [0.295, 0.667, 0.175], gold, 0.085)
  box(s, f, [0.244, 0.616, 0.183], tyreBlack)
  for (const k of sides) for (let i = 0; i < 3; i++) {
    const hood = at(signal(k, i), [0, 0.172, 0.285], 0, 0.19)
    box(s, hood, [0.198, 0.03, 0.132], navy)
  }
}, (s, t, { works }) => {
  const on = works !== undefined ? (works > 0.5 ? 2 : 0) : t % 5 < 2.12 ? 2 : t % 5 < 4.22 ? 0 : 1
  for (const k of sides) for (let i = 0; i < 3; i++) {
    const f = at(signal(k, i), [0, 0, 0.187], 0, tau / 4)
    // At work it shines, and the other two are out.
    const lit = i === on && works !== undefined
    const c = i === on ? lamps[i] : mix3(navy, lamps[i], works === undefined ? 0.31 : 0.14)
    lathe(s, f, [[0, 0.164], [0.057, 0.14]], lit ? mul(mul3(c), 1.9) : c, 10, lit ? STUFF.glow : 3, 'top')
    if (i === on) star(s, at(f, [-0.05, 0.06, -0.05], 0, -tau / 4), 0.065)
    // Red, one sees it from afar: a glare that turns a little.
    if (lit && i === 2) flare(s, at(signal(k, i), [0, 0, 0.36], 0, 0, 0.3 * Math.sin(t * 2.2)), 0.72 + 0.07 * Math.sin(t * 11), [1.35, 0.035, 0.03])
  }
})

/** The same colour, purer: as a light and no paint. */
const mul3 = ([r, g, b]: V3): V3 => [r * r, g * g * 0.8, b * b * 0.6]

const pool = hex(0x1dbce7), glass = hex(0xb9f7ff)
export const bowl = hat('fish', 1.148, 1.23, s => {
  lathe(s, WORLD, [[0, 0.379, teal], [0.088, 0.44, glass], [0.139, 0.41], [0.363, 0.61],
    [0.653, 0.659], [0.91, 0.564, glass], [1.015, 0.442, teal], [1.058, 0.5, glass],
    [1.148, 0.484, mint]], pool, 14, 1)
  for (const k of sides) {
    const f = turned([0, 0.66, 0], k * 1.2)
    star(s, at(f, [0, 0.087, 0.633], 0, -0.36), 0.121)
    puff(s, at(f, [-0.093, -0.081, 0.661]), [0.039, 0.039, 0.018], white, 5, 3, 2)
  }
}, (s, t, { lean = 0 }) => {
  // Swim along the inside of the glass. The eye moves first.
  const look = clamp(lean * 3, -1, 1)
  for (const k of sides) {
    const f = turned([0, 0.581 + 0.04 * Math.sin(4 * t), 0], 0.978 + lean * 0.5)
    const fish = at(f, [0, 0, 0.626 * k], 0, 0, 0.13 * Math.sin(5 * t))
    const tail = at(fish, [-0.269, 0, -k * 0.006], -0.39 * k, 0, Math.sin(9 * t) * 0.33)
    const p = (x: number, y: number) => atIn(tail, [x, y, 0])
    tri(s, p(0.148, 0), p(-0.19, 0.23), p(-0.172, -0.196), fish.z, hex(0xff4716), 3)
    puff(s, fish, [0.295, 0.207, 0.101], orange, 8, 3)
    puff(s, at(fish, [-0.105, -0.035, k * 0.084], 0, 0, 0.27), [0.121, 0.064, 0.02], gold, 5, 3, 2)
    const eye = at(fish, [0.143, 0.053, k * 0.092])
    puff(s, eye, [0.092, 0.098, 0.017], white, 6, 3, 3)
    puff(s, at(eye, [0.026 + k * look * 0.014, 0.008, k * 0.018]), [0.048, 0.055, 0.015], ink, 6, 3, 3)
  }
})

export const pancakes = hat('pancakes', 0.894, 1.13, s => {
  lathe(s, WORLD, [[0, 0.456, teal], [0.082, 0.846, glass], [0.146, 0.864, white],
    [0.131, 0.62]], white, 12)
  const syrup = hex(0xb83810)
  for (let i = 0; i < 3; i++) {
    const f = pos(i === 1 ? -0.05 : 0.015, i * 0.21 + 0.122, i === 2 ? -0.032 : 0)
    lathe(s, f, [[0, 0.56, wheat], [0.095, 0.682, wheat], [0.164, 0.658], [0.213, 0.584, honey]],
      honey, 10, 0, 'top')
  }
  lathe(s, pos(0, 0.75, 0), [[0, 0.541], [0.033, 0.556]], syrup, 11, 1, 'top')
  for (let i = 0; i < 4; i++) {
    const f = turned([0, 0.725, 0], i * 1.63 + 0.42)
    const y = i % 2 ? 0.443 : 0.225
    const points: V3[] = [[0, 0.03, 0.388], [0, 0.046, 0.61], [0, -0.037, 0.653], [0, -y, 0.671]]
    tube(s, along(points.map(p => atIn(f, p)), u => 0.105 - 0.038 * u, f.x, 0.56),
      { c: syrup, segs: 5, caps: false, stuff: 1 })
  }
  block(s, turned([0, 0.835, 0], 0.36), [0.192, 0.059, 0.177], lemon, 0.04)
})

const thunder = hex(0x686299)
export const storm = hat('storm', 1.09, 0.36, s => {
  // A bolt balanced on its tip. The cloud wears the same scowl as the storm on the road.
  const f = turned([0, 0, 0], 0.87)
  const edge = [[-0.05, 0.613], [0.225, 0.57], [0.13, 0.321], [0.226, 0.317], [0, 0],
    [-0.03, 0.241], [-0.249, 0.221]]
  const p = (i: number, k: number) => atIn(f, [edge[i][0], edge[i][1], k * 0.047])
  for (const k of sides) {
    s.quad(p(0, k), p(1, k), p(2, k), p(6, k), f.z, gold, 3)
    s.quad(p(2, k), p(3, k), p(4, k), p(5, k), f.z, lemon, 3)
    tri(s, p(5, k), p(6, k), p(2, k), f.z, gold, 3)
  }
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length
    s.quad(p(i, 1), p(i, -1), p(j, -1), p(j, 1), f.x, orange, 3)
  }
  puff(s, pos(0, 0.731, 0), [0.536, 0.359, 0.518], thunder, 10)
  for (const k of sides) {
    puff(s, at(f, [0.486 * k, 0.67, 0]), [0.383, 0.282, 0.366], thunder, 8)
    puff(s, at(f, [0.173 * k, 0.705, 0.498]), [0.121, 0.129, 0.047], white, 7, 3)
    puff(s, at(f, [0.135 * k, 0.681, 0.54]), [0.061, 0.072, 0.042], ink, 6)
    box(s, at(f, [0.182 * k, 0.815, 0.532], 0, 0, k * 0.42), [0.188, 0.045, 0.036], ink)
  }
}, (s, t) => {
  const f = turned([0, 0, 0], 0.87)
  for (let i = 0; i < 4; i++) {
    const d = (t * 2 + i * 0.37) % 1
    const x = [-0.568, -0.311, 0.393, 0.636][i]
    puff(s, at(f, [x - 0.079 * d, 0.45 - 0.34 * d, 0.1], 0, 0, -0.27),
      [0.056, 0.084, 0.056], pool, 6, 3, 3)
  }
})

export const brush = hat('brush', 1.48, 0.68, s => {
  lathe(s, WORLD, [[0, 0.323, blue], [0.081, 0.358], [0.224, 0.39, mint], [0.283, 0.381],
    [0.304, 0.082], [1.31, 0.071]], teal, 10)
  // Splayed bunches of bristles. Leave light between their tips.
  lathe(s, WORLD, [[0.833, 0.14], [1.204, 0.186], [1.372, 0.119]], glass, 8)
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 8; i++) {
      const f = turned([0, 0.926 + j * 0.099, 0], tau * (i + (j % 2) * 0.5) / 8)
      const r = j === 3 ? 0.271 : 0.364
      const dy = (j - 1.2) * 0.084 + 0.021 * (i % 2)
      const p = (x: number, y: number) => atIn(f, [x, dy + y, r])
      const tip = atIn(f, [0, 0, 0.048])
      const c = j === 0 ? mint : i % 3 ? white : glass
      s.quad(p(-0.08, 0), p(0.08, 0), p(0.08, 0.076), p(-0.08, 0.076), f.z, c, 0)
      tri(s, p(-0.08, 0.076), p(0.08, 0.076), tip, f.y, c)
      tri(s, p(-0.08, 0), p(0.08, 0), tip, [0, -1, 0], glass)
      for (const k of sides) tri(s, p(k * 0.08, 0), p(k * 0.08, 0.076), tip, f.z, glass)
    }
  }
  puff(s, pos(0, 1.335, 0), [0.193, 0.145, 0.193], white, 8)
  for (const k of sides) {
    const f = turned([0, 0, 0], 0.82 * k)
    puff(s, at(f, [0, 0.538, k * 0.11]), [0.111, 0.112, 0.108], glass, 7, 1)
    star(s, at(f, [-0.047, 0.579, k * 0.21]), 0.067)
  }
})

export const lamp = hat('lamp', 1.341, 0.89, s => {
  lathe(s, WORLD, [[0, 0.313, cherry], [0.066, 0.407], [0.122, 0.354, gold], [0.174, 0.132],
    [0.296, 0.189], [0.458, 0.086, honey], [1.29, 0.071], [1.341, 0.078]], red, 11, 1)
  puff(s, pos(0, 0.718, 0), [0.215, 0.212, 0.215], lemon, 8, 3)
  for (let i = 0; i < 14; i++) {
    const f = turned([0, 0, 0], i * tau / 14)
    const p = (k: number, y: number, r: number) => atIn(f, [k * 0.222 * r, y, 0.975 * r])
    s.quad(p(-1, 0.624, 0.666), p(1, 0.624, 0.666), p(1, 1.257, 0.401), p(-1, 1.257, 0.401),
      f.z, i % 2 ? lemon : gold, 3)
    tri(s, p(-1, 0.624, 0.666), p(1, 0.624, 0.666), p(0, 0.557, 0.648), f.z, orange)
  }
  lathe(s, WORLD, [[1.195, 0.433], [1.258, 0.403, wheat]], cherry, 14, 0, 'top')
  line(s, WORLD, [0, 0.77, 0.437], [0, 0.337, 0.437], 0.019, ink, 5)
  puff(s, pos(0, 0.316, 0.437), [0.061, 0.085, 0.061], red, 6)
}, (s, _t, { works = 0 }) => {
  if (works < 0.1) return
  for (const [y, r] of [[0.6, 0.52], [1.262, 0.36]] as const) lathe(s, WORLD, [[y, 0.02], [y + 0.004, r]], mul([5, 3.9, 1.7], works), 14, STUFF.glow, 'none')
})

export const teapot = hat('teapot', 1.02, 1.17, s => {
  lathe(s, WORLD, [[0, 0.319, cherry], [0.064, 0.371], [0.231, 0.551], [0.479, 0.594],
    [0.706, 0.417, cherry], [0.738, 0.361, white], [0.797, 0.398], [0.891, 0.13, cherry],
    [0.98, 0.126, gold], [1.02, 0.083]], red, 12, 1)
  const spout = along([[0.366, 0.326, 0], [0.717, 0.441, 0], [0.872, 0.741, 0], [1.19, 0.846, 0]],
    u => 0.092 + 0.098 * (1 - u), WORLD.z)
  spout[2].c = white
  tube(s, spout, { c: red, segs: 8 })
  const handle: V3[] = [[-0.33, 0.64, 0], [-0.711, 0.728, 0], [-0.864, 0.625, 0], [-0.902, 0.417, 0],
    [-0.772, 0.249, 0], [-0.477, 0.169, 0]]
  tube(s, along(handle, () => 0.079, WORLD.z), { c: cherry, segs: 7, caps: false })
  for (const k of sides) {
    const f = turned([0, 0.412, k * 0.587], k < 0 ? Math.PI : 0)
    for (let i = 0; i < 5; i++) {
      const flower = at(f, [0, 0, 0], 0, 0, tau * i / 5)
      puff(s, at(flower, [0, 0.093, 0]), [0.065, 0.088, 0.044], white, 5, 3, 2)
    }
    puff(s, at(f, [0, 0, 0.04]), [0.067, 0.067, 0.04], gold, 5, 3, 2)
  }
})

export const anvil = hat('anvil', 0.857, 6, s => {
  const iron = hex(0x414660)
  block(s, pos(-0.055, 0.08, 0), [0.582, 0.08, 0.38], tyreBlack, 0.048)
  lathe(s, WORLD, [[0.092, 0.416], [0.282, 0.285], [0.401, 0.292], [0.642, 0.531]], iron, 8, 0, 'none')
  block(s, pos(-0.102, 0.701, 0), [0.673, 0.156, 0.373], iron, 0.046)
  box(s, pos(-0.102, 0.793, 0), [0.68, 0.04, 0.38], metal)
  const horn = along([[0.472, 0.645, 0], [0.704, 0.662, 0], [1.445, 0.811, 0]],
    u => 0.292 - 0.273 * u * u, WORLD.z, 0.63)
  tube(s, horn, { c: metal, segs: 8 })
  for (const k of sides) {
    const f = turned([-0.098, 0.646, 0.374 * k], k > 0 ? 0 : Math.PI)
    star(s, f, 0.089, wheat, 5)
  }
})
