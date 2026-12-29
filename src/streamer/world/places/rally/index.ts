import { mix, rise } from '../../land/noise'
import type { Place, Road } from '../../types'

const track: Road = {
  id: 'track', wide: 11, loop: true, steep: 7, paint: { floor: 'road', tint: [0.42, 0.44, 0.55] },
  points: [[188, 64], [228, 56], [264, 70], [276, 102], [252, 124], [262, 152], [238, 172], [206, 160], [206, 130], [180, 118], [166, 92]],
}

/** cone rally: the race track in its hollow, so that one sees all of it from the ring road. The ducks still race. */
export const rally: Place = {
  id: 'rally', file: 'cone rally', x: 218, z: 112, rx: 78, rz: 78,
  land: (x, z, y) => (y < 0 ? y : mix(3.4, y, rise(0.5, 1.05, Math.hypot((x - 222) / 72, (z - 114) / 70)))),
  roads: [track],
  build() {},
}
