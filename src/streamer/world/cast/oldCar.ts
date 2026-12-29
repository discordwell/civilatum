import { boxCar } from '../../roll/props/road'
import { at, box, hex, red, white, type Frame, type Sink } from './paint'
import { chassis, type CarPose } from './car'

const spec = { x: 1.83, z: 1.4, r: 0.67, seat: [0, 0, 0] as const, steering: 'empty' as const }
export function oldCar(s: Sink, f: Frame, p: CarPose = {}) {
  const { far, hit = 0, honk = 0, turn = 0 } = p
  if (!far) return boxCar(s, f, hit, honk, turn / (Math.PI * 2))
  const { body } = chassis(s, f, p, spec)
  box(s, at(body, [0, 1.057, 0]), [2.891, 0.611, 1.49], red)
  box(s, at(body, [-0.259, 2.161, 0]), [1.596, 0.602, 1.326], hex(0x244769))
  box(s, at(body, [-0.266, 2.716, 0]), [1.634, 0.111, 1.438], red)
  box(s, at(body, [2.896, 0.71, 0]), [0.124, 0.145, 1.512], white)
}
