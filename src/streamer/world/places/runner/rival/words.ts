import type { Me } from './state'
import { tenths, timeOf } from './way'

// What stands before the address when he sends it: one line, by how it went, in the voice of somebody who does not make much of it.

const COUNTED = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const many = (n: number): string => COUNTED[n] ?? String(n)
/** Slower than this he cannot have been in a hurry; and so many hats are a tower. */
const SLOW = 38 * 60, TOWER = 3

export function line({ last, other, over }: Me): string {
  if (!last) return ''
  const time = timeOf(last.ticks)
  if (over?.how === 'won' && other) return `${time}. you had ${timeOf(other.ticks)}. your turn.`
  if (over?.how === 'tied') return `${time}. you too. that can't stay like this.`
  if (last.falls) return `${time} seconds. fell off ${last.falls === 1 ? 'once' : last.falls === 2 ? 'twice' : `${many(last.falls)} times`}. your turn.`
  if (last.ticks > SLOW) return `${time} seconds. i stopped to look at the sea.`
  if (last.hats >= TOWER) return `${time} seconds with ${many(last.hats)} hats on. your turn.`
  if (over?.how === 'lost' && other) return `${time}. lost to a piece of cardboard by ${((tenths(last.ticks) - tenths(other.ticks)) / 10).toFixed(1)}.`
  return `${time} seconds on a cheese. your turn.`
}
