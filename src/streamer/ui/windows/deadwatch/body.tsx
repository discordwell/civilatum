// Deadwatch's window: the match runs here at frame rate and reports once a second as an action; the sim turns the
// reports into what chat sees. The match is kept outside the component, so taking it off the stream (which unmounts its
// body) pauses it, and putting it back carries on. Unfocused it keeps running and reports idle (SPEC 10): leaving
// Deadwatch on stream while you type elsewhere is the worst thing you can stream.
import { useEffect, useState } from 'react'
import { MOUSE_SPEED, clampSpeed } from '../../../deadwatch/controls'
import { opensOn } from '../../../deadwatch/days'
import { DeadwatchView, createSession } from '../../../deadwatch/DeadwatchView'
import type { DeadwatchSession } from '../../../deadwatch/DeadwatchView'
import { MAX_HP, backToStart, endMatch, newDay, rest, restartRound } from '../../../deadwatch/engine'
import type { DeadwatchState } from '../../../deadwatch/engine'
import { dayOne, heldFor } from '../../../sim/dayOne'
import { titleUp } from '../../../sim/systems/build'
import { deadWait } from '../../../sim/systems/deadwatch'
import { lessonDue, lessonsOver } from '../../../sim/systems/intro'
import { computerOff } from '../../../sim/systems/happening/off'
import { gameWaits } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { gameOut } from '../../audio/engine'
import { filmed, installFootage } from '../../footage'
import { runShift } from '../../keys'
import { act, useGame } from '../../store'
import { isDevSession, urlFixture } from '../../url'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'
import { setMatch } from './now'

installFootage()

let kept: { seed: number; day: number; session: DeadwatchSession; learned: number } | null = null

/**
 * The run's match: a match is longer than a day's play of it, so it goes on from one day to the next. A page opened on
 * a saved run begins a new match, the streak as it was.
 */
function sessionFor(s: GameState): DeadwatchSession {
  if (kept?.seed !== s.seed) {
    const session = createSession((s.seed ^ (s.clock.day * 0x9e3779b1)) | 0, s.deadwatch.streak, opensOn(s.clock.day))
    kept = { seed: s.seed, day: s.clock.day, session, learned: s.intro.learned.length }
    endSoon(session)
  }
  if (kept.day !== s.clock.day) {
    kept.day = s.clock.day
    kept.session.mouse = false // a day begins with the mouse on the desk
    newDay(kept.session.match, opensOn(s.clock.day))
  }
  return kept.session
}

/**
 * Day 1's lessons and the match under them: nobody goes down before the last of them, and each hands it back with full health.
 * They come between two waves, and the next wave comes after them. Whoever took too long over one is given it again from its
 * start, after the lesson about your face, which took the match off the stream; a name only holds it still.
 */
function teach(s: GameState): void {
  const { match } = kept!.session
  const mercy = dayOne(s) && !lessonsOver(s)
  if (match.mercy && !mercy) match.player.hp = MAX_HP // from here on it counts, so it starts even
  match.mercy = mercy
  rest(match, lessonDue(s))
  const n = s.intro.learned.length
  if (n === kept!.learned) return
  kept!.learned = n
  if (n < 2 || match.phase === 'intro' || match.ending) return
  if (n === 2) (match.phase === 'over' ? backToStart : restartRound)(match)
  match.player.hp = MAX_HP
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
  teach(s)
  const held = heldFor(s)
  useEffect(() => {
    setMatch(session.match)
    return () => setMatch(null)
  }, [session])
  const [speed, setSpeed] = useState(() => (mouseSpeed ??= savedSpeed()))
  return (
    <>
      <DeadwatchView
        seed={session.match.seed}
        session={session}
        paused={s.clock.phase !== 'live' || s.clock.paused}
        // A new build's title is over it too: nobody bites him behind that. (Health 70, then 16, when it had gone: a stranger, 2026-12-29.)
        held={held > 0 || computerOff(s) || titleUp(s) !== null}
        types={focused && s.senses.line.open !== null}
        waits={gameWaits(s) || deadWait(s)}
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
        onDrawn={(canvas) => filmed('deadwatch', canvas)}
        onReport={(report) => act({ type: 'deadwatch/report', report })}
      />
      <Held sec={held} />
    </>
  )
}

/** Over a match that a lesson holds: dark while the name is not said, then the count-in. */
function Held({ sec }: { sec: number }) {
  if (sec <= 0) return null
  const counts = Number.isFinite(sec)
  return (
    <div className={`d1-held${counts ? ' in' : ''}`}>
      {counts && <b key={Math.ceil(sec)}>{Math.ceil(sec)}</b>}
    </div>
  )
}
