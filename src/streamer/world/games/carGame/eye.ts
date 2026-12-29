import { add, mix3 } from '../../../deadwatch/ending/mesh'
import { ease } from '../../../roll/math'
import { heart } from '../../ride/cars'
import type { Car, Eye, Look, State, V3, Weather, World } from '../../types'
import { FLATS, type Flats } from './flats'
import { FLIGHT, placeOf, type Runner } from './flight'
import { GREENS, type Greens } from './green'
import { laneAt, LANES, PLATE } from './lanes'
import { planOf } from './plan'
import { going, type Rules } from './state'
import { TALL } from './rooms'
import { evening, lowSun, SUN, type SunNow } from './sun'

// Where one looks from when it is not simply behind him: at the title before he sets off, from far enough back when a house
// comes down, and into his face when he has won.

const UP: V3 = [0, 1, 0]
const TITLE: Eye = { at: [-65, PLATE.top + 5, 265.5], aim: [-32, PLATE.top + 3.3, 265.7], up: UP, wide: 0.785 }

export const between = (a: Eye, b: Eye, k: number): Eye => {
  const u = ease(k)
  return { at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: mix3(a.up, b.up, u), wide: a.wide + (b.wide - a.wide) * u }
}

export function eye(r: Rules, s: State, behind: Eye): Eye {
  const from = own(r, s, behind) ?? behind
  // A wall of cardboard is no less in the way than one of stone: the eye slides along it, on his side.
  const him = s.fall?.him.at ?? heart(s.ride as Car), now = (s.cast[FLATS] as Flats | undefined)?.now
  if (!now || r.scene === 'ready') return from
  let at = from.at
  planOf(r.round).flats.forEach((f, i) => {
    if (f.hangs || f.foot !== 'holds' || Math.abs(now[i]![0]) > 0.5) return
    const [cs, sn] = [Math.cos(f.yaw), Math.sin(f.yaw)]
    const side = (p: V3) => (p[0] - f.at[0]) * cs - (p[2] - f.at[2]) * sn
    const [a, b] = [side(him), side(at)]
    if (a * b >= 0 && Math.abs(b) > 0.6) return
    const cut = mix3(him, at, a * b >= 0 ? 1 : a / (a - b))
    const along = (cut[0] - f.at[0]) * sn + (cut[2] - f.at[2]) * cs
    if (Math.abs(along) > f.wide / 2 + 0.3 || cut[1] > f.at[1] + f.high + 0.4 || (f.door && Math.abs(along) < f.door[0] / 2)) return
    const shift = Math.sign(a || 1) * 0.7 - b
    at = [at[0] + cs * shift, at[1], at[2] - sn * shift]
  })
  if (at === from.at) return from
  // Pressed close to him it looks down on him.
  const near = Math.hypot(at[0] - him[0], at[2] - him[2])
  return { ...from, at: add(at, UP, Math.max(0, 6 - near) * 0.7) }
}

function own(r: Rules, s: State, behind: Eye): Eye | null {
  // Left standing at the start, it does none of this.
  if (s.bugs.includes('cameraStuck') && r.scene !== 'ready') return null
  // And a car as large as a house has to be seen from where that eye has gone.
  if (s.bugs.includes('hugeCar') && (r.scene === 'ready' || r.scene === 'drive')) return null
  const t = s.tick - r.since
  const c = s.ride as Car
  switch (r.scene) {
    case 'ready': {
      // It breathes a little, so that one sees that nothing has stopped.
      const x = Math.sin(s.tick / 90) * 0.25
      return { ...TITLE, at: add(TITLE.at, [0, x * 0.4, x]) }
    }
    case 'drive': {
      const from = r.began === r.since && t < 84 ? between(TITLE, behind, t / 84) : behind
      // A wall goes off: it looks from a little higher, and wider.
      const b = s.tick - r.burst
      const k = b < 70 ? ease(b / 10) * (1 - ease((b - 40) / 30)) : 0
      return over(r, s, k ? { ...from, at: add(from.at, UP, 0.9 * k), wide: from.wide + 0.13 * k } : from)
    }
    case 'house': {
      const l = LANES[planOf(r.round).tall!.lane]!
      const wide: Eye = { at: l.at(79, -9, 6.4), aim: l.at(104, 0.4, 5.6), up: UP, wide: 0.66 }
      const near: Eye = { at: l.at(TALL.stop - 9.5, -4.4, 3.7), aim: l.at(TALL.stop, 0.5, 2.1), up: UP, wide: 0.62 }
      return t < 200 ? between(behind, wide, t / 46) : between(wide, near, (t - 236) / 40)
    }
    case 'dusk': {
      // After it, until it is gone; then round to him.
      const f: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], right: V3 = [-f[2], 0, f[0]], h = heart(c)
      const after: Eye = { at: add(add(add(h, f, -9), right, -3.4), UP, 2.6), aim: add(add(add(h, f, 9), right, 3), UP, 2), up: UP, wide: 0.86 }
      const lit: Eye = { at: add(add(add(h, f, -8), right, -4.6), UP, 5.4), aim: add(add(h, f, 4), right, 1.8), up: UP, wide: 0.8 }
      return r.dark === null ? between(behind, after, t / 40) : between(after, lit, (s.tick - r.dark - 14) / 34)
    }
    case 'lands': {
      // He, the green thing, and the car that comes for him: from the middle of the lane.
      const l = LANES[laneAt((s.fall?.him.at ?? c.at)[2])]!, him = s.fall?.him.at ?? c.at, [u, w] = l.uw(him)
      return between(behind, { at: l.at(u - 11, w * 0.3 - 5, 5.4), aim: add(mix3(him, c.at, 0.12), UP, 0.8), up: UP, wide: 0.72 }, t / 26)
    }
    case 'sorry': {
      const out = (s.cast[FLIGHT] as Runner | undefined)?.out
      if (!out) return null
      // Both of them, from the side on which nothing stands before it.
      const box = placeOf(planOf(r.round), s.cast[FLIGHT] as Runner).o
      const mid = mix3(heart(c), out.at, 0.5), dx = out.at[0] - c.at[0], dz = out.at[2] - c.at[2], l = Math.hypot(dx, dz) || 1
      const side = (dz / l) * (out.at[0] - box[0]) - (dx / l) * (out.at[2] - box[2]) >= 0 ? 1 : -1
      const eyeAt: V3 = [mid[0] + side * (dz / l) * 9 - (dx / l) * 3, PLATE.top + 5, mid[2] - side * (dx / l) * 9 - (dz / l) * 3]
      return between(behind, { at: eyeAt, aim: [mid[0], PLATE.top + 1.6, mid[2]], up: UP, wide: 0.72 }, t / 40)
    }
    case 'won': {
      // From before him and past his wheel, with all that falls behind him.
      const f: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], right: V3 = [-f[2], 0, f[0]]
      const h = heart(c), k = ease(t / 200)
      return { at: add(add(add(h, f, 6.4 + k * 4.4), right, -5.2 - k * 2.6), UP, 5.7 + k * 1.3), aim: add(add(add(h, right, 1.6), f, -0.9), UP, 1.1 + k * 0.6), up: UP, wide: 0.74 }
    }
    default: return null
  }
}

/** Near a green thing it looks over the top of the car: one wants to see its face, if it had one. */
function over(r: Rules, s: State, from: Eye): Eye {
  const all = (s.cast[GREENS] as Greens | undefined)?.all
  const since = s.tick - r.tada
  const plan = planOf(r.round), runner = s.cast[FLIGHT] as Runner | undefined
  const g = plan.flight ? runner && (runner.out ?? { at: placeOf(plan, runner).o }) : since < 84 ? all?.[r.greens - 1] : all?.[r.greens]
  if (!g) return from
  const far = Math.hypot(g.at[0] - s.ride.at[0], g.at[2] - s.ride.at[2])
  const k = plan.flight ? 0.75 * ease((40 - far) / 26) : since < 84 ? 1 - ease((since - 34) / 50) : ease((44 - far) / 26)
  if (k <= 0) return from
  const [dx, dz] = [from.aim[0] - from.at[0], from.aim[2] - from.at[2]]
  const l = Math.hypot(dx, dz) || 1
  const right: V3 = [-dz / l, 0, dx / l]
  return { ...from, at: add(add(from.at, UP, 2.9 * k), right, 1.6 * k), aim: mix3(from.aim, [g.at[0], PLATE.top + 1, g.at[2]], (plan.flight ? 0.14 : 0.42) * k) }
}

/** Where the mirror hangs in a picture so many pixels wide: over the road, right of the middle. */
export const mirrorAt = (wide: number) => ({ x: Math.round(wide * 0.5), y: Math.round(wide * 0.026), w: Math.round(wide * 0.27), h: Math.round(wide * 0.107) })
/** It is only hung up while something comes after him, and where there is room for it. */
export const mirrored = (r: Rules, s: State, wide: number): boolean =>
  wide >= 420 && (s.cast[SUN] as SunNow | undefined)?.how === 'rolls' && (r.scene === 'drive' || r.scene === 'hole' || r.scene === 'flat') && !s.bugs.includes('cameraStuck')

/** The sky hangs its own clouds in this game, and the sun is a lamp somebody turns on him when he has won. */
export function look(r: Rules, s: State, _w: World, wide = 0): Look {
  const weather: Partial<Weather> = { clouds: 0, disc: [0.01, -1, 0] }
  const me = s.cast[SUN] as SunNow | undefined
  const low = evening(me, s.tick)
  if (low && me) {
    // The lamp is on the ground behind him now, and it is red.
    const day = { top: [0.498, 0.663, 0.906], low: [0.827, 0.898, 0.973], glow: [1.08, 1.04, 0.97], shade: [0.72, 0.7, 0.74] } as const
    const red = { top: [0.47, 0.42, 0.72], low: [1, 0.66, 0.45], glow: [1.24, 0.86, 0.6], shade: [0.62, 0.5, 0.7] } as const
    for (const k of ['top', 'low', 'glow', 'shade'] as const) Object.assign(weather, { [k]: mix3(day[k], red[k], low) })
    const to = lowSun(me)
    Object.assign(weather, { sun: mix3([-0.48, 0.76, 0.44], to, low) })
  }
  if (r.scene === 'won' && !low) {
    const k = ease((s.tick - r.since - 6) / 46), a = 2.4 + (0.62 - 2.4) * k
    Object.assign(weather, { sun: [Math.cos(a) * 0.66, 0.75 - 0.12 * k, Math.sin(a) * 0.66] })
  }
  if (!mirrored(r, s, wide)) return { style: 'card', weather }
  const { yaw } = going(s), h = heart(s.ride as Car)
  const back: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)]
  const eye: Eye = { at: add(add(h, UP, 2), back, 1.5), aim: add(add(h, UP, 2.6), back, 20), up: UP, wide: 0.62 }
  return { style: 'card', weather, inset: { eye, ...mirrorAt(wide) } }
}
