// What the job-security meter shows of the changes it takes. (user, 2026-12-22) "The game can show you your score moving
// in real time, like if you screw something up or get it right." And: "I do like sort of the hour of that undoing, 10 good
// replies." So a change shows as it happens, with its size and what it was for ("−2.5 Skipped a meeting"), and showing as
// Away is one running total that climbs for as long as you are gone, to be read beside what a reply earns. Pure.
import type { GameEvent } from '../../sim/types'

/** Real ms a change stays up, and the Away total once you are back. */
export const SHOW_MS = 2600
/** Changes on show at once: what fits between the top bar and the laptops' work (SecurityCell.css). The rest fold into the last. */
const ROWS = 2
/** What goes on taking a little every second (a system down, the internet) shows each time it has taken this much. */
const DRIP = 1
/** A change that would read 0.0 is none. */
const SEEN = 0.05

export interface Change {
  id: number // new with every change to it: it pops again
  delta: number
  reason: string
  things: number // how many changes it is: the same one over again, or others folded together
  at: number
}
/** One stretch of showing as Away: what it has taken so far. `back`: when you were back, null while you are gone. */
export interface AwayRun {
  total: number
  back: number | null
}
export interface Changes {
  rows: Change[] // newest first
  away: AwayRun | null
  drips: Map<string, number> // by reason: taken since it last showed
  lastId: number
}

export const noChanges = (): Changes => ({ rows: [], away: null, drips: new Map(), lastId: 0 })

/** One event, at `now` (real ms). */
export function hear(c: Changes, ev: GameEvent, now: number): void {
  if (ev.type === 'presence') {
    if (ev.presence === 'away') c.away = { total: 0, back: null }
    else if (c.away) c.away.back = now
    return
  }
  if (ev.type !== 'security') return
  if (!ev.running) return show(c, ev.delta, ev.reason, now)
  if (ev.cause === 'away') {
    c.away ??= { total: 0, back: null }
    c.away.total += ev.delta
    return
  }
  const sum = (c.drips.get(ev.reason) ?? 0) + ev.delta
  const due = Math.abs(sum) >= DRIP
  c.drips.set(ev.reason, due ? 0 : sum)
  if (due) show(c, sum, ev.reason, now)
}

function show(c: Changes, delta: number, reason: string, now: number): void {
  if (Math.abs(delta) < SEEN) return
  forget(c, now)
  const same = c.rows.find((r) => r.reason === reason)
  const row: Change = { id: ++c.lastId, delta: delta + (same?.delta ?? 0), reason, things: 1 + (same?.things ?? 0), at: now }
  c.rows = [row, ...c.rows.filter((r) => r !== same)]
  if (c.rows.length <= ROWS) return
  const rest = c.rows.splice(ROWS - 1)
  const sum = (of: (r: Change) => number) => rest.reduce((n, r) => n + of(r), 0)
  c.rows.push({ id: ++c.lastId, delta: sum((r) => r.delta), reason: REST, things: sum((r) => r.things), at: rest[0]!.at })
}
const REST = 'other things'

/** What has been up long enough goes. */
export function forget(c: Changes, now: number): void {
  c.rows = c.rows.filter((r) => now - r.at < SHOW_MS)
  if (c.away?.back && now - c.away.back >= SHOW_MS) c.away = null
}

/** The words of a change: "Email handled", "Email handled ×3", "4 other things". */
export const wordsOf = ({ reason, things }: Change): string => (reason === REST ? `${things} ${REST}` : things > 1 ? `${reason} ×${things}` : reason)
/** Its size: one digit past the point, unless it is whole. */
export const sizeOf = (abs: number): string => abs.toFixed(1).replace('.0', '')
