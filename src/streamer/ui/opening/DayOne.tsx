// Day 1's screen. (user, 2026-12-22) "You log in and you see a window showing what you're streaming and your chat." The
// desk of every other day, with nothing on it yet but those two; under the stream, the one thing to learn now.
import { useEffect } from 'react'
import { playedBefore, rememberPlayed, useChannel } from '../../identity/record'
import { rectPx } from '../../sim/systems/desk'
import { DAY_ONE } from '../../sim/systems/desk/tuning'
import { LESSONS, lessonOf } from '../../sim/systems/intro'
import type { GameState } from '../../sim/types'
import { Desk } from '../desk/Desk'
import { fmtInt, fmtMoney } from '../format'
import { Icon } from '../icons'
import { Senses } from '../live/TopBar'
import { act } from '../store'
import { FaceCheck } from './FaceCheck'
import { Lesson } from './Lesson'
import { SetUp } from './SetUp'
import '../desk/desk.css'
import '../live/live.css'
import './opening.css'

export function DayOne({ s }: { s: GameState }) {
  const learned = s.intro.learned.length >= LESSONS.length
  useEffect(() => {
    if (learned) rememberPlayed()
  }, [learned])
  const live = s.clock.phase === 'live'
  const b = rectPx(DAY_ONE.frame)
  const lesson = lessonOf(s)
  return (
    <div className="sm-screen sm-live d1" data-live={live} data-lesson={lesson ?? undefined}>
      <Bar s={s} />
      <Desk />
      {live ? (
        <>
          <Lesson s={s} />
          <div className="d1-over" style={{ left: b.x, top: b.y, width: b.width, height: b.height }}>
            <FaceCheck s={s} />
          </div>
        </>
      ) : (
        <div className="d1-setup" style={{ left: b.x, top: b.y, width: b.width, height: b.height }}>
          <SetUp onReady={() => act({ type: 'clock/goLive' })} />
        </div>
      )}
    </div>
  )
}

/** Whose channel it is and who is watching. Chat's interest and the money join it when their lesson comes. */
function Bar({ s }: { s: GameState }) {
  const { name } = useChannel()
  const live = s.clock.phase === 'live'
  const n = s.intro.learned.length
  return (
    <header className="d1-bar">
      <b className="d1-name">{name}</b>
      {live ? (
        <>
          <span className="sm-live-pill">
            <span className="dot" />
            LIVE
          </span>
          <span className="d1-fact" title="Viewers">
            <Icon name="eye" />
            {fmtInt(s.audience.viewers)}
          </span>
          {n >= 1 && (
            <span className="d1-fact d1-in">
              Chat's interest
              <span className="sm-interest-bar">
                <i style={{ width: `${Math.max(0, Math.min(100, s.audience.interest))}%` }} />
              </span>
            </span>
          )}
          {n >= LESSONS.indexOf('superchat') && <span className="d1-fact d1-in">{fmtMoney(s.money.balance)}</span>}
        </>
      ) : (
        <span className="d1-off">Offline</span>
      )}
      <span className="sm-bar-gap" />
      {live && <Senses s={s} />}
      {live && n >= LESSONS.length && (
        <button className="d1-link" onClick={() => act({ type: 'clock/endStream' })}>
          End stream
        </button>
      )}
      {!live && playedBefore() && (
        <button className="d1-link" onClick={() => act({ type: 'clock/skipTutorial' })}>
          Skip the tutorial
        </button>
      )}
    </header>
  )
}
