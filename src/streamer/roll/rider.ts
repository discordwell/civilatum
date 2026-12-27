import { Sink, turned, within } from '../deadwatch/ending/mesh'
import { ease, mix, slope, TAU } from './course'
import { dip, tumble, type State } from './engine'
import { lane, point, radius } from './model'
import { cheese, spin } from './cheese'
import { mouse } from './mouse'

export function rider(m: Sink, s: State) {
  const t = s.fall?.time ?? 0
  const cube = s.bugs.includes('cube')
  const tilt = s.lean * 0.75
  const g = s.air ? 0 : Math.atan(slope(s.x, s.high))
  const a = s.angle
  const rise = cube ? 0.84 * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)))
    : 1.02 + Math.abs(tilt) * 0.21 - dip(a) * 0.162
  const late = ease((t - 0.15) / 0.85)
  const pos = s.fall ? tumble(s, late) : { x: s.x, y: s.height, z: lane(s) }
  const spinOut = Math.sin(Math.PI * t)
  const tx = pos.x - s.walking * 1.85
  const centre = point(tx, pos.y + rise + spinOut * 1.1, pos.z - spinOut * 0.7)
  const hub = turned(centre, tx / radius, tilt * (1 - t) + late * TAU)
  if (s.parked) {
    const { x, y, z, angle } = s.parked
    const back = x - 1.3 * ease(s.walking)
    if (Math.abs(s.x - back) < 13) {
      const still = turned(point(back, y + 1, z), back / radius)
      cheese(m, within(still, spin(angle - 1.3 * ease(s.walking))), cube)
    }
  } else cheese(m, within(hub, spin(a - g + t * TAU)), cube)
  if (s.bugs.includes('missing')) return

  if (s.fall) {
    const roll = TAU * (t < 0.43 ? 1.5 * ease(t / 0.43) : 1.5 + 0.5 * ease((t - 0.43) / 0.57))
    const lift = 1.93 * (1 - ease(t / 0.39) + ease((t - 0.65) / 0.35))
    const o = point(s.x, s.height + 0.82 + lift, s.z)
    const f = turned(o, s.x / radius, 0, -roll * s.fall.side)
    mouse(m, within(f, turned([0, -0.82, 0], 0)), s)
    return
  }

  const tip = s.lean * 0.8
  const bob = Math.sin(s.tick * 0.36) * 0.15 * ease((Math.abs(tip) - 0.27) / 0.4)
  const ankle = within(hub, turned([tip * 0.55, (cube ? rise : 0.985) - tip * tip * 0.12, 0],
    0, -tilt * 0.85, -tip + bob))
  if (s.walking) {
    const w = ease(s.walking)
    const h = mix(s.height + 2, s.height, w) + Math.sin(w * Math.PI) * 0.75
    mouse(m, turned(point(s.x + 0.63 * w, h, s.z), s.x / radius, 0, g), s)
  } else mouse(m, ankle, s)
}
