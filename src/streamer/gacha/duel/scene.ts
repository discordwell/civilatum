// The duel as one window has it before it: what was called and how it ended, the number in the glass, what he has on, and
// since when he has been waiting. The view steps it once a frame, on its own smooth clock.
import { guiseOf, newDress, stepDress } from './dress'
import type { Dress, Guise } from './dress'
import { newRow } from './glass'
import type { Called, Row } from './glass'
import { coverOf, shown } from './tell'
import type { Cover, Shown } from './tell'
import { CLOSING } from './times'
import type { Side, Tell } from '../types'

/** What the parent says of the duel. */
export interface DuelNow {
  /** What he knows of the next ball, and which one that is. */
  tell: Tell
  ball: number
  /** Right in a row. */
  run: number
  /** How often he has closed the shop today, and when he did last, on the parent's clock, or null. */
  closed: number
  closedAt: number | null
  /** A ball can be called now, as far as the parent goes: the shop is open, the money pays it, and none is on its way. */
  open: boolean
  /** The side called for the ball after the one that falls. */
  early: Side | null
}

/** Who stands there: behind the shutter he makes himself somebody else. */
export const guiseNow = (d: Pick<DuelNow, 'closed' | 'closedAt'>, now: number): Guise =>
  guiseOf(d.closedAt !== null && now - d.closedAt < CLOSING.hit ? d.closed - 1 : d.closed)

export interface DuelScene {
  called: Called | null
  row: Row
  dress: Dress
  /** Nothing falls and nothing is about to: since when he has been waiting for a call. */
  waitsFrom: number | null
  shown: Shown | null
  /** What he hid behind at the last frame, and what he let slip: for their sounds. */
  cover: Cover
  /** When the board last answered a call: the parent's count is behind for a tick after it. Null: the window has only just opened. */
  answeredAt: number | null
}

export const newDuelScene = (): DuelScene => ({
  called: null, row: newRow(), dress: newDress(), waitsFrom: null, shown: null, cover: 'none', answeredAt: null,
})

/** A glance this long before Claude pulls, and back on the board just before he spits. */
const PULL_GLANCE = [0.5, 0.1] as const

export interface Around {
  now: number
  dt: number
  /** A ball is falling or waits in the chute. */
  busy: boolean
  /** What the last ball did to him is over by then. */
  movedTill: number
  /** When Claude pulls next, or null: nobody pulls by himself. */
  pullsAt: number | null
  /** The shop is shut, or a big win has the machine. */
  away: boolean
}

export type DuelSound = 'shades' | 'turns' | 'glint'

/** Moves it on, and says what is to be heard. */
export function stepDuel(s: DuelScene, d: DuelNow, o: Around): DuelSound[] {
  const heard: DuelSound[] = []
  const { now } = o
  // Opened in the middle of a fall, it takes the parent's word; then it counts for itself, and the parent is right in the end.
  const settled = s.answeredAt === null || (now - s.answeredAt > 0.3 && !(s.called && s.called.down === null))
  if (!o.away && settled && s.row.n !== d.run) Object.assign(s.row, { n: d.run, at: now - 9 })
  s.answeredAt ??= now - 9
  // The ten stand till the shutter has come down over them.
  if (d.closedAt !== null && now - d.closedAt >= CLOSING.hit && now - d.closedAt < CLOSING.open) Object.assign(s.row, { n: 0, lost: 0 })
  if (o.busy || o.away || !d.open) s.waitsFrom = null
  else s.waitsFrom ??= now
  const run = s.row.n
  const was = s.shown
  const left = o.pullsAt === null ? 9 : o.pullsAt - now
  if (s.waitsFrom !== null) s.shown = shown(d.tell, run, now - Math.max(s.waitsFrom + 0.1, o.movedTill), d.ball)
  // Claude's balls overlap: a look between two of them, as long as nobody has given Gamblor reason to hide it.
  else if (!o.away && d.open && run < 3 && left < PULL_GLANCE[0] && left > PULL_GLANCE[1]) s.shown = { way: d.tell.looks, much: 1, lies: d.tell.teeth }
  else s.shown = null
  const cover = coverOf(run)
  const { dress } = s
  const turning = dress.turn === 0 || dress.turn === 1
  const waits = s.waitsFrom !== null && now >= o.movedTill
  stepDress(dress, { run, waits, guise: guiseNow(d, now) }, o.dt)
  if (cover === 'shades' && s.cover !== 'shades') heard.push('shades')
  if (turning && dress.turn > 0 && dress.turn < 1) heard.push('turns')
  if (cover === 'shades' && s.shown?.way && !was?.way) heard.push('glint')
  s.cover = cover
  return heard
}

/** A ball he has called is on its way. */
export function takeCall(s: DuelScene, side: Called['side'], now: number): void {
  s.called = { side, at: now, down: null, right: false, middle: false }
  s.waitsFrom = null
}

/** The called ball is down. Returns how many were right before it. */
export function answer(s: DuelScene, o: { side: Called['side']; right: boolean; middle: boolean }, now: number): number {
  const was = s.row.n
  s.called = { side: o.side, at: s.called?.at ?? now - 9, down: now, right: o.right, middle: o.middle }
  s.answeredAt = now
  if (o.right) Object.assign(s.row, { n: was + 1, at: now })
  else Object.assign(s.row, { n: 0, at: now, lost: was, lostAt: now })
  return was
}
