import { DT } from '../../ride/tuning'
import type { Input } from '../../types'
import { BANKS } from './course'
import type { Float, Rock, Wave } from './run'

// A wagon that floats. It leans to where the weight is, and it goes where it leans. With every ox on the roof it finds its
// own feet a little less, and from the sixth on not at all.

export const FLOAT = {
  /** How strongly it comes back up, and how much of that each ox after the first takes away. */
  upright: 1.6, less: 0.4,
  calm: 0.35,
  /** What everybody's weight on one side does, by round. */
  crew: [0.7, 0.9],
  /** Sideways, for the sine of its lean; the river; and how much W and S add. m/s */
  side: 6.4, flow: 5, own: 1.4,
  /** A wave, and how much more it does to each ox above the first; a stone or the bank; an ox that lands. */
  wave: 0.3, higher: 0.09, knock: 0.45, lands: 0.13,
  /** A crest: how fast it comes across, and how long before the wagon is there it sets out. */
  crest: 5.4, early: 2.6,
  /**
   * On the first trip whoever hangs out towards a wave takes less of it, and whoever sits there and waits for it more; and weight on the side it leans to already does
   * less harm than it helps on the other. Doing nothing had brought more oxen ashore than trying to (2026-12-29).
   */
  braced: 0.4, asleep: 2.8, harms: 0.3,
  /** Leaning this far, it goes round. */
  over: 0.87,
  hop: 2.7, fall: 9,
}
/** Going round, in ticks: it hangs there, it falls, it is under water, and it comes up on the other side. */
export const ROUND = { hang: 34, falls: 62, under: 118, up: 152 }

export const newFloat = (d: number, u: number, waves: Wave[], rocks: Rock[]): Float => ({
  d, u, off: [0, 0], v: 0, w: 0, a: 0, b: 0, y: 0, yv: 0, h: 0, hv: 0, crouch: 0, round: null, calm: 0, waves, rocks,
})

export type Felt = { kind: 'wave' | 'under' | 'rock' | 'bank' | 'hop' | 'over' | 'splash' | 'up'; side: number }

const ease = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u))

/** How far it has turned at tick `t` of going round, from where it hangs to a whole turn. */
export function turnAt(t: number): number {
  const { hang, falls, under, up } = ROUND
  if (t < hang) return FLOAT.over + 0.16 * ease(t / hang)
  if (t < falls) return FLOAT.over + 0.16 + (Math.PI - FLOAT.over - 0.16) * ((t - hang) / (falls - hang)) ** 1.8
  if (t < under) return Math.PI + 0.07 * Math.sin((t - falls) / 9)
  return Math.PI + Math.PI * ease((t - under) / (up - under))
}

/**
 * One tick on the water. `n` oxen are on the roof; `pull` is the weight on the right side less that on the left, 1 when all
 * of it is there. Returns how fast its lean changes, and says what it felt.
 */
export function floats(f: Float, key: Required<Input>, n: number, pull: number, crew: number, flow: number, wave: number, feel: (e: Felt) => void, first = false): number {
  const F = FLOAT
  f.v += (flow + key.drive * F.own - f.v) * (1 - Math.exp(-DT * 1.4))
  f.d += f.v * DT
  f.yv += (-26 * f.y - 3.4 * f.yv) * DT
  f.y += f.yv * DT
  f.calm = Math.max(0, f.calm - 1)
  waves(f, flow, wave * (1 + FLOAT.higher * (n - 1)), feel, first ? key.lean : null)

  if (f.round) {
    const { way } = f.round
    const t = ++f.round.t
    f.a = way * turnAt(t)
    f.w *= 0.96
    f.u += f.w * DT
    if (t === ROUND.hang + 17) feel({ kind: 'splash', side: way })
    if (t === ROUND.under + 14) feel({ kind: 'up', side: -way })
    if (t >= ROUND.up) {
      Object.assign(f, { round: null, a: 0, b: way * 0.75, calm: 200 })
    }
    return 0
  }

  if (f.h > 0 || f.hv > 0) {
    f.hv -= F.fall * DT
    f.h = Math.max(0, f.h + f.hv * DT)
    if (!f.h) {
      f.hv = 0
      f.yv -= 1.4
    }
  } else if (key.jump) f.crouch = Math.min(1, f.crouch + DT / 0.25)
  else if (f.crouch) {
    f.hv = F.hop * (0.6 + 0.4 * f.crouch)
    f.crouch = 0
    feel({ kind: 'hop', side: 0 })
  }

  const turns = -(F.upright - F.less * (n - 1)) * Math.sin(f.a) - F.calm * f.b + crew * pull * (first && f.a * pull > 0 ? F.harms : 1)
  f.b += turns * DT
  f.a += f.b * DT
  f.w *= Math.exp(-DT * 1.6)
  f.u += (F.side * Math.sin(f.a) + f.w) * DT
  for (const k of f.rocks) {
    k.hit = Math.max(0, k.hit - 1)
    const [dd, du] = [f.d - k.d, f.u - k.u]
    if (k.hit || Math.abs(dd) > 5 || Math.abs(du) > 3.4) continue
    const way = Math.sign(du) || 1
    k.hit = 150
    f.b += way * F.knock
    f.w = way * 3
    f.v *= 0.25
    f.yv += 1.2
    feel({ kind: 'rock', side: -way })
  }
  const most = BANKS - 3.2
  if (Math.abs(f.u) > most) {
    const way = -Math.sign(f.u)
    if (f.w * way <= 0.4) {
      f.b += way * F.knock
      f.w = way * 2.6
      feel({ kind: 'bank', side: -way })
    }
    f.u = -way * most
  }
  if (Math.abs(f.a) > F.over) {
    f.round = { t: 0, way: f.a > 0 ? 1 : -1 }
    f.crouch = 0
    feel({ kind: 'over', side: f.round.way })
  }
  return turns
}

/** One comes across from a bank, in time to be there when he is. */
function waves(f: Float, flow: number, wave: number, feel: (e: Felt) => void, lean: number | null): void {
  for (const c of f.waves) {
    if (c.u === null) {
      if (c.hit || f.d < c.d - f.v * FLOAT.early) continue
      // After going round nothing comes for a while.
      if (f.calm || f.round) c.hit = true
      else Object.assign(c, { u: c.side * (BANKS + 0.5), d: f.d + 1.5 })
      continue
    }
    c.u -= c.side * FLOAT.crest * DT
    c.d += flow * DT
    if (!c.hit && (c.u - f.u) * c.side < 0.4) {
      c.hit = true
      if (f.round) continue
      const by = f.h > 0.02 || f.hv > 0
      if (!by) {
        const much = lean === null ? 1 : Math.abs(lean) < 0.2 ? FLOAT.asleep : lean * c.side > 0 ? FLOAT.braced : 1
        f.b -= c.side * wave * much
        f.yv += 2.4
      }
      feel({ kind: by ? 'under' : 'wave', side: c.side })
    }
    if (c.u * c.side < -BANKS - 1) c.u = null
  }
}
