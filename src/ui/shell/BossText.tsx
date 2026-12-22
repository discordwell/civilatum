// (user, 2026-11-29) "so let's make the threats less of an unmistakeable thing. When I got fired it was a fucking
// surprise, so it gets to be a bit of a surprise for the player as well. They get a text message from their boss at
// every threshold, with the final one being a notification that they've been put on a performance improvement plan."
// A text from your boss (sim job/boss.ts) lands on your phone wherever you are: a small notification drops over the
// HUD's heat and Civilatum cells, buzzes, and goes after a few seconds. It sits in the HUD's band, so it never covers
// the view under it: a prompt, the doorway's bubble, a shop, a laptop's work, the knock band. It takes no click.
// The phone (P) keeps the history.
import { BOSS, BOSS_TEXTS, CALENDAR } from '../../content/boss'
import { HR } from '../../content/hr'
import type { BossText, GameState } from '../../sim/types'
import { cx } from '../kit'
import { useGame } from '../store'
import './BossText.css'

/** Real seconds a text stays up, counted on the sim's clock: it waits out a pause with the game. */
export const SHOW_SEC = 6
/** The last part of SHOW_SEC, in which it slides back up. */
export const LEAVE_SEC = 0.4

/** The text your phone is showing now, if any: today's newest, for SHOW_SEC after it arrived. */
export function bossNotice(s: GameState): BossText | null {
  const t = s.job.boss.texts.at(-1)
  if (!t || s.clock.phase !== 'day' || t.day !== s.clock.day) return null
  const age = s.clock.elapsedSec - t.sec
  return age >= 0 && age < SHOW_SEC ? t : null
}

/** Who a text is from: your boss, or with a file open HR (user, 2026-12-22). */
export const senderOf = (t: BossText): typeof BOSS | typeof HR | typeof CALENDAR => (t.kind === 'calendar' ? CALENDAR : t.kind in BOSS_TEXTS ? BOSS : HR)

export function BossTextBanner() {
  const s = useGame()
  const t = bossNotice(s)
  if (!t) return null
  const from = senderOf(t)
  const leaving = s.clock.elapsedSec - t.sec >= SHOW_SEC - LEAVE_SEC
  return (
    <div key={t.id} className={cx('bt', leaving && 'bt-leaving')} role="status" aria-label={`Text from ${from.name}: ${t.text}`}>
      <span className="bt-face" aria-hidden="true">
        {from.initials}
        <i className="bt-app" />
      </span>
      <span className="bt-body" aria-hidden="true">
        <span className="bt-head">
          <b>{from.name}</b>
          <small>now</small>
        </span>
        <span className="bt-text">{t.text}</span>
      </span>
    </div>
  )
}
