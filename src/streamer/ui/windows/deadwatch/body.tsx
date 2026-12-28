// Deadwatch's window: the match runs here at frame rate and reports once a second as an action; the sim turns the
// reports into what chat sees. The match is kept outside the component, so taking it off the stream (which unmounts its
// body) pauses it, and putting it back carries on. Unfocused it keeps running and reports idle (SPEC 10): leaving
// Deadwatch on stream while you type elsewhere is the worst thing you can stream.
import { useState } from 'react'
import { MOUSE_SPEED, clampSpeed } from '../../../deadwatch/controls'
import { DeadwatchView, createSession } from '../../../deadwatch/DeadwatchView'
import type { DeadwatchSession } from '../../../deadwatch/DeadwatchView'
import { endMatch, newDay } from '../../../deadwatch/engine'
import type { DeadwatchState } from '../../../deadwatch/engine'
import { titleUp } from '../../../sim/systems/build'
import type { GameState } from '../../../sim/types'
import { gameOut } from '../../audio/engine'
import { runShift } from '../../keys'
import { act, useGame } from '../../store'
import { isDevSession, urlFixture } from '../../url'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'

let kept: { seed: number; day: number; session: DeadwatchSession } | null = null

/**
 * The run's match: a match is longer than a day's play of it, so it goes on from one day to the next. A page opened on
 * a saved run begins a new match, the streak as it was.
 */
function sessionFor(s: GameState): DeadwatchSession {
  if (kept?.seed !== s.seed) {
    kept = { seed: s.seed, day: s.clock.day, session: createSession((s.seed ^ (s.clock.day * 0x9e3779b1)) | 0, s.deadwatch.streak) }
    endSoon(kept.session)
  }
  if (kept.day !== s.clock.day) {
    kept.day = s.clock.day
    newDay(kept.session.match)
  }
  return kept.session
}

/** ?fixture=victory and ?fixture=defeat: the match is won, or lost, two seconds after the page opens on it. */
function endSoon({ match }: DeadwatchSession): void {
  const fixture = urlFixture()
  if (fixture !== 'victory' && fixture !== 'defeat') return
  setTimeout(() => match.ending ?? endMatch(match, fixture === 'victory'), 2000)
}

const SPEED_KEY = 'streamer/deadwatch/mouse'

function savedSpeed(): number {
  try {
    const v = globalThis.localStorage?.getItem(SPEED_KEY)
    return v === null || v === undefined ? MOUSE_SPEED.usual : clampSpeed(Number(v))
  } catch {
    return MOUSE_SPEED.usual
  }
}

function saveSpeed(v: number): void {
  if (isDevSession()) return
  try {
    globalThis.localStorage?.setItem(SPEED_KEY, String(v))
  } catch {
    // Blocked storage: the speed holds until the page is left.
  }
}

let mouseSpeed: number | null = null

declare global {
  interface Window {
    /** Today's match, for a script on a dev page (url.ts) that measures or photographs it. */
    __deadwatchMatch?: () => DeadwatchState | undefined
  }
}
if (typeof window !== 'undefined' && isDevSession()) window.__deadwatchMatch = () => kept?.session.match

export default function DeadwatchBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const session = sessionFor(s)
  const [speed, setSpeed] = useState(() => (mouseSpeed ??= savedSpeed()))
  return (
    <DeadwatchView
      seed={session.match.seed}
      session={session}
      paused={s.clock.phase !== 'live' || s.clock.paused}
      // A new build's title is over it: the next wave waits, with the hands still on it.
      until={titleUp(s) ? session.match.t : undefined}
      focus={focused}
      cover={camCover(s, pane)}
      sound={gameOut}
      mouseSpeed={speed}
      onMouseSpeed={(v) => {
        mouseSpeed = v
        setSpeed(v)
        saveSpeed(v)
      }}
      onRun={runShift}
      onReport={(report) => act({ type: 'deadwatch/report', report })}
    />
  )
}
