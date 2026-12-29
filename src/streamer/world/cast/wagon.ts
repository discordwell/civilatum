import { barrel, wagonWheel } from '../../roll/props/trail'
import { at, atIn, bend, clamp, face, halfPi, block, box, gold, hex, honey, ink, lathe, line, mul, oak, piece, sides, tau, teal,
  wheat, white, type Frame, type Sink, type V3 } from './paint'
import { localPoint } from './pose'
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
  }
  block(s, at(f, [2.261, 1.902, 0]), [0.593, 0.29, 1.636], honey)
})
const spec = { x: 2.475, z: 2.086, r: 1.2, seat: [2.289, 2.914, 0.661] as const, tire,
  steering: 'reins' as const }
const cloth = hex(0xffebb7)
const shafts = piece((s, f) => {
  for (const k of sides) {
    line(s, f, [3.693, 1.373, k * 1.072], [7.565, 1.881, k * 1.095], 0.106, oak)
    line(s, f, [7.565, 1.881, k * 1.095], [7.79, 2.79, k * 0.861], 0.106, oak)
  }
  line(s, f, [7.79, 2.79, -1.331], [7.79, 2.79, 1.331], 0.139, honey, 8)
})
const float = piece((s, f) => {
  barrel(s, at(f, [-0.96, 0, 0], 0, 0, -halfPi))
  for (const k of sides) {
    line(s, f, [k * 0.41, 0.83, 0], [k * 0.41, 0.98, -1.22], 0.055, wheat)
    lathe(s, at(f, [k * 0.41, 0, 0], 0, 0, -halfPi), [[-0.066, 0.92], [0.066, 0.92]], wheat, 12, 0, 'none')
  }
})

export interface WagonPose extends CarPose {
  sag?: number
  sagX?: number
  sagZ?: number
  barrels?: number
  current?: number
  coupled?: number
  reins?: V3
  slack?: number
  /** Whoever holds the reins draws them. */
  held?: number
  /** The shafts go where the ox goes (ride/ox.ts): to the left, and up, in radians. */
  swing?: number
  nod?: number
}
/** The shafts turn about this point of the wagon: the frame in which they are straight. */
export const shaftsOf = (body: Frame, swing = 0, nod = 0): Frame => at(at(body, [3.075, 1.373, 0], swing, 0, nod), [-3.075, -1.373, 0])

export function coveredWagon(s: Sink, f: Frame, p: WagonPose = {}) {
  const { far, honk = 0, hit = 0, sag = 0, sagX = -1.57, sagZ = 0, coupled, barrels, current = 0 } = p
  const car = chassis(s, f, { ...p, turn: (p.turn ?? 0) + current }, spec)
  const { body, trim, show } = car
  const goal = p.reins && localPoint(body, p.reins), pole = shaftsOf(body, p.swing, p.nod)
  if (show(5)) {
    if (far) box(s, at(body, [0, 1.841, 0]), [3.866, 0.663, 1.821], honey)
    else boards(s, body)
    if (barrels) for (const k of sides) {
      const drum = at(body, [0, 1.522, 2.553 * k], k < 0 ? Math.PI : 0)
      if (far) lathe(s, at(drum, [0, 0, 0], 0, 0, halfPi), [[-0.94, 0.86], [0.94, 0.86]], honey, 7)
      else float(s, drum, 0.91)
    }
    if (coupled) {
      line(s, body, [3.611, 1.274, 0], [6.91, 1.274, 0], 0.147, oak)
      lathe(s, at(body, [6.783, 1.274, 0]), [[-0.196, 0.198], [0.222, 0.198]], gold, 7)
    } else {
      if (!goal) {
        if (far) for (const k of sides) line(s, pole, [3.6, 1.373, k], [7.565, 1.881, k], 0.131, oak, 3)
        else shafts(s, pole)
      }
      if (!far && !p.held) for (const k of sides) {
        const [x, y, z] = goal ?? localPoint(body, atIn(pole, [7.79, 2.79, 0]))
        const slack = p.slack ?? (x < 1 ? -0.32 : 0.41)
        const reins = bend([2.911, 3.305, 0.661 + k * 0.272],
          [(x + 2.91) / 2, (y + 3.305) / 2 - slack + honk * 0.651, (z + 0.6) / 2 + k * 0.697],
          [x, y, z + k * 0.868], 8, 1)
        for (let j = 1; j < reins.length; j++) line(s, body, reins[j - 1], reins[j], 0.04, ink, 4)
      }
    }
  }
  const dip = (x: number, z: number) => sag * Math.max(0, 1 - ((x - sagX) ** 2 + (z - sagZ) ** 2) * 0.21) ** 2
  const top = (u: number) => 2.354 - hit * 0.906 * Math.sin(u * Math.PI) - 0.181 * Math.abs(Math.sin(u * tau))
  if (show(6)) {
    // Roll the right edge up, like a stage curtain. Keep a sightline down the length of the wagon.
    const rows = far ? [0, 0.5, 1] : [0, 0.034, 0.14, 0.24, 0.36, 0.478, 0.52, 0.64, 0.75, 0.87, 0.966, 1]
    const n = far ? 6 : 16
    const arc = (u: number, j: number, r = 1) => {
      const a = Math.PI * (j / n - 0.5)
      const lift = Math.max(0, Math.sin(a)) ** 6 * (0.78 + 0.32 * honk)
      const x = u * 4.766 - 3.954, z = Math.sin(a) * r * 1.992
      const high = top(u) - dip(x, z) * Math.cos(a)
      return atIn(trim, [x, 2.444 + (Math.cos(a) * high + lift) * r, z])
    }
    for (let j = 0; j < n; j++) {
      for (let i = 1; i < rows.length; i++) {
        const u = rows[i - 1], v = rows[i]
        const c = v - u < 0.06 ? honey : j === 0 || j === n - 1 ? teal : cloth
        face(s, arc(u, j), arc(u, j + 1), arc(v, j + 1), arc(v, j), c)
      }
      if (!far) for (const k of [0, 1])
        s.quad(arc(k, j), arc(k, j + 1), arc(k, j + 1, 0.73), arc(k, j, 0.73), mul(trim.x, 2 * k - 1), cloth, 0)
    }
    if (!far) for (const k of sides) {
      line(s, trim, [-3.938, 2.533, k * 1.858], [-3.938, 3.392, k * 1.858], 0.091, oak)
      line(s, trim, [0.776, 2.431, k * 1.858], [0.776, 3.392, k * 1.858], 0.091, oak)
      line(s, trim, [k < 0 ? -3.966 : 0.806, 4.186, -1.218],
        [k < 0 ? -3.966 : 0.806, 4.186, 1.218], 0.161, wheat, 9)
    }
  }
  const u = clamp((sagX + 3.954) / 4.766)
  const roof = at(trim, [u * 4.766 - 3.954, 2.444 + top(u) - sag, sagZ])
  return { ...car, roof, ox: at(f, [7.187, 0, 0]) }
}
