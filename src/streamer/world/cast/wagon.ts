import { wagonWheel } from '../../roll/props/trail'
import { at, atIn, bend, block, box, gold, hex, honey, ink, line, mul, oak, piece, sides, tau, teal,
  wheat, white, type Frame, type Sink } from './paint'
import { chassis, type CarPose } from './car'

const tire = piece((s, f) => wagonWheel(s, at(f, [0, -1.2, 0])))
const boards = piece((s, f) => {
  block(s, at(f, [0, 1.366, 0]), [3.877, 0.247, 1.813], oak)
  for (const k of sides) {
    box(s, at(f, [3.741 * k, 1.976, 0]), [0.121, 0.434, 1.779], honey)
    for (let i = 0; i < 3; i++)
      box(s, at(f, [0, 1.466 + i * 0.403, 1.785 * k]), [3.907, 0.181, 0.067], i === 1 ? honey : wheat)
    for (const x of [-3.688, -1.754, 0.038, 1.857, 3.688]) {
      box(s, at(f, [x, 1.908, k * 1.854]), [0.124, 0.681, 0.093], oak)
      for (const y of [1.514, 2.304]) box(s, at(f, [x, y, k * 1.956]), [0.058, 0.058, 0.023], gold)
    }
    line(s, f, [2.475 * k, 1.216, -2.018], [2.475 * k, 1.216, 2.018], 0.161, oak)
    line(s, f, [3.693, 1.373, k * 1.072], [7.565, 1.881, k * 1.095], 0.106, oak)
    line(s, f, [7.565, 1.881, k * 1.095], [7.79, 2.79, k * 0.861], 0.106, oak)
  }
  line(s, f, [7.79, 2.79, -1.331], [7.79, 2.79, 1.331], 0.139, honey, 8)
  block(s, at(f, [2.261, 1.902, 0]), [0.593, 0.29, 1.636], honey)
})
const spec = { x: 2.475, z: 2.086, r: 1.2, seat: [2.289, 2.914, 0.661] as const, tire,
  steering: 'reins' as const }
const cloth = hex(0xffebb7)
export function coveredWagon(s: Sink, f: Frame, p: CarPose = {}) {
  const { far, honk = 0, hit = 0 } = p
  const car = chassis(s, f, p, spec)
  const { body, trim, show } = car
  if (show(5)) {
    if (far) {
      box(s, at(body, [0, 1.841, 0]), [3.866, 0.663, 1.821], honey)
      for (const k of sides) line(s, body, [3.6, 1.373, k], [7.565, 1.881, k], 0.131, oak, 3)
    } else {
      boards(s, body)
      for (const k of sides) {
        const reins = bend([2.911, 3.305, 0.661 + k * 0.272], [5.322, 2.636 + honk * 0.651, 0.296 + k * 0.697],
          [7.79, 2.79, k * 0.868], 7, 1)
        for (let j = 1; j < reins.length; j++) line(s, body, reins[j - 1], reins[j], 0.036, ink, 4)
      }
    }
  }
  if (show(6)) {
    // Roll the right edge up, like a stage curtain. Keep a sightline down the length of the wagon.
    const rows = far ? [0, 1] : [0, 0.034, 0.24, 0.478, 0.52, 0.75, 0.966, 1]
    const n = far ? 6 : 15
    const arc = (u: number, j: number, r = 1) => {
      const a = Math.PI * (j / n - 0.5)
      const lift = Math.max(0, Math.sin(a)) ** 6 * (0.78 + 0.32 * honk)
      const high = 2.354 - hit * 0.906 * Math.sin(u * Math.PI) - 0.181 * Math.abs(Math.sin(u * tau))
      return atIn(trim, [u * 4.766 - 3.954, 2.444 + (Math.cos(a) * high + lift) * r, Math.sin(a) * r * 1.992])
    }
    for (let j = 0; j < n; j++) {
      const a = Math.PI * ((j + 0.5) / n - 0.5)
      const normal = at(trim, [0, 0, 0], 0, a).y
      for (let i = 1; i < rows.length; i++) {
        const u = rows[i - 1], v = rows[i]
        const c = v - u < 0.06 ? honey : j === 0 || j === n - 1 ? teal : cloth
        s.quad(arc(u, j), arc(v, j), arc(v, j + 1), arc(u, j + 1), normal, c, 0)
      }
      if (!far) for (const k of [0, 1])
        s.quad(arc(k, j), arc(k, j + 1), arc(k, j + 1, 0.84), arc(k, j, 0.84), mul(trim.x, 2 * k - 1), cloth, 0)
    }
    if (!far) for (const k of sides) {
      line(s, trim, [-3.938, 2.533, k * 1.858], [-3.938, 3.392, k * 1.858], 0.091, oak)
      line(s, trim, [0.776, 2.431, k * 1.858], [0.776, 3.392, k * 1.858], 0.091, oak)
      line(s, trim, [k < 0 ? -3.966 : 0.806, 4.334, -1.218],
        [k < 0 ? -3.966 : 0.806, 4.334, 1.218], 0.161, wheat, 9)
    }
  }
  return { ...car, ox: at(f, [7.187, 0, 0]) }
}
