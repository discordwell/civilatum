import { rise } from '../../land/noise'
import type { Place, Road } from '../../types'

const track: Road = {
  id: 'track', wide: 11, loop: true, steep: 7, paint: { floor: 'road', tint: [0.4, 0.42, 0.52] },
  points: [[186, 66], [226, 58], [262, 72], [274, 104], [252, 126], [262, 154], [236, 170], [206, 158], [204, 130], [178, 118], [164, 92]],
}

/** cone rally: the race track in its hollow. The ducks still race. */
export const rally: Place = {
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 78, rz: 76,
  land: (x, z, y) => (y < 0 ? y : y - 3 * (1 - rise(0.55, 1, Math.hypot((x - 215) / 66, (z - 110) / 64)))),
  roads: [track],
  build() {},
}
