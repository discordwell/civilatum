// Streamer Mode's screens: one per phase of the run. It starts
// the frame ticker and the live stream's keys while mounted.
import { useEffect, useState } from 'react'
import { Login } from '../identity/Login'
import { installChannelApi, useLoggedIn } from '../identity/record'
import { Board, Root } from './Root'
import { SmallWindow } from './SmallWindow'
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
import { startTicker, useGame } from './store'

/**
 * The screen for the run's phase. Publishing is the only end (user, 2026-12-19: "let's not have a time limit or fail
 * state"), so the ending is drawn for a published run alone.
 */
export function PhaseScreen() {
  const s = useGame()
  // Day 1 goes live on the screen it was set up on: chat, the face and what was typed go on.
  const phase = s.clock.phase === 'offline' && s.clock.day === 1 ? 'live' : s.clock.phase
  switch (phase) {
    case 'offline':
      return <Board><Offline /></Board>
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

/**
 * The login first, until this browser has chosen a channel (user, 2026-12-21: "I'd like you to choose your channel
 * name at the beginning"), then the run's screen. The live keys wait behind the login, so its Enter and Esc reach only
 * the login; a stream a reload brought back stays paused behind it. Over all of it stands the card of a window too small to
 * read, once a session unless asked again.
 */
export function App() {
  const loggedIn = useLoggedIn()
  const [anyway, setAnyway] = useState(false)
  const small = useGrid().scale < 1 && !anyway
  useEffect(() => startTicker(), [])
  useEffect(() => (loggedIn ? installKeys() : undefined), [loggedIn])
  useEffect(() => installSenses(), [])
  useEffect(() => installChannelApi(), [])
  return (
    <Root>
      <div style={{ display: 'contents' }} {...(small && { inert: '' })}>
        {/* The login takes the keys as it comes. */}
        {loggedIn ? <PhaseScreen /> : !small && <Login />}
      </div>
      {small && <SmallWindow onAnyway={() => setAnyway(true)} />}
    </Root>
  )
}
