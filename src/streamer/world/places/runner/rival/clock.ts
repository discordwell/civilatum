import { say } from '../../../ride'
import type { State } from '../../../types'
import { LONG } from '../line'
import { encode } from './link'
import type { Me } from './state'
import { EVERY, hereOf, LEAST, MOST, type Here, type Way } from './way'

// The clock runs from the first thread of the rug to the last, for whoever comes off the belt: a fall counts, being set back ends it. While it runs nothing shows it.

/** So many ticks he may be beside the road, and so many metres from one tick to the next: whoever takes a short cut does not ride it. */
const BESIDE = 90, SKIPS = 5, WIDE = 5
const cm = (x: number): number => Math.round(x * 100) / 100
const row = ({ s, u, h, lean, down }: Here): number[] => [cm(s), cm(u), cm(h), cm(lean), Number(down)]
const rowsOf = (n: readonly number[]): Here[] => Array.from({ length: n.length / 5 }, (_, i) => ({ s: n[i * 5]!, u: n[i * 5 + 1]!, h: n[i * 5 + 2]!, lean: n[i * 5 + 3]!, down: n[i * 5 + 4] === 1 }))

const ends = (me: Me): void => void Object.assign(me, { from: -1, rows: [], off: 0 })

/** True in the tick in which he is on it, or down. */
export function clock(me: Me, s: State): 'begins' | 'ends' | null {
  if (s.rail?.id === 'runner.belt') {
    me.belt = s.tick
    if (me.from >= 0) ends(me)
    return null
  }
  if (me.from < 0 && s.tick - me.belt > 1) return null
  const here = s.rail || s.inside || (s.held && s.held !== 'hang') ? null : hereOf(s)
  if (me.from < 0) {
    if (!here || here.s > 4) return null
    Object.assign(me, { from: s.tick, rows: row(here), off: 0 })
    return 'begins'
  }
  const t = s.tick - me.from, was = me.rows.at(-5)!
  me.off = here && Math.abs(here.u) < WIDE + 2 ? 0 : me.off + 1
  const far = here ? Math.abs(here.s - was) : 0
  if (s.rail || s.lost === s.tick || me.off > BESIDE || t > MOST || far > SKIPS * EVERY) return ends(me), null
  if (here && !here.down && here.s >= LONG - 0.01 && t > LEAST) {
    down(me, s, here, t)
    return 'ends'
  }
  // Where nobody can say where he is he is where he was.
  if (t % EVERY === 0) me.rows = [...me.rows, ...(here ? row(here) : me.rows.slice(-5))]
  return null
}

function down(me: Me, s: State, here: Here, t: number): void {
  // The last row stands where the next one would: so far beyond the rug as he goes until then.
  const n = me.rows.length / 5, gone = t - (n - 1) * EVERY
  if (gone) me.rows = [...me.rows, ...row({ ...here, s: here.s + (Math.abs(s.ride.v) / 60) * (EVERY - gone) })]
  const rows = rowsOf(me.rows), way: Way = { ticks: t, hats: s.hats, rows }
  me.before = me.best
  me.best = me.best ? Math.min(me.best, t) : t
  me.last = { tick: s.tick, ticks: t, code: encode(way), falls: rows.filter((r, i) => r.down && !rows[i - 1]?.down).length, hats: s.hats.length }
  ends(me)
  say(s, 'runner-down', 3, s.ride.at, 1, String(t))
}

export const begins = (): Me => ({ belt: -1e6, from: -1, rows: [], off: 0, last: null, best: 0, before: 0, other: null, over: null })
