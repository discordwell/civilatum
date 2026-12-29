import type { Place } from '../../types'

/** CAR GAME (1): the grey plate with its studs. Everything begins here. */
export const plate: Place = {
  id: 'plate', file: 'CAR GAME (1)', x: 0, z: 235, rx: 74, rz: 64,
  land: () => 6,
  paint: (x, z) => (Math.abs(x) < 58 && Math.abs(z - 238) < 48 ? { floor: 'plate', tint: [0.7, 0.75, 0.82] } : null),
  build() {},
}
