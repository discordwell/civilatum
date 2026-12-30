import { say } from '../../../ride'
import type { State } from '../../../types'
import { LONG } from '../line'
import { encode } from './link'
import type { Me } from './state'
import { EVERY, hereOf, LEAST, MOST, type Here, type Way } from './way'

// The clock runs from the first thread of the rug to the last, for whoever comes off the belt. A fall counts, and so does whatever he does beside the road, if he comes back to it near where
// he left it. Whoever is set back, or cuts off a bend, has no time: then socks with nothing on them hang there, for whoever has come down wants to be told. While it runs nothing shows it.

/** So many ticks beside the road, and he has gone somewhere else; and so many metres farther on he may come back to it, and so many more for each tick: whoever rolls along beside it has cut off nothing. */
const GONE = 60 * 25, FARTHER = 4.5, ALONG = 14 / 60
const cm = (x: number): number => Math.round(x * 100) / 100
const row = ({ s, u, h, lean, down }: Here): number[] => [cm(s), cm(u), cm(h), cm(lean), Number(down)]
const rowsOf = (n: readonly number[]): Here[] => Array.from({ length: n.length / 5 }, (_, i) => ({ s: n[i * 5]!, u: n[i * 5 + 1]!, h: n[i * 5 + 2]!, lean: n[i * 5 + 3]!, down: n[i * 5 + 4] === 1 }))

const ends = (me: Me): void => void Object.assign(me, { from: -1, rows: [], off: 0, none: false })

/** Says so in the tick in which he is on it, and in which he is down. */
export function clock(me: Me, s: State): 'begins' | 'ends' | null {
  // Nobody plays: it is nobody's time.
  if (s.auto) return ends(me), null
  if (s.rail?.id === 'runner.belt') {
    me.belt = s.tick
    if (me.from >= 0) ends(me)
    return null
  }
  if (me.from < 0 && s.tick - me.belt > 1) return null
  const here = s.rail || s.inside || (s.held && s.held !== 'hang') ? null : hereOf(s)
  if (me.from < 0) {
    if (!here || here.s > 4) return null
    ends(me)
    Object.assign(me, { from: s.tick, rows: row(here) })
    return 'begins'
  }
  const t = s.tick - me.from, off = me.off
  me.off = here ? 0 : off + 1
  if (s.rail || me.off > GONE || t > MOST) return ends(me), null
  me.none ||= s.lost === s.tick || (!!here && here.s > me.rows.at(-5)! + FARTHER + off * ALONG)
  if (here && off) back(me, here, off)
  if (here && !here.down && here.s >= LONG - 0.01 && t > LEAST) {
    down(me, s, here, t)
    return 'ends'
  }
  // Beside the road he is where he left it, until one knows where he comes back.
  if (t % EVERY === 0) me.rows = [...me.rows, ...(here ? row(here) : me.rows.slice(-5))]
  return null
}
/** He is on it again: meanwhile he has gone from there to here. */
function back(me: Me, here: Here, off: number): void {
  const n = Math.floor(off / EVERY), all = rowsOf(me.rows), from = all.at(-n - 1), mix = (a: number, b: number, k: number): number => a + ((b - a) * k) / (n + 1)
  if (from) me.rows = all.flatMap((r, i) => { const k = i - (all.length - n - 1); return row(k > 0 ? { ...from, s: mix(from.s, here.s, k), u: mix(from.u, here.u, k), h: mix(from.h, here.h, k) } : r) })
}

function down(me: Me, s: State, here: Here, t: number): void {
  say(s, 'runner-down', 3, s.ride.at, 1, String(t))
  if (me.none) {
    me.last = { tick: s.tick, ticks: 0, code: null, falls: 0, hats: 0 }
    return ends(me)
  }
  // The last row stands where the next one would: so far beyond the rug as he goes until then.
  const n = me.rows.length / 5, gone = t - (n - 1) * EVERY
  if (gone) me.rows = [...me.rows, ...row({ ...here, s: here.s + (Math.abs(s.ride.v) / 60) * (EVERY - gone) })]
  const rows = rowsOf(me.rows), way: Way = { ticks: t, hats: s.hats, rows }
  me.before = me.best
  me.best = me.best ? Math.min(me.best, t) : t
  me.last = { tick: s.tick, ticks: t, code: encode(way), falls: rows.filter((r, i) => r.down && !rows[i - 1]?.down).length, hats: s.hats.length }
  ends(me)
}

export const begins = (): Me => ({ belt: -1e6, from: -1, rows: [], off: 0, none: false, last: null, best: 0, before: 0, other: null, over: null })
