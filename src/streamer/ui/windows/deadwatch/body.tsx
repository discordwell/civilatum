// Deadwatch's window: the match runs here at frame rate and reports once a second as an action; the sim turns the
// reports into what chat sees. The match is kept outside the component, so minimising the window (which unmounts its
// body) pauses it, and restoring it carries on. Unfocused it keeps running and reports idle (SPEC 10): leaving
// Deadwatch on stream while you type elsewhere is the worst thing you can stream.
import { useState } from 'react'
import { MOUSE_SPEED, clampSpeed } from '../../../deadwatch/controls'
import { DeadwatchView, createSession } from '../../../deadwatch/DeadwatchView'
import type { DeadwatchSession } from '../../../deadwatch/DeadwatchView'
import type { DeadwatchState } from '../../../deadwatch/engine'
import type { GameState } from '../../../sim/types'
import { gameOut } from '../../audio/engine'
import { runShift } from '../../keys'
import { act, useGame } from '../../store'
import { isDevSession } from '../../url'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'

let kept: { key: string; session: DeadwatchSession } | null = null

/** Today's match: a new run or a new day deals a fresh one. */
function sessionFor(s: GameState): DeadwatchSession {
  const key = `${s.seed}:${s.clock.day}`
  if (kept?.key !== key) kept = { key, session: createSession((s.seed ^ (s.clock.day * 0x9e3779b1)) | 0) }
  return kept.session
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
