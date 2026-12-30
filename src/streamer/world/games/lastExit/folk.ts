// Who sits in the car and what they do with their arms. Dad is a small brown mouse in glasses. Nobody ever says a word about it.
import { at } from '../../../roll/props/kit'
import { pair, standing, type Pose } from '../../../roll/pose'
import { mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { dog, grandma, kid, mom } from '../../cast'
import type { Live } from '../../cast/craft/alive'
import { mouse } from '../../hero/mouse'
import type { Car, State } from '../../types'
import { SEATS } from './wagon'

export type Who = 'mom' | 'kid' | 'grandma' | 'dog'
/** What the game says about somebody: how loud he is, which way he looks (to the left above 0), whether he sleeps. */
export interface Mood { talk: number; look: number; sleep: number; wave: number; point: number; /** Mom's paper; Grandma's handbag, 0 to 1. */ map?: number; swing?: number }
export const calm = (): Mood => ({ talk: 0, look: 0, sleep: 0, wave: 0, point: 0 })

const FOLK = { mom, kid, grandma, dog }, ORDER = ['mom', 'kid', 'grandma', 'dog', 'bride']
/** They blink and breathe and look about; whom they look at the game says itself. */
export const awake = (tick: number, who: Who | 'bride'): Live => ({ now: tick / 60, seed: ORDER.indexOf(who), him: null, me: ORDER })
/** The window each of them gets to on that side: to the left, to the right. */
const WINDOWS: Record<Who, readonly [V3, V3]> = {
  mom: [[1.0, 1.95, -1.3], [1.35, 2.35, 1.35]], kid: [[-0.35, 2.4, -1.35], [-0.65, 2.0, 1.4]],
  grandma: [[-0.98, 1.9, -1.3], [-1.3, 2.25, 1.3]], dog: [[-1.62, 2.2, -1.35], [-1.7, 2.1, 1.35]],
}
const mix = (a: number, b: number, u: number) => a + (b - a) * u

/**
 * One of the four in the car. `hang` from -1 to 1: they hang out of the windows on that side with their arms out, to catch it.
 * `bend`: how hard the bend throws them to the right.
 */
export function rider(s: Sink, body: Frame, who: Who, m: Mood, hang: number, bend: number, tick: number, instead?: (f: Frame) => void, seat?: V3) {
  const u = Math.min(1, Math.abs(hang) * 1.15), side = hang < 0 ? 0 : 1
  const [a, b] = [seat ?? SEATS[who], WINDOWS[who][side]]
  // They climb over each other: up first, then out.
  const arch = Math.sin(Math.PI * u) * (who === 'mom' && side ? 0.5 : 0.18)
  const o: V3 = [mix(a[0], b[0], u), mix(a[1], b[1], u) + arch, mix(a[2], b[2], u)]
  const shake = u * Math.sin(tick * 0.55 + a[0] * 5) * 0.12
  const small = who === 'dog' ? 0.92 : who === 'kid' ? 0.95 : 1
  const g = at(body, o)
  if (instead) return instead(at(g, [0, 0, 0], 0, bend * 0.3 * (1 - u) + (side ? 1 : -1) * u * 0.6 + shake))
  const f: Frame = { o: g.o, x: mul(g.x, small), y: mul(g.y, small), z: mul(g.z, small) }
  const out = (side ? 1 : -1) * u
  FOLK[who](s, f, {
    sit: 1, out, lean: bend * 0.4 * (1 - u) + shake, look: m.look * (1 - u) + out * -0.35,
    talk: Math.max(m.talk, u * (0.65 + 0.35 * Math.sin(tick * 0.7 + a[2] * 3))), sleep: m.sleep * (1 - u),
    wave: Math.max(m.wave, u * (0.86 + shake)), point: Math.max(m.point, u * (0.8 - shake)), scream: u > 0.5 ? 1 : 0, live: awake(tick, who), ...(who === 'mom' && m.map && u < 0.3 ? { map: m.map } : null), ...(m.swing === undefined ? null : { swing: m.swing }),
  } as never)
}

/** Grandma has had enough: out of the window beside the boot, `up` 0 to 1, and the handbag down on its nose, `swing` 0 to 1. */
export function furious(s: Sink, body: Frame, up: number, swing: number) {
  const f = at(body, [-1.6 - 1.5 * up, 1.75 + 0.75 * up, 1 + 1.15 * up], Math.PI + 0.35, 0, -0.1 * up - 0.4 * swing)
  grandma(s, f, { sit: 1, scream: up, swing, wave: 0.3 + 0.5 * (1 - swing), look: 0.05 })
}

/** How Dad sits at his wheel. */
export interface Dad { /** Looks back at you, 0 to 1. */ back: number; scared: number; /** Up at the mirror. */ up: number; shut: number }
/** He sits on the books and holds a wheel that is as big as he is. `seat` is the top book. */
export function dad(s: Sink, seat: Frame, st: State, bend: number, d: Dad) {
  const c = st.ride as Car
  const bump = Math.min(0.3, Math.abs(c.wheels[0]!.press - c.wheels[2]!.press) * 0.6)
  const f = at(seat, [-0.05, bump, 0])
  const wheel = c.steer
  const p: Pose = { ...standing(), up: 0.42 + bump * 0.5, yaw: -0.02, hips: 0, turn: d.back * -2.5, nod: 0.12 * d.up + 0.05, cock: bend * 0.2,
    side: 0, roll: -0.12, hands: pair(0.66, 0.2, 0.3), arms: 0.8, feet: pair(0.5, 0.1, 0.2), toes: [0.5, 0.5],
    wide: d.scared, mouth: d.scared * 0.35, shut: d.shut, ears: Math.max(-0.8, -Math.abs(c.v) / 22) * (1 - d.scared) + d.scared, curl: 0.6, lift: 0.4, wag: 0.4 }
  // Ten to two, and round with it.
  for (const i of [0, 1] as const) {
    const a = wheel * 1.4 + (i ? 1 : -1) * 0.95
    p.hands[i] = [0.72, 0.18 + Math.cos(a) * 0.3, Math.sin(a) * 0.36]
  }
  p.side = -bend * 0.22
  mouse(s, st, f, p, 1)
}
