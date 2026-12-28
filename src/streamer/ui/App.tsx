// Streamer Mode's screens: one per phase of the run. It starts
// the frame ticker and the live stream's keys while mounted.
import { useEffect, useState } from 'react'
import { Login } from '../identity/Login'
import { installChannelApi, useLoggedIn } from '../identity/record'
import { Board, Root } from './Root'
import { useGrid } from './desk/grid'
import { installKeys } from './keys'
import { LiveScreen } from './live/LiveScreen'
import { DayOne } from './opening/DayOne'
import { Offline } from './opening/Offline'
import { EndingScreen } from './screens/EndingScreen'
import { Paused } from './screens/Screens'
import { SummaryScreen } from './screens/SummaryScreen'
import { GearCheck } from './senses/GearCheck'
import { installSenses } from './senses/bridge'
import { gearOpen } from './senses/gearOpen'
import { pauseStream, startTicker, useGame } from './store'

/**
 * The screen for the run's phase. Publishing is the only end (user, 2026-12-19: "let's not have a time limit or fail
 * state"), so the ending is drawn for a published run alone.
 */
export function PhaseScreen() {
  const s = useGame()
  switch (s.clock.phase) {
    case 'offline':
      return s.clock.day === 1 ? <DayOne s={s} /> : <Board><Offline /></Board>
    case 'live': {
      const gear = gearOpen()
      return (
        <>
          {/* Behind the pause card and the gear check nothing can be pressed, and Tab stays on them. */}
          <div style={{ display: 'contents' }} {...(s.clock.paused && { inert: '' })}>
            {s.clock.day === 1 ? <DayOne s={s} /> : <LiveScreen />}
          </div>
          {s.clock.paused && (gear ? <GearCheck s={s} on={gear} /> : <Paused s={s} />)}
        </>
      )
    }
    case 'summary':
      return <SummaryScreen />
    case 'won':
      return <Board><EndingScreen /></Board>
  }
}

/** A window too small to read the desk in pauses the stream and says so, once a session unless asked again. */
function SmallWindow() {
  const small = useGrid().scale < 1
  const [anyway, setAnyway] = useState(false)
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
