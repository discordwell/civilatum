import { add, atIn, clamp, mix3, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { framed } from '../../places/plate/framed'
import type { Eye, Spot } from '../../types'

// The first picture of a round, from behind him: he is in front on the left, and the whole title stands beside him and beside the
// streamer's face.

/** So far ahead of him and to his right stands the middle of the title: straight on he goes through the first two letters. */
export const AHEAD = 14.5, ASIDE = 7
export const titleAt = ({ at, yaw }: Spot, ahead = AHEAD): V3 => atIn(turned(at, yaw), [ahead, 0, ASIDE])

const from = (start: Spot, at: V3, aim: V3, wide: number): Eye =>
  ({ at: atIn(turned(start.at, start.yaw), at), aim: atIn(turned(start.at, start.yaw), aim), up: [0, 1, 0], wide })
/** On the cheese, and in the family's car, whose title is farther off. */
export const behindHim = (start: Spot, shape: number): Eye => framed(from(start, [-11, 3.6, 6.5], [10, 1.2, 7], 0.84), shape)
export const behindCar = (start: Spot, shape: number): Eye => framed(from(start, [-15, 4.8, 8], [18, 2.5, 5.6], 0.8), shape)

/** It breathes, as long as nobody has touched a key. */
export const breathing = (e: Eye, tick: number): Eye => ({ ...e, at: add(e.at, [0, 1, 0], 0.12 * Math.sin(tick / 50)) })
/** From one to the other, `u` from 0 to 1. */
export function over(a: Eye, b: Eye, u: number): Eye {
  const v = clamp(u)
  const k = v * v * (3 - 2 * v)
  return { at: mix3(a.at, b.at, k), aim: mix3(a.aim, b.aim, k), up: b.up, wide: a.wide + (b.wide - a.wide) * k }
}
