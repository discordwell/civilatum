import { clamp, dice } from '../../deadwatch/ending/mesh'
import type { Live } from './craft/alive'
import { smooth } from './paint'

// One thing each that only he does, over and over, when nothing else is going on. All of it comes out of the time alone.

export interface Habit {
  nod?: number
  turn?: number
  shut?: number
  brow?: number
  /** How far his glasses have slid down, 0 to 1. */
  slide?: number
  /** His right wing goes up to them, 0 to 1. */
  wing?: number
  /** His tail end goes from side to side, in radians. */
  wag?: number
  /** A bubble before his bill, 0 to 1: at 1 it bursts. */
  bubble?: number
  gaze?: readonly [number, number]
}

/** Where in his turn he is: every so many seconds, for so long; -1 while he does nothing. No two turns are equally far apart. */
export function turnOf({ now, seed }: Live, every: number, lasts: number): number {
  const t = now + seed * 2.7, slot = Math.floor(t / every), u = (t - slot * every - dice(slot + seed * 5) * (every - lasts)) / lasts
  return u >= 0 && u < 1 ? u : -1
}
const bump = (u: number, up = 0.25, down = 0.75): number => (u < 0 ? 0 : smooth(u / up) * smooth((1 - u) / (1 - down)))

/** The five who race, by their style (duck.ts). */
export const HABITS: readonly (((l: Live) => Habit) | undefined)[] = [
  undefined,
  // In the tub he blows bubbles, and looks at each until it bursts.
  (l) => { const u = turnOf(l, 6.5, 3.4); return u < 0 ? { shut: 0.45 } : u < 0.86 ? { bubble: smooth(u / 0.86), gaze: [0, -0.7], shut: 0.1, nod: -0.05 } : { shut: 1 - (u - 0.86) * 7, nod: 0.12 } },
  // The skater hears a tune nobody else hears.
  (l) => { const u = turnOf(l, 9, 6.2), on = bump(u, 0.08, 0.92), beat = l.now * 7.4; return { nod: -0.2 * on * Math.max(0, Math.sin(beat)), turn: 0.14 * on * Math.sin(beat / 2), shut: 0.7 * on } },
  // He looks over his glasses, to be sure that it is as he thought; and lets them fall back.
  (l) => { const u = turnOf(l, 7, 2.3), k = u < 0.8 ? bump(u, 0.16, 0.99) : 0; return { slide: k, nod: -0.16 * k + (u > 0.8 ? 0.35 * Math.sin((u - 0.8) * 15.7) : 0), brow: k > 0.4 ? 0.7 : undefined, shut: 0.35 * k } },
  // His slide down as he reads, and he pushes them up again.
  (l) => { const t = ((l.now + l.seed) % 6.3) / 6.3, back = smooth((t - 0.86) / 0.06); return { slide: 0.55 * smooth(t / 0.8) * (1 - back), wing: bump((t - 0.78) / 0.2, 0.4, 0.7), gaze: t < 0.7 ? [0.25 * Math.sin(l.now * 5), -0.75] : undefined } },
  // Number 1 checks his mirrors, left and right. He has none.
  (l) => { const u = turnOf(l, 5.5, 1.5); return u < 0 ? { shut: 0.24 } : { turn: 0.62 * Math.sin(u * Math.PI * 2), shut: 0.34, gaze: [Math.sin(u * Math.PI * 2), 0] } },
]
/** A young one shakes his tail, from the tail to the bill, as if he had come out of the water. */
export const shakes = (l: Live): Habit => { const u = turnOf(l, 6, 0.75); return u < 0 ? {} : { wag: 0.2 * bump(u) * Math.sin(u * 40), nod: 0.1 * bump(u), shut: bump(u) } }
/** Greg's daisy goes from one corner of his mouth to the other: -1 to 1. */
export const daisySide = ({ now }: Live): number => { const t = now / 9, u = t - Math.floor(t), to = Math.floor(t) % 2 ? 1 : -1; return -to + 2 * to * smooth((u - 0.82) / 0.18) }
/** Somebody yawns: 0 to 1, and all his face goes with it. */
export const yawn = (l: Live, every = 23): number => bump(turnOf(l, every, 2.4), 0.4, 0.7)
/** One eye, once, when he has just come near. */
export const wink = (l: Live, since: number): number => clamp(1.4 - Math.abs(since - 0.9) / 0.16) * Number(l.him !== null)
<<<<<<< HEAD
/** The dog shakes himself, and all his pins rattle: -1 to 1. */
export const rattles = (l: Live): number => { const u = turnOf(l, 8, 0.9); return u < 0 ? 0 : bump(u, 0.2, 0.5) * Math.sin(u * 46) }
/** A peg snaps his legs, twice: 0 shut, 1 as far apart as they go. */
export const snaps = (l: Live): number => { const u = turnOf(l, 7.5, 0.7); return u < 0 ? 0 : Math.abs(Math.sin(u * Math.PI * 2)) }
/** A cone bows with its soft top to a tune of its own, four beats and a rest: -1 to 1. */
export const nods = (l: Live): number => { const u = turnOf(l, 9, 2.6); return u < 0 ? 0 : bump(u, 0.1, 0.8) * Math.sin(u * Math.PI * 8) }
/** Mom looks up to heaven, once round and with half a lid, whenever nobody says anything: 0 to 1 how much of it there is now, and where her eyes are. */
export const sighs = (l: Live): { much: number; gaze: readonly [number, number] } | null => { const u = turnOf(l, 10, 2.4); return u < 0 ? null : { much: bump(u, 0.2, 0.85), gaze: [Math.cos(u * Math.PI) * 0.9, 0.25 + 0.75 * Math.sin(u * Math.PI)] } }
/** The kid blows at his propeller until it goes round: whole turns so far, and how round his mouth is. */
export const blows = (l: Live): { turns: number; much: number } | null => { const u = turnOf(l, 8.5, 2.6); return u < 0 ? null : { turns: 6 * (1 - (1 - u) ** 2.2), much: bump(u, 0.12, 0.6) } }
=======
/** The beetle airs his wings, as one does with the tails of a coat: twice, and they clack shut. 0 to 1. */
export const airs = (l: Live): number => { const u = turnOf(l, 7, 1.7); return u < 0 ? 0 : u < 0.6 ? bump(u / 0.6, 0.35, 0.7) : 0.6 * bump((u - 0.6) / 0.4, 0.3, 0.75) }
>>>>>>> boat/beat-odd~1
