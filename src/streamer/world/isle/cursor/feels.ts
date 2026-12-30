import type { State, V3 } from '../../types'
import { type Cursor } from './state'

// What he makes of it: one of his acts (hero/act.ts), for so many seconds, and never over one that somebody else has given him.

export function feels(me: Cursor, s: State, kind: string, seconds: number, at?: V3): void {
  const mine = me.feels && s.act?.tick === me.feels.tick
  if (s.act && !mine) return
  if (mine && s.act!.kind === kind) me.feels!.till = s.tick + seconds * 60
  else {
    s.act = { kind, tick: s.tick, ...(at && { at }) }
    me.feels = { tick: s.tick, till: s.tick + seconds * 60 }
  }
}
export function stepFeels(me: Cursor, s: State): void {
  if (!me.feels || (s.tick < me.feels.till && !s.fall)) return
  if (s.act?.tick === me.feels.tick) s.act = null
  me.feels = null
}
