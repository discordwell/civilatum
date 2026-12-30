import { cannon } from '../../places/flips/cannon'
import { Cap, type KeyName } from '../../hands'
import type { State } from '../../types'
import { flying } from './out'
import type { Evening } from './state'

// The keys, each until it has been used once, when there is something for it to do.

type Hint = { keys: KeyName[]; say: string }
export function hintsOf(r: Evening, s: State): Hint[] {
  const u = r.used
  if (r.phase !== 'play' || s.held === cannon.id) return []
  if (flying(s)) return u.sail ? [] : [{ keys: ['A', 'D'], say: 'steer' }, { keys: ['S'], say: 'arms out' }]
  if (s.fall) return []
  const high = s.ride.air > 26 || s.held !== null
  if (high && !u.out && r.go) return [{ keys: ['Space'], say: 'get out' }]
  if (!high && !u.go) return [{ keys: ['W'], say: 'go' }, { keys: ['A', 'D'], say: 'steer' }]
  return []
}

export function Hints({ r, s }: { r: Evening; s: State }) {
  const all = hintsOf(r, s)
  return all.length ? <ul className="flip-keys">{all.map((h) => <li key={h.say}>{h.keys.map((k) => <Cap key={k} k={k} />)}<span>{h.say}</span></li>)}</ul> : null
}
