import type { State, World } from '../../types'
import { begins, CURSOR, type Cursor } from './state'

/** The game that is played wants it about. */
export function awake(s: State): void {
  ;((s.cast[CURSOR] ??= begins()) as Cursor).on = true
}
export function stepMind(me: Cursor, s: State, w: World): void {
  void me, s, w
}
