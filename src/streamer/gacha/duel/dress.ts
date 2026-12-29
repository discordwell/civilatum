// What Gamblor has on over his face at the moment, moving: sunglasses on their way down or up, how far he has turned
// round, how much he sweats, and who he says he is since he was closed. host.ts draws his face and asks for this over it.
import { shop, wear } from './draw'
import { coverOf } from './tell'
import type { Shown } from './tell'

/** Who stands there: himself, and after each closing somebody new. */
export const GUISES = ['himself', 'moustache', 'wig', 'bag'] as const
export type Guise = (typeof GUISES)[number]
export const guiseOf = (closed: number): Guise => GUISES[Math.min(closed, GUISES.length - 1)]!

/** The sign over him. Under new management somebody has had to letter it again. */
export const SIGN: Record<Guise, readonly [string, string]> = {
  himself: ['Gacha', 'Gamblor'],
  moustache: ['Gacha', 'Gomblor'],
  wig: ['Gacha', 'Gamblora'],
  bag: ['Somebody', 'Else'],
}

/** How far over his middle he reaches with it on. */
export const TALL: Record<Guise, number> = { himself: 1, moustache: 1, wig: 1.18, bag: 1.27 }

export interface Dress {
  /** 0 off and above him, 1 on his nose. */
  shades: number
  /** 0 he faces you, 1 his back. */
  turn: number
  sweat: number
  guise: Guise
  /** When a hand with a handkerchief last came up. */
  wipedAt: number
}

export const newDress = (): Dress => ({ shades: 0, turn: 0, sweat: 0, guise: 'himself', wipedAt: -9 })

/** What the machine as a whole is hidden behind. */
export const wearShop = shop

/** Seconds the glasses take to come down, and he to turn round. */
const SHADES_SEC = 0.42
const TURN_SEC = 0.26
export const WIPE_SEC = 0.9

const toward = (v: number, to: number, step: number): number => (v < to ? Math.min(to, v + step) : Math.max(to, v - step))

/** `waits`: nobody has called the next ball yet, and none is on its way; from in front he spits it out and sees it fall. */
export function stepDress(d: Dress, o: { run: number; waits: boolean; guise: Guise }, dt: number): void {
  const cover = coverOf(o.run)
  d.shades = toward(d.shades, cover === 'shades' ? 1 : 0, dt / SHADES_SEC)
  d.turn = toward(d.turn, cover === 'back' && o.waits ? 1 : 0, dt / TURN_SEC)
  d.sweat = toward(d.sweat, cover === 'nerves' ? 0.4 + 0.2 * (o.run - 7) : 0, dt / 0.8)
  d.guise = o.guise
}

/** Who he says he is, over whatever face he makes. */
export const wearGuise = (c: CanvasRenderingContext2D, guise: Guise, hop: number, t: number): void => void (guise !== 'himself' && wear[guise](c, { hop, t }))

/** Over his face, in his own units. `hop`: how fast he goes up or down, -1 to 1. */
export function overFace(c: CanvasRenderingContext2D, d: Dress, o: { shown: Shown | null; hop: number; now: number; t: number }): void {
  const { shown, hop, t } = o
  wearGuise(c, d.guise, hop, t)
  if (d.sweat > 0.02) wear.sweat(c, { much: Math.min(1, d.sweat), t })
  if (d.shades > 0.02) wear.shades(c, { on: d.shades, glint: d.shades > 0.95 ? (shown?.way ?? 0) : 0, flash: shown?.much ?? 0, t })
  const wiped = (o.now - d.wipedAt) / WIPE_SEC
  if (wiped >= 0 && wiped < 1) wear.wipe(c, { k: wiped, t })
}

/** Him from behind, and what his hands do there. */
export function fromBehind(c: CanvasRenderingContext2D, d: Dress, o: { shown: Shown | null; hop: number; t: number }): void {
  const { shown, hop, t } = o
  const there = d.turn > 0.98
  if (d.guise !== 'himself') wear[d.guise](c, { hop, t, behind: true })
  // Nothing of his has lost its price, but the bag was free.
  if (d.guise !== 'bag') wear.sticker(c, { t })
  wear.hands(c, { point: there ? (shown?.way ?? 0) : 0, out: shown?.much ?? 0, crossed: shown?.lies ?? false, t })
}
