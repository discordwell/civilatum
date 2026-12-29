import { dice } from '../../../deadwatch/ending/mesh'
import type { Moment, State, V3 } from '../../types'
import { huge } from './huge'
import { LANES } from './lanes'
import { quiet, utter } from './mouth'
import type { Plan } from './plan'
import { LIGHTS } from './scenes'
import { carOf, type Rules } from './state'
import { SUN, type SunNow } from './sun'

// What happens, and what he says to it: every sound there is in this game comes out of here.

/** Everything loose near it hops: something large has fallen over. */
function gust(s: State, at: V3, reach: number, hard: number): void {
  for (const l of s.loose) {
    const [dx, dz] = [l.at[0] - at[0], l.at[2] - at[2]], d = Math.hypot(dx, dz)
    if (d > reach) continue
    l.quiet = 0
    l.v = [l.v[0] + (dx / (d + 1)) * hard, l.v[1] + hard * (1.2 - d / reach) * (0.7 + 0.6 * dice(l.i)), l.v[2] + (dz / (d + 1)) * hard]
  }
}

export function hear(r: Rules, s: State, plan: Plan): void {
  const m = r.mouth
  if (s.bugs.includes('hornStuck')) {
    // He has one mouth, and it is stuck. Now and then he has to breathe.
    if (r.scene === 'ready') return
    if (s.tick % 360 === 0) {
      quiet(m, s)
      utter(m, s, 'air', 0.8, 1, 26)
    } else if (s.tick % 360 > 26 && m.kind !== 'beep') utter(m, s, 'beep', 1)
  }
  if (huge(s) && s.tick === r.began! + 4) utter(m, s, 'whee', 1)
  if (carOf(s).lost.length && s.tick % 30 === 0) utter(m, s, 'krr', 0.8)
  // What comes after him has no sound of its own either.
  const after = s.cast[SUN] as SunNow | undefined
  if (after && (after.how === 'rolls' || after.how === 'goes') && s.tick % 130 === 0) utter(m, s, 'rumble', 0.7, s.tick / 130)
  const now: Moment[] = []
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) now.push(s.moments[i]!)
  for (const { kind, power, what, at } of now) switch (kind) {
    case 'fwap': {
      const tall = plan.tall && plan.flats[plan.tall.flat]!.id === what
      if (!tall) utter(m, s, 'fwap', 0.5 + 0.4 * power)
      else {
        utter(m, s, 'boom', 1)
        for (const [k, w] of [-7.5, 7, -3].entries()) r.dust.push({ at: LANES[plan.tall!.lane]!.at(k === 2 ? 95 : 98 + k * 5, w), tick: s.tick + k * 3, size: 1 - k * 0.18 })
        carOf(s).vy += 3.2
      }
      gust(s, at, tall ? 16 : 6, tall ? 5 : 2)
      break
    }
    case 'bump': utter(m, s, 'bonk', 0.5 + 0.5 * power); break
    case 'hop': utter(m, s, 'whee', 0.6); break
    case 'land': utter(m, s, 'bump', 0.5 + 0.5 * power); break
    case 'slide': utter(m, s, 'erk', 0.8); break
    case 'thrown': utter(m, s, 'fall', 1); break
    case 'oof': utter(m, s, 'oof', 0.5 + 0.5 * power); break
    case 'plop': if (s.tick - r.tada > 50) utter(m, s, 'plop', 0.6); break
    case 'squeak': utter(m, s, 'horn', 0.9); break
    case 'plink': utter(m, s, 'plink', 0.8); break
    // Once: when it lands for the second time he drives into his title, and that is what he has to say.
    case 'thud': if (power > 0.6) utter(m, s, 'boom', 0.6, 1, 32); break
    case 'fwump': utter(m, s, 'rumble', 0.6, Math.floor(s.tick / 40)); break
    case 'nom': if (what === 'sun' || what === 'dry') utter(m, s, 'nom', 0.8); break
    case 'tsss': utter(m, s, 'tsss', 0.8, 1, LIGHTS.on - 2); break
    case 'eek': utter(m, s, 'eek', 0.7); break
    case 'gone': utter(m, s, 'fall', 1, 1, 74); break
    case 'wheelsBack': utter(m, s, 'pop', 0.8); break
  }
}
