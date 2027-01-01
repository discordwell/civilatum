import type { Rules } from '../../../games/alp'
import type { Input, State, V3 } from '../../../types'
import { ease, eye, mix, mix3, upright } from '../eyes'
import type { Directed } from '../told'

/** Without looking round he goes backwards, so slowly that not even the chicks notice, until he stands under her; and then he has heard something. */
const BACKS = 128, STOPS = 326, FLEES = 346
/** She says what she thinks of it; has him; he lies there; and he is on his cheese again. */
const CLUCKS = 331, PECKS = 428, LIES = 468, UP = 566
const keys = (s: State, i: number): Input => (i > BACKS && i < STOPS ? { drive: s.ride.v > -1.12 ? -0.5 : 0 } : i < FLEES ? (Math.abs(s.ride.v) > 0.2 ? { drive: -Math.sign(s.ride.v) } : {}) : { drive: 1 })

/** Late in the day the sun stands behind us, and one sees her eye. */
const LATE = 0.56, FROM = 22
/** Before him; and then it goes along with him as far as he flies, for from there one sees all three of them over him. */
const AT: V3 = [-142.6, 23.3, 119], THERE: V3 = [-144, 23.6, 116]
/** With one eye, and then with the other. */
export const hen: Directed = {
  name: 'hen',
  runs: { yard: { at: [-133.8, 118.8, 155, 22], play: 'alp', long: 800, seed: 1, meets: [['cluck', CLUCKS], ['cackle', CLUCKS + 33], ['peck', PECKS]], set: (s) => void Object.assign(s.game as Rules, { hour: LATE, told: LATE }), keys: () => keys } },
  // He has his back to her, and looks at us. All of it is one picture, for everything is in when.
  takes: [{ run: 'yard', from: FROM, to: UP, eye(t, _k, shape) {
    const i = FROM + t, u = ease(i, BACKS, STOPS), v = ease(i, PECKS - 8, LIES + 4), up = upright(shape)
    const first: V3 = [mix(-131, -129.6, u), up ? 25.4 : 25, mix(120.1, 120.7, u)]
    return eye(mix3(AT, THERE, v), mix3(first, [-134.8, up ? 25 : 24.8, 119.7], v), mix(up ? 0.74 : 0.62, up ? 0.98 : 0.92, v))
  } }],
}
