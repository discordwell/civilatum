// Day 1's screen. (user, 2026-12-22) "You log in and you see a window showing what you're streaming and your chat." The
// desk of every other day, with nothing on it yet but those two; under the stream, the one thing to learn now.
import { useEffect, useLayoutEffect } from 'react'
import { playedBefore, rememberPlayed, useChannel } from '../../identity/record'
import { isGamePane, shownOn } from '../../sim/systems/desk'
import { LESSONS, allLearned, lessonOf, lessonsOver } from '../../sim/systems/intro'
import type { GameState } from '../../sim/types'
import { Desk } from '../desk/Desk'
import { fillDesk } from '../desk/grid'
import { useAlt } from '../desk/useAlt'
import { fmtInt } from '../format'
import { dress } from '../live/LiveScreen'
import { Clock, Interest, Live, Money, Senses, Viewers } from '../live/TopBar'
import { act } from '../store'
import { Lesson, teaching } from './Lesson'
import { SetUp } from './SetUp'
import './opening.css'

export function DayOne({ s }: { s: GameState }) {
  const learned = allLearned(s)
  useEffect(() => {
    if (learned) rememberPlayed()
  }, [learned])
  const live = s.clock.phase === 'live'
  const alt = useAlt(live && !s.clock.paused)
  const lesson = lessonOf(s)
  // While there is nothing to say, the game has the line's room. Once everything is said the other game waits there, as on every other day: two of three
  // strangers wanted it and found no way (2026-12-29).
  const over = live && lessonsOver(s)
  const playing = shownOn(s.desk).some(isGamePane)
  const fills = live && playing && !over && !teaching(s)
  useLayoutEffect(() => {
    fillDesk(fills)
    return () => fillDesk(false)
  }, [fills])
  const goLive = (): void => act({ type: 'clock/goLive' })
  const { className, style } = dress(s)
  return (
    <div className={`${className} d1`} style={style} data-live={live} data-lesson={lesson ?? undefined}>
      <Desk
        s={s}
        bar={<Bar s={s} />}
        alt={alt}
        under={!live ? <span /> : over ? undefined : <Lesson s={s} />}
        over={!live && <SetUp onReady={goLive} />}
      />
    </div>
  )
}

/** Whose channel it is and who is watching. Chat's interest and the money join it when their lesson comes. */
function Bar({ s }: { s: GameState }) {
  const { name } = useChannel()
  const live = s.clock.phase === 'live'
  const n = s.intro.learned.length
  return (
    <header className="sm-bar">
      {live ? (
        <>
          <Live s={s} />
          {n >= 1 && (
            <span className="d1-in">
              <Interest s={s} />
            </span>
          )}
          <Viewers s={s} />
          {n >= LESSONS.indexOf('superchat') && (
            <span className="d1-in">
              <Money s={s} />
            </span>
          )}
        </>
      ) : (
        <>
          <b className="d1-name">{name}</b>
          <span className="d1-off">Offline. {fmtInt(s.audience.fans)} waiting.</span>
        </>
      )}
      <span className="sm-bar-say" />
      {live && (
        <span className="sm-bar-gear">
          <Senses s={s} />
        </span>
      )}
      {live && lessonsOver(s) && (
        <>
          <button className="d1-link" onClick={() => act({ type: 'clock/endStream' })}>
            End stream
          </button>
          <span className="d1-in">
            <Clock s={s} />
          </span>
        </>
      )}
      {!live && playedBefore() && (
        <button className="d1-link" onClick={() => act({ type: 'clock/skipTutorial' })}>
          Skip the tutorial
        </button>
      )}
    </header>
  )
}
