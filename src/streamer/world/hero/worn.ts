import type { Pose } from '../../roll/pose'
import type { Shot, Sink, State } from '../types'
import type { HeroFrames } from './props'

/** Whatever a ride has left on him for a moment (isle/beat.ts). Nothing in the rules knows of it. */
export interface Worn {
  /** What it does to him: some of the numbers of his pose, before his arms are led out of the way of his face. */
  pose?(p: Pose, s: State): void
  /** Called each time he has been drawn, with where his head, his helmet and his chest are in this picture. */
  draw?(sink: Sink, s: State, at: Required<Pick<HeroFrames, 'head' | 'lid' | 'body'>>, shot: Shot): void
}
const all = new Map<string, Worn>()
export const wears = (id: string, it: Worn): void => void all.set(id, it)
export const posed = (p: Pose, s: State): void => { for (const it of all.values()) it.pose?.(p, s) }
export function worn(sink: Sink, s: State, { head, lid, body }: HeroFrames, shot: Shot): void {
  if (head && lid && body) for (const it of all.values()) it.draw?.(sink, s, { head, lid, body }, shot)
}
