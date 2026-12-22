// Deadwatch's window: the match runs here at frame rate and reports once a second as an action; the sim turns the
// reports into what chat sees. The match is kept outside the component, so minimising the window (which unmounts its
// body) pauses it, and restoring it carries on. Unfocused it keeps running and reports idle (SPEC 10): leaving
// Deadwatch on stream while you type elsewhere is the worst thing you can stream.
import { DeadwatchView, createSession } from '../../../deadwatch/DeadwatchView'
import type { DeadwatchSession } from '../../../deadwatch/DeadwatchView'
import type { GameState } from '../../../sim/types'
import { act, useGame } from '../../store'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'

/** Seconds of play in a round: a burst of 60 to 90 s, not a home (stream.md 11). */
const ROUND_SEC = 90

let kept: { key: string; session: DeadwatchSession } | null = null

/** Today's match: a new run or a new day deals a fresh one. */
function sessionFor(s: GameState): DeadwatchSession {
  const key = `${s.seed}:${s.clock.day}`
  if (kept?.key !== key) kept = { key, session: createSession((s.seed ^ (s.clock.day * 0x9e3779b1)) | 0, ROUND_SEC) }
  return kept.session
}

export default function DeadwatchBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const session = sessionFor(s)
  return (
    <DeadwatchView
      seed={session.match.seed}
      session={session}
      paused={s.clock.phase !== 'live' || s.clock.paused}
      focus={focused}
      cover={camCover(s, pane)}
      onReport={(report) => act({ type: 'deadwatch/report', report })}
    />
  )
}
