// What lies over a playtest of either game: the playtest's own clock and its toasts.
import { on } from './core'
import { cornerToasts, testClock } from './hudText'
import type { BugId, TestState } from './types'

/** Marks an element with the bugs it gives away, for the check that the picture and the count agree (agree.ts). */
export const gives = (bugs: readonly BugId[]) => (bugs.length > 0 ? { 'data-bug': bugs.join(' ') } : {})

/**
 * Marks a panel drawn over the picture with a backing dark or solid enough to hide what is under it: the view passes
 * each as a cover (BuildView screenOf), so a bug that shows only under one does not count.
 */
export const COVER = { 'data-cover': '' }

/**
 * The playtest's own clock, on every build and apart from the build's HUD: the seconds its cap leaves, top centre over
 * the sky (under the mirror on Last Exit), red for the last ten and in hours while timerHours is on; once the goal is
 * reached, that and when it ends. play3-first: a new player's first test ended on a 30 s cap he could not see.
 */
export function TestClock({ s }: { s: TestState }) {
  const c = testClock(s)
  if (s.goalReached || s.closing) {
    return (
      <div className={`bv-left bv-left-done${s.closing?.why === 'held' ? ' bv-left-held' : ''}`} {...COVER}>
        <b>{c.big}</b>
        <span>{c.small}</span>
      </div>
    )
  }
  return (
    <div
      className={`bv-left${c.low ? ' bv-left-low' : ''}${on(s, 'timerHours') ? ' bv-left-hours' : ''}`}
      {...COVER}
      {...gives(on(s, 'timerHours') ? ['timerHours'] : [])}
    >
      <b>{c.big}</b> {c.small}
    </div>
  )
}

export function Toasts({ s }: { s: TestState }) {
  const fresh = cornerToasts(s)
  if (fresh.length === 0) return null
  return (
    <div className="bv-toasts">
      {fresh.map((x, i) => (
        <div key={`${x.t}-${i}`} {...COVER} {...gives(x.bugs ?? [])}>
          {x.text}
        </div>
      ))}
    </div>
  )
}
