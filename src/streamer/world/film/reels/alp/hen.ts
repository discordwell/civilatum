import type { Rules } from '../../../games/alp'
import type { Input, State, V3 } from '../../../types'
import { ease, eye, mix, mix3, upright } from '../eyes'
import type { Directed } from '../told'

/** Without looking round he goes backwards, so slowly that not even the chicks notice, until he stands under her; and then he has heard something. */
const BACKS = 66, STOPS = 150, FLEES = 192
/** She says what she thinks of it; has him; he lies there. */
const CLUCKS = 170, PECKS = 243, LIES = 284
/** When he is on his cheese again he stays where he is, and she has other things to do. */
const keys = (s: State, i: number): Input => (i > BACKS && i < STOPS ? { drive: s.ride.v > -1.12 ? -0.5 : 0 } : i < FLEES ? (Math.abs(s.ride.v) > 0.2 ? { drive: -Math.sign(s.ride.v) } : {}) : i < PECKS ? { drive: 1 } : {})

/** In the afternoon the sun stands behind us, and one sees her eye. Later there is golden haze over the yard, and a ball of it is there or not, from one picture to the next, when he rolls past it (draw/puffs.ts). */
const HOUR = 0.44, FROM = 20, TO = 470
/** From here all of them stand in a row, and he is the last of it. */
const AT: V3 = [-155, 23.3, 117]
/** With one eye, and then with the other. */
export const hen: Directed = {
  name: 'hen',
  runs: { yard: { at: [-144.4, 125.1, 166, 22], play: 'alp', long: 600, seed: 1, meets: [['cluck', CLUCKS], ['bucks', CLUCKS + 33], ['peck', PECKS]], set: (s) => void Object.assign(s.game as Rules, { hour: HOUR, told: HOUR }), keys: () => keys } },
  // He has his back to them, and looks at us. All of it is one picture, for everything is in when.
  takes: [{ run: 'yard', from: FROM, to: TO, eye(t, _k, shape) {
    const i = FROM + t, v = ease(i, PECKS - 8, LIES), up = upright(shape)
    return eye(AT, mix3(up ? [-144.4, 25.4, 122.1] : [-144, 25.1, 121.6], up ? [-147.4, 25, 124.2] : [-147, 24.7, 123], v), mix(up ? 0.72 : 0.58, up ? 0.84 : 0.72, v))
  } }],
}
