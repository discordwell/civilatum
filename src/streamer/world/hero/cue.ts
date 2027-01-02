import { ease } from '../../roll/math'
import type { Act, State } from '../types'

const duration = (a: Act) => a.kind === 'sit' ? 18 : 9
/** Ticks until he is all in it. On the alp he may have looked after whoever has got off, and turns round to us for it: in nine ticks he was there from one picture to the next (a stranger, 2027-01-02). */
const comes = (s: State, a: Act) => s.map === 'alp' && a.kind === 'cheer' ? 20 : 9
const changed = (s: State) => s.acting?.seen?.kind !== s.act?.kind || s.acting?.seen?.tick !== s.act?.tick

/** Just before the clock moves. A game can replace or clear act after any tick, including between two pictures. */
export function rememberAct(s: State) {
  if (changed(s)) {
    s.acting = { seen: s.act ? { ...s.act } : null, from: s.acting?.seen ?? null, tick: s.tick }
  } else if (s.acting) {
    if (s.acting.seen && s.act) {
      s.acting.seen.at = s.act.at
      s.acting.seen.what = s.act.what
    }
    if (s.tick - s.acting.tick >= 18) {
      if (s.act) s.acting.from = null
      else delete s.acting
    }
  }
}

/** The old gesture is held at its last tick as the next one comes in. The underlying ride keeps moving. */
export function cues(s: State) {
  const now = s.act
  const fresh = changed(s)
  const prev = fresh ? s.acting?.seen : s.acting?.from
  const end = fresh ? s.tick : s.acting?.tick ?? s.tick
  const enter = now ? ease((s.tick - now.tick) / comes(s, now)) : 0
  const leave = prev ? ease((end - prev.tick) / 9) * (1 - (now ? enter : ease((s.tick - end) / duration(prev)))) : 0
  return { now, prev, end, enter, leave }
}
