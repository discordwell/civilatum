import type { GameState } from '../../types'
import { emit } from '../../util'
import type { StuffAct, StuffId } from './types'

/** A thing begins to do something. */
export function does(s: GameState, id: StuffId, kind: string, power = 1): void {
  s.stuff.acts[id] = { kind, at: s.clock.sec, power }
  emit(s, { type: 'stuff/does', id, kind, power })
}

export const actOf = (s: GameState, id: StuffId): StuffAct | undefined => s.stuff.acts[id]
export const isDoing = (s: GameState, id: StuffId, kind: string): boolean => s.stuff.acts[id]?.kind === kind

/** Once every `sec` seconds for this thing: true, and it rests from now on. */
export function rested(s: GameState, id: StuffId, sec: number): boolean {
  if (s.clock.sec < (s.stuff.rest[id] ?? 0)) return false
  s.stuff.rest[id] = s.clock.sec + sec
  return true
}
