import type { Rules } from '../../games/bigCheese/rules'
import { liftsOf } from '../../isle/lift'
import { call } from '../../isle/pocket/flock'
import { giftsOf } from '../../isle/pocket/rules'
import { along, whereOn } from '../../places/ring/road'
import { heightAt } from '../../solid'
import type { V3, Wheel } from '../../types'
import { at3 } from '../track'
import { ease, eye, mix, upright } from './eyes'
import type { Directed } from './told'

/** The car wash on the ring road (places/ring/wash.ts): its first sign, in metres of the road; where he stops before it; and where he comes from. */
const IN = 447, OUT = 463, STOPS = IN - 16, FROM = IN - 27, DUCKS = 8
/** So much higher they are when they are up again behind the second sign. */
const TALL = 2.6
/** Ticks for which he stands there: he reads, and shrugs. */
const STANDS = 118
const start = along(FROM)

/** The sign says who may. All of them go through. */
export const wash: Directed = {
  name: 'wash',
  runs: {
    all: {
      at: [start.x, start.z, (start.yaw * 180) / Math.PI], hats: ['cowboy', 'box', 'party'], seed: 1, long: 760, meets: [['wash', 410], ['wash', 532]],
      keys() {
        let stood = 0
        return (s) => {
          const { v, at } = s.ride, here = whereOn(at[0], at[2]).s
          if (here < STOPS || stood > STANDS) return { drive: 1 }
          if (Math.abs(v) < 0.6) stood++
          return Math.abs(v) < 0.6 ? {} : { drive: -Math.sign(v) }
        }
      },
      set(s, w) {
        ;(s.game as Rules).day!.now = 0.25
        Object.assign(s.cast.first as object, { on: false, duck: null, comer: null })
        Object.assign(s.ride, { v: 6.4 })
        Object.assign((s.cast.grandma ??= liftsOf(w).find((a) => a.id === 'grandma')!.begin(() => 0.5)) as object, { does: 'rides', at: s.ride.at, nth: 0, rode: 1 })
        // With a rubber duck in the gap of his cheese the little ones come along.
        giftsOf(s).in = { kind: 'duck', home: 'gift-duck-0-181', n: 0, tick: 0 }
        for (let i = 0; i < DUCKS; i++) call(s, s.ride as Wheel)
        call(s, s.ride as Wheel, 'herd')
      },
    },
  },
  takes: [
    // The sign, and who is coming. He reads it; and there he stands.
    { run: 'all', from: 92, to: 300, eye: (t, _k, shape, w) => {
      const u = ease(t, 0, 84), high = (x: number, z: number): number => Math.max(11.6, heightAt(w.land, x, z) + 1.9)
      // Upright there is no room for the two beside each other: from behind him, and the sign is over the road he looks along.
      if (upright(shape)) {
        const at = along(428.4, 7), to = along(mix(434.6, 440.2, u), mix(-0.6, -0.5, u))
        return eye([at.x, high(at.x, at.z), at.z], [to.x, 14.1, to.z], 1.24, { near: 1 })
      }
      const at = along(439.4, 9.9), to = along(mix(434.5, 440.5, u), 0)
      return eye([at.x, high(at.x, at.z), at.z], [to.x, mix(13.6, 13.5, u), to.z], 0.98, { near: 1 })
    } },
    // In there one looks in from before the way out, as whoever plays it does; and then it goes on before them, and does not turn round.
    { run: 'all', from: 410, to: 634, eye: (t, k, shape, w) => {
      const [x, y, z] = at3(k.foot, t), here = whereOn(x, z).s, p = along(Math.max(OUT + 1.8, here + 9.4), -0.4), at: V3 = [p.x, heightAt(w.land, p.x, p.z) + 1.5, p.z], tall = TALL * ease(here, OUT - 1, OUT + 4)
      const far = Math.hypot(x - at[0], z - at[2]), share = (0.62 - 0.26 * Math.min(1, Math.max(0, far / 9.4 - 1))) * (upright(shape) ? 0.84 : 1), high = 3.6 + 1.8 + tall
      return eye(at, [x, y + high * 0.52 + 0.2, z], Math.min(1.25, 2 * Math.atan((high + 0.3) / 2 / share / far)), { near: 1 })
    } },
  ],
}
