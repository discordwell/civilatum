// What lies over a playtest of either game: the playtest's own clock, its toasts and its end card.
import { BUGS } from './bugs'
import { configOf, on } from './core'
import { cornerToasts, testClock, thousands } from './hudText'
import { FEATURES } from './ladder'
import { isClimb, playtestReport } from './playtest'
import type { BugId, PlayState, TestState } from './types'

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
 * reached, that the stamps are kept and what Esc does. play3-first: a new player's first test ended on a 30 s cap he could not see, having driven past the
 * green pad; play3-season: nothing said a reached goal was safe.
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
        <div key={`${x.t}-${i}`} className={x.text.startsWith('Bug noted') ? 'bv-toast-bug' : ''} {...COVER} {...gives(x.bugs ?? [])}>
          {x.text}
        </div>
      ))}
    </div>
  )
}

/**
 * The end card's type, set out of sight while the build runs. The first text a page sets in a font pays to find that
 * font (Baseplate's Courier New: 1.3 to 8.3 ms), and Baseplate draws no other text, so without this its end card paid
 * for it in the frame the playtest ended.
 */
export function OverCardType() {
  return (
    <div className="bv-over bv-over-type" aria-hidden="true">
      <h3>A</h3>
      <p>
        <b>A</b> A
      </p>
    </div>
  )
}

export function OverCard({ s }: { s: PlayState }) {
  const r = playtestReport(s)
  if (s.build === 'baseplate') {
    return (
      <div className="bv-over">
        <h3>There is nothing to play yet</h3>
        <p className="bv-dim">An empty baseplate. Build something first.</p>
      </div>
    )
  }
  // A score or a distance does not end the drive, so a playtest that reached its goal may still end by the tank or the
  // storm: the card leads with the goal, and says how the drive ended after it (verify-builds2-w3e-r1: Last Exit 1.0
  // reached its safe zone at 1,500 m and the card said only "Out of gas").
  const ended = {
    goal: 'Goal reached',
    time: 'Out of time',
    fuel: 'Out of gas',
    storm: 'The storm caught you',
    quit: 'Playtest stopped',
    held: 'Test done: a filed bug holds the car',
  }[r.endReason]
  const after = {
    goal: '',
    time: '',
    fuel: ', then out of gas',
    storm: ', then the storm caught you',
    quit: '',
    held: ', then a filed bug held the car',
  }[r.endReason]
  const found = r.bugs.filter((b) => b.found)
  const missed = r.bugs.filter((b) => !b.found && b.sightings > 0)
  return (
    <div className="bv-over">
      <h3>{r.goalReached ? 'Goal reached' : ended}</h3>
      <p className="bv-dim">
        {r.seconds}s of play, {thousands(r.distance)} m {isClimb(s) ? 'up' : configOf(s).world === 'highway' ? 'from home' : 'driven'}
        {r.score !== 0 ? `, score ${thousands(r.score)}` : ''}
        {r.goalReached ? after : ''}
      </p>
      <p>
        <b>Stamped</b> {r.stamped.length > 0 ? r.stamped.map((f) => FEATURES[f].name).join(', ') : 'nothing yet'}
      </p>
      {found.length > 0 && (
        <p>
          <b>Found</b> {found.map((b) => BUGS[b.id].name).join('; ')}
        </p>
      )}
      {missed.length > 0 && (
        <p className="bv-missed">
          <b>Seen, not reported</b> {missed.map((b) => BUGS[b.id].name).join('; ')}
        </p>
      )}
    </div>
  )
}
