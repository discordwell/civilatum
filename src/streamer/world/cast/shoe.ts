import { at, atIn, blue, gold, ink, line, piece, puff, sides, tube, white, type Frame, type Sink } from './paint'
import { race, type RacePose } from './race'

const highTop = (sole: boolean) => piece((s, f) => {
  // The tongue and crossed laces slope down to a white rubber toe.
  const rings = [[0.24, 1.72, 0.86, ink], [0.35, 1.82, 0.926, white], [0.51, 1.82, 0.927, blue],
    [0.566, 1.82, 0.928, white], [0.644, 1.78, 0.88, blue], [0.82, 1.65, 0.813, blue],
    [1.04, 1.24, 0.764, blue], [1.42, 1.116, 0.722, gold], [1.55, 1.112, 0.718, white],
    [1.59, 1.029, 0.643, ink]] as const
  tube(s, (sole ? rings.slice(0, 5) : rings.slice(4)).map(([y, rx, rz, c], i) => ({ x: f.x, z: f.z, o: atIn(f, [!sole && i > 1 ? -0.4 : 0, y, 0]),
    rx, rz, c })), { segs: 18, c: blue, square: 3.1 })
  if (sole) return
  puff(s, at(f, [1.282, 0.782, 0], 0, 0, -0.115), [0.555, 0.285, 0.834], white, 12)
  for (const k of sides) {
    const patch = at(f, [-0.864, 1.039, 0.738 * k])
    puff(s, patch, [0.325, 0.324, 0.053], white, 10)
    puff(s, at(patch, [0, 0, 0.043 * k]), [0.193, 0.191, 0.045], gold)
    for (let i = 0; i < 3; i++) {
      const x = 0.531 + i * 0.139, y = 1.311 - i * 0.168
      puff(s, at(f, [x, y, k * 0.519]), [0.091, 0.094, 0.095], ink)
      line(s, f, [x, y, k * 0.56], [x + 0.265, y + 0.124, 0], 0.063, white)
      line(s, f, [x + 0.265, y + 0.124, 0], [x + 0.148, y - 0.148, -k * 0.56], 0.063, white)
    }
  }
})

const upper = highTop(false), sole = highTop(true)

export function shoeDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 2, [1.13, 0.804, 0.308, 1.13], (s, g, { far, air = 0, drive = 0 }) => {
    const heel = at(g, [-1.64, 0.64, 0], 0, 0, -air * (0.4 + 0.296 * Math.cos(drive * 14)))
    const foot = at(heel, [1.64, -0.64, 0])
    if (far) {
      puff(s, at(foot, [0, 0.569, 0]), [1.89, 0.386, 1.033], white, 8, 0, 3)
      puff(s, at(g, [-0.41, 1.013, 0]), [1.294, 0.635, 0.879], blue, 8, 0, 3)
    } else {
      upper(s, g)
      sole(s, foot)
    }
  })
}
