// The pink slip on your desk when you have been gone a while: how long, and who wanted you. (user, 2026-12-22) "you do have to
// deal with things that have come up during your time away." It covers nothing you work on and takes no click.
import type { CSSProperties } from 'react'
import type { GameState } from '../../sim/types'
import { cx } from '../kit'
import type { Slip } from './model'
import './WhileOut.css'

/** One thing lands every this many ms, with its ding. */
export const LAND_MS = 95
/** How long the slip stays, on the sim's clock. */
const SHOW_SEC = 4.5

function spell(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return h === 0 ? `${m} min` : m === 0 ? `${h} hr` : `${h} hr ${m} min`
}

export function WhileOut({ s, slip }: { s: GameState; slip: Slip | null }) {
  const age = slip ? s.clock.elapsedSec - slip.at : Infinity
  if (!slip || age < 0 || age >= SHOW_SEC) return null
  const rows: [string, number][] = [
    ['Emailed', slip.emailed],
    ['Messaged', slip.messaged],
    ['Hacked', slip.hacked],
    ['Met without you', slip.met],
  ]
  const ticked = rows.filter(([, n]) => n > 0)
  return (
    <aside className={cx('wo', age > SHOW_SEC - 0.4 && 'wo-leaving')} role="status">
      <h4>WHILE YOU WERE OUT</h4>
      <p>{spell(slip.minutes)}</p>
      <ul>
        {ticked.map(([what, n], i) => (
          <li key={what} style={{ ['--i' as string]: i } as CSSProperties}>
            <i className="wo-box wo-on" />
            {what}
            <b>{n}</b>
          </li>
        ))}
        <li style={{ ['--i' as string]: ticked.length } as CSSProperties}>
          <i className="wo-box" />
          Nobody needed you
        </li>
      </ul>
    </aside>
  )
}
