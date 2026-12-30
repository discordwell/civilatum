import { aim, type Gaze } from './pose'
import { STUFF } from '../types'
import { HABITS, shakes, type Habit } from './habits'
import { at, atIn, clamp, hex, puff, sized, type Frame, type Sink, type View } from './paint'
import { blink, breath, regard, squashed, type Live } from './craft/alive'
import { show, type Mien } from './craft/figure'
import { DUCK } from './figures/duck'
import { cap, foam, helmet, shades, specs } from './figures/gear'

export interface Bird extends View, Gaze {
  wave?: number
  nod?: number
  flap?: number
  quack?: number
  sleep?: number
  style?: number
  bank?: number
  /** Where its feet are, right and left, if it has any. */
  feet?: readonly [Frame, Frame]
  /** A young one: its head is larger, and has a tuft. */
  small?: boolean
  /** It sees him, blinks and breathes (craft/alive.ts). */
  live?: Live
  /** How it is squashed: 0 not, 0.3 hard hit, less than nothing long and thin. */
  squash?: number
  /** What its face does besides (craft/figure.ts). */
  mien?: Mien
}

/** Who has brows, and which: the skater and the one in the filing cabinet are cross, the one with the helmet means it. */
const BROWS = [undefined, undefined, -0.7, undefined, 0.55, -0.55]

const soap = hex(0xe6f6ff)
/** What each has on his head, by his style. */
const GEAR = [undefined, foam, cap, shades, specs, helmet]
/** How high above the middle of its head a hat sits, by its style. */
const CROWNS = [0.64, 0.982, 0.865, 0.64, 0.64, 0.817]

export function duck(s: Sink, f: Frame, p: Bird = {}) {
  const { wave = 0, nod = 0, quack = 0, flap = 0, bank = 0, sleep = 0, style = 0, small, feet: [right, left] = [] } = p
  const { live, squash = 0 } = p
  const own: Habit = live && !sleep ? (small ? shakes(live) : HABITS[style]?.(live) ?? {}) : {}
  const sits = own.wag ? at(f, [0, 0, 0], own.wag) : f
  const body = squash || live ? squashed(sits, squash + (live ? 0.012 * breath(live.now, live.seed) : 0)) : f
  // The neck goes along with what is squashed, the head on it stays round.
  const root = at({ ...sits, o: atIn(body, [0.31, 1.211, 0]) }, [0, 0, 0])
  const { yaw, pitch } = aim(root, p)
  const still = at(root, [0, 0, 0], yaw, bank, nod + clamp(pitch, -0.84, 0.84))
  const sees = live && !sleep ? regard(live, still) : null
  const head = sees ? at(still, [0, 0, 0], sees.turn * 0.6 + (own.turn ?? 0) - (own.wag ?? 0) * 1.6, 0, sees.nod * 0.5 + (own.nod ?? 0)) : still
  const height = (CROWNS[style] ?? 0.64) - (style === 2 ? 0.165 * sleep : 0)
  const wing = (k: number) => at(body, [-0.08, 0.642, k * 0.56], 0, -k * (k > 0 ? Math.max(flap, wave * 1.28, (own.wing ?? 0) * 1.2) : flap) * 2.121)
  const big = small ? sized(head, 1.1) : head
  show(s, DUCK, { body, head: big, jaw: at(big, [0.42, -0.17, 0], 0, 0, -Math.max(quack, own.bubble ? 0.12 : 0) * 0.68), wingR: wing(1), wingL: wing(-1), footR: right, footL: left,
    tuft: small ? at(big, [-0.1, 0.613, 0], 0, 0, 0.35 * quack) : undefined },
    { shut: Math.max(sleep, own.shut ?? 0, live ? blink(live.now, live.seed) : 0), gaze: own.gaze ?? sees?.gaze, brow: own.brow ?? BROWS[style], seed: live?.seed ?? style, ...p.mien })
  const { slide = 0, bubble = 0 } = own
  GEAR[style]?.(s, style === 2 && sleep ? at(head, [0, -sleep * 0.173, 0], sleep * Math.PI, 0, -sleep * 0.246) : slide ? at(head, [0.17 * slide, -0.33 * slide, 0], 0, 0, -0.1 * slide) : head)
  const bill = at(head, [1.13, -0.09, 0])
  if (bubble) puff(s, at(bill, [0.02 + 0.26 * bubble, 0.02, 0]), [0.27 * bubble, 0.26 * bubble, 0.27 * bubble], soap, 16, STUFF.glass)
  return { head, crown: at(head, [0, height, 0]), bill }
}
