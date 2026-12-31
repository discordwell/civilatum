import { clamp } from '../../../deadwatch/ending/mesh'
import type { Live } from '../../cast/craft/alive'
import type { OxPose } from '../../cast/ox'
import { waterAt } from '../../ride/water'
import { wrap } from '../../ride/tuning'
import { heightAt } from '../../solid'
import type { Flock, Shot, State, V3, World } from '../../types'

// An ox comes to water. Oxen do not swim, there is a sign that says so: he looks at the water, at the sign if there is one, at whoever looks on, and jumps in after him all the same.
// On the other side he is out before him, turns round, and waits; and where he only swims along the shore he runs on ahead, and looks back.

type Me = Flock['all'][number]

/** Ticks: he looks at the water, at the sign, at you; and each one jumps so much later than the one before him. For so long after that he does not think about it again. */
const LOOKS = { water: 30, sign: 62, you: 58, next: 16, again: 60 * 25 }
/** So deep it has to be, and so high over it is dry land; so near the sign; and so near him whom he waits for, in metres. Ticks he may be in the air, from however high. */
const DEEP = 0.8, DRY = 0.25, READS = 14, WAITS = 26, LEAP = 80
/** He stops so many metres before it; and from so far he sees land. */
const SHORE = 4, SIGHT = 26

const until = (d: Me, i: number): number => LOOKS.water + (d.sign ? LOOKS.sign : 0) + LOOKS.you + i * LOOKS.next
/** He has jumped, and until he is in the water he does not run there. */
export const jumps = (d: Me, s: State): boolean => d.leapt !== undefined && s.tick - d.leapt < LEAP && !d.wet

/** How high the water stands there for whoever goes on it. Under the land there is none: whoever went through a hole in it had stood on the level of the sea ever after, under the
 * feet of him whom he went along with (2026-12-31). And where the sea has come to its end nobody has told the oxen. */
export function afloat(w: World, x: number, z: number, ox: boolean): number {
  const y = waterAt(w, x, z)
  if (y === null) return ox && Math.max(Math.abs(x), Math.abs(z)) > w.map.half && w.map.sea !== null ? w.map.sea : -Infinity
  return heightAt(w.land, x, z) < y + 1 ? y : -Infinity
}
/** How deep it is there, less than nothing on land. */
function depth(w: World, x: number, y: number, z: number): number {
  const at = afloat(w, x, z, true)
  return at === -Infinity ? at : at - (w.solid.under(x, Math.max(y, at) + 1.2, z)?.y ?? -Infinity)
}

/** Where he belongs now is `to`; but when he who paddles beside him makes for land he does not wait for him, and is there first. */
export function ashore(d: Me, i: number, s: State, w: World, to: readonly number[]): readonly number[] {
  const { at: [x, y, z], yaw } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  if (!d.swam || s.ride.kind !== 'wheel' || s.ride.wet < 0.05 || jumps(d, s)) return to
  for (let m = 3; m <= SIGHT; m++) if (depth(w, x + c * m, y, z - n * m) < -DRY) {
    // A little farther up, and not where he himself comes out: one to his right, one to his left, each beyond the last. A bank he does not get up is none.
    const aside = (i % 2 ? -1 : 1) * (2.6 + 2.5 * Math.floor(i / 2)), [px, pz] = [x + c * (m + 1.5) + n * aside, z - n * (m + 1.5) + c * aside], up = w.solid.under(px, y + 4, pz)?.y
    return up === undefined || up > y + 3 ? to : [px, up, pz]
  }
  return to
}

/** Where he belongs now is `to`. True: he stays where he is. */
export function stays(d: Me, i: number, s: State, w: World, to: readonly number[]): boolean {
  const { at, yaw } = s.ride, [wet, flies] = s.ride.kind === 'wheel' ? [s.ride.wet, s.ride.air > 40] : [0, false], here = depth(w, d.at[0], d.at[1], d.at[2]), [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  // Over the end of the sea he does not go after him: he stands on nothing up there, and looks where he has got to.
  if (Math.max(Math.abs(at[0]), Math.abs(at[2])) > w.map.half && at[1] < (w.map.sea ?? 0) - 1.6) return true
  if (here > DEEP) d.swam = true
  else if (here < -DRY && !jumps(d, s)) {
    if (wet < 0.05) d.swam = false
    else if (d.swam && depth(w, to[0]!, to[1]!, to[2]!) < DEEP && Math.hypot(d.at[0] - at[0], d.at[2] - at[2]) < WAITS && c * (d.at[0] - at[0]) - n * (d.at[2] - at[2]) > 0) {
      d.yaw = wrap(d.yaw + wrap(Math.atan2(d.at[2] - at[2], at[0] - d.at[0]) - d.yaw) * 0.08)
      return true
    }
  }
  // Not on a bridge, nor beside one that he rolls onto, nor where he flies over it. Once he has begun to think about it he thinks it through, as long as somebody is in there.
  const into = (x: number, z: number, m: number): boolean => depth(w, x + c * m, to[1]!, z - n * m) > DEEP, bridge = heightAt(w.land, d.at[0], d.at[2]) < (waterAt(w, d.at[0], d.at[2]) ?? -Infinity)
  const goes = (!flies && !bridge && (into(to[0]!, to[2]!, 0) || (into(to[0]!, to[2]!, SHORE) && into(at[0], at[2], SHORE + 2.6)))) || (d.shy !== undefined && wet > 0.4)
  // Nobody thinks about it in mid-air.
  if (d.shy === undefined && d.at[1] - (w.solid.under(d.at[0], d.at[1] + 1.2, d.at[2])?.y ?? -Infinity) > 1) return false
  if (d.swam || !goes || (d.leapt !== undefined && s.tick - d.leapt < LOOKS.again)) return !!(d.shy = undefined)
  if (d.shy === undefined) {
    const sign = w.spots['trail.oxen']?.at
    Object.assign(d, { shy: s.tick, sign: sign && Math.hypot(sign[0] - d.at[0], sign[2] - d.at[2]) < READS ? sign : undefined })
  }
  if (s.tick - d.shy! < until(d, i)) return true
  Object.assign(d, { swam: true, shy: undefined, leapt: s.tick, wet: false, vy: 6.5 })
  return false
}

/** Where he looks meanwhile, for whoever draws him. */
export function eyes(d: Me, s: State, shot: Shot, live: Live): Partial<OxPose> {
  if (d.shy === undefined) return {}
  const t = s.tick - d.shy, soft = (from: number): number => { const u = clamp((t - from) / 11); return u * u * (3 - 2 * u) }
  const left = (p: V3): number => clamp(wrap(Math.atan2(d.at[2] - p[2], p[0] - d.at[0]) - d.yaw), -1.7, 1.7)
  const reads = d.sign ? soft(LOOKS.water) : 0, sees = soft(LOOKS.water + (d.sign ? LOOKS.sign : 0))
  return {
    // His nose goes down to what is written there, and up again to you.
    look: (d.sign ? left(d.sign) * reads : 0) * (1 - sees) + left(shot.at) * sees, graze: (0.34 * soft(0) * (1 - reads) + 0.24 * reads) * (1 - sees), step: 0, run: 0,
    live: { ...live, him: sees > 0.3 ? shot.at : d.sign && reads > 0.3 ? [d.sign[0], d.sign[1] + 2.4, d.sign[2]] : live.him },
  }
}
