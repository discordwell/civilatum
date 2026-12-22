// Streamer Mode's screens on the fixed 1440x900 Stage (look.md section 1): one screen per phase of the run. It starts
// the frame ticker and the live stream's keys while mounted.
import { useEffect, useState } from 'react'
import { fitStage } from '../../ui/kit/Stage'
import { Login } from '../identity/Login'
import { installChannelApi, useLoggedIn } from '../identity/record'
import { Root } from './Root'
import { installKeys } from './keys'
import { LiveScreen } from './live/LiveScreen'
import { DayOne } from './opening/DayOne'
import { Offline } from './opening/Offline'
import { EndingScreen } from './screens/EndingScreen'
import { Paused } from './screens/Screens'
import { SummaryScreen } from './screens/SummaryScreen'
import { installSenses } from './senses/bridge'
import { pauseStream, startTicker, useGame } from './store'

/** Below this stage scale chat's 12 px text comes out under 9 px: the desk asks for a bigger window (look.md 1). */
export const MIN_READABLE_SCALE = 0.72

/**
 * The screen for the run's phase. Publishing is the only end (user, 2026-12-19: "let's not have a time limit or fail
 * state"), so the ending is drawn for a published run alone (save.ts turns an older build's lost run into a bench).
 */
export function PhaseScreen() {
  const s = useGame()
  switch (s.clock.phase) {
    case 'bench':
      return s.clock.day === 1 ? <DayOne s={s} /> : <Offline />
    case 'live':
      return (
        <>
          {s.clock.day === 1 ? <DayOne s={s} /> : <LiveScreen />}
          {s.clock.paused && <Paused s={s} />}
        </>
      )
    case 'summary':
      return <SummaryScreen />
    case 'won':
      return <EndingScreen />
  }
}

/** A window too small to read the desk in pauses the stream and says so, once a session unless asked again. */
function SmallWindow() {
  const [small, setSmall] = useState(false)
  const [anyway, setAnyway] = useState(false)
  useEffect(() => {
    const check = (): void => setSmall(fitStage(window.innerWidth, window.innerHeight).scale < MIN_READABLE_SCALE)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  const show = small && !anyway
  useEffect(() => {
    if (show) pauseStream()
  }, [show])
  if (!show) return null
  return (
    <div className="sm-screen sm-paused">
      <div className="sm-card">
        <h1>Too small</h1>
        <p className="sm-lede">
          This desk needs a bigger window. Make it bigger, or open it on a computer with a keyboard.
        </p>
        <button className="sm-btn" onClick={() => setAnyway(true)}>
          Play anyway
        </button>
      </div>
    </div>
  )
}

/**
 * The login first, until this browser has chosen a channel (user, 2026-12-21: "I'd like you to choose your channel
 * name at the beginning"), then the run's screen. The live keys wait behind the login, so its Enter and Esc reach only
 * the login; a stream a reload brought back stays paused behind it.
 */
export function App() {
  const loggedIn = useLoggedIn()
  useEffect(() => startTicker(), [])
  useEffect(() => (loggedIn ? installKeys() : undefined), [loggedIn])
  useEffect(() => installSenses(), [])
  useEffect(() => installChannelApi(), [])
  return (
    <Root>
      {loggedIn ? <PhaseScreen /> : <Login />}
      <SmallWindow />
    </Root>
  )
}
