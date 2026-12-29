import type { Contact, Ground, V3, World } from '../types'
import { bodyRay, bodyTouch, bodyUnder } from './bodies'
import type { Near } from './bodies'

/** What one stands on: the still world, or a body on top of it, and then whose. */
export function groundAt(w: World, near: readonly Near[], x: number, from: number, z: number): (Ground & { who?: Near }) | null {
  const still = w.solid.under(x, from, z)
  if (!near.length) return still
  const body = bodyUnder(near, x, from, z)
  return body && (!still || body.y > still.y) ? body : still
}

/** All that a ball sinks into, the deepest first. */
export function touching(w: World, near: readonly Near[], at: V3, r: number): readonly (Contact & { who?: Near })[] {
  const still = w.solid.touch(at, r)
  if (!near.length) return still
  const bodies = bodyTouch(near, at, r)
  return bodies.length ? [...still, ...bodies].sort((a, b) => b.deep - a.deep) : still
}

/** The first thing on the way from `a` to `b`: a wall of the still world, or somebody's body; into that one only comes from outside. `into`: the same of the still world. */
export function crossing(w: World, near: readonly Near[], a: V3, b: V3, into = false): (Contact & { who?: Near }) | null {
  const still = w.solid.ray(a, b, into)
  if (!near.length) return still
  const body = bodyRay(near, a, still?.at ?? b)
  return body ?? still
}
