// The improvement plan's video conference, over the whole board. What you see first is the point of each part of it:
// joining, yourself; then her, talking to you; then, once she shares, the slide with her beside it. Whoever speaks has
// the big tile. The words stand in one band that never moves, with room for three rows, and no slide goes under it.
// (user, 2026-12-22) "It's a video conference and you have to call in and then when you click, this is just like
// somebody talking to you."
import { useEffect, useMemo, useRef, useState } from 'react'
import { BOSS } from '../../../content/boss'
import { DECK, HR, HR_MEETING, NO_QUESTIONS } from '../../../content/hr'
import { sfx } from '../../audio'
import { Kbd, cx } from '../../kit'
import type { CallProps } from '../look'
import { useCall } from '../useCall'
import type { CallView } from '../useCall'
import type { CallScript } from '../script'
import { actPatrice, visemeOf, youDo } from './acting'
import { Caption } from './Caption'
import { Deck } from './deck/Deck'
import { deckOf, useMoving } from './deck/cues'
import { HarrietVideo } from './Harriet'
import { PatriceVideo } from './PatriceRoom'
import { YouVideo } from './You'
import './HrCall.css'

export function HrCall({ script, onEnd }: CallProps) {
  const c = useCall(script, onEnd)
  const joining = c.stage === 'joining'
  const deck = joining ? null : deckOf(script, c)
  const moving = useMoving(deck, c)
  const { gaze, mood, hands } = actPatrice(script, c, moving)
  const acting = useMemo(() => ({ gaze, mood, hands }), [gaze, mood, hands])
  const boss = !joining && c.line.who === 'boss'
  const asking = c.stage === 'questions'
  const viseme = visemeOf(c.line.text, c.said, c.talking)
  const stopped = useStopped(deck !== null)
  // She stops sharing to let you go, and then there is only her face.
  const close = stopped && script.passed === false
  const layout = joining ? 'join' : asking ? 'chat' : deck === null ? 'solo' : boss ? 'boss' : 'share'
  // Today's bar at her second meeting, from her first word about it until it stops.
  const watching = c.line.hold !== undefined && (c.talking || c.held)
  return (
    <div
      className={cx('oc', `oc-${layout}`, watching && 'oc-watch', close && 'oc-close', c.held && 'oc-held', !c.ready && 'oc-keys-wait')}
      onClick={c.next}
      role="dialog"
      aria-label={`Video call with ${HR.name}, ${HR.title}`}
    >
      <Bar script={script} skip={c.skip} />

      <div className={cx('oc-tile oc-patrice', !joining && !boss && c.talking && 'oc-speaking')}>
        {/* Drawn afresh once she stops sharing: her picture is twice the size then, and a moving drawing keeps the grain
            it started with. */}
        {!joining && (
          <PatriceVideo key={stopped ? 'after' : 'before'} acting={acting} viseme={boss ? 'rest' : viseme} nth={script.nth} />
        )}
        <Plate name={HR.first} />
      </div>
      <div className={cx('oc-tile oc-harriet', boss && c.talking && 'oc-speaking')}>
        {boss ? (
          <HarrietVideo viseme={viseme} />
        ) : (
          <span className="oc-off">
            <b>{BOSS.initials}</b>
          </span>
        )}
        <Plate name={BOSS.name.split(' ')[0]!} />
      </div>
      <div className="oc-tile oc-you">
        <YouVideo doing={youDo(script, c)} />
        <Plate name="You" muted />
      </div>

      {deck !== null && (
        <section className="oc-shared">
          <p>
            <SharedIcon />
            {HR.first} is sharing: {DECK.file}
          </p>
          <Deck script={script} c={c} deck={deck} watching={watching} />
        </section>
      )}
      {stopped && <p className="oc-stopped">{HR.first} has stopped sharing</p>}
      {asking && <Chat script={script} c={c} />}

      {joining ? (
        <Caption who="Conferral" title="" text="Joining. Your camera is on." said="Joining. Your camera is on." />
      ) : (
        <Caption
          who={boss ? BOSS.name : HR.name}
          title={boss ? BOSS.title : HR.title}
          text={c.line.text}
          said={c.said}
          go={c.talking ? 'talking' : asking || c.held ? null : 'waiting'}
        />
      )}
    </div>
  )
}

/** She was sharing, and now she is not. */
function useStopped(sharing: boolean): boolean {
  const was = useRef(false)
  if (sharing) was.current = true
  return was.current && !sharing
}

/** The conference's own bar: which call this is, that it is on the record, and the way straight to the terms. */
function Bar({ script, skip }: { script: CallScript; skip: (() => void) | null }) {
  return (
    <header className="oc-top">
      <b>Conferral</b>
      <span>{script.about === 'phone' ? '' : HR_MEETING[script.about]}</span>
      <p className="oc-class">Unclassified // For official use only</p>
      <span className="oc-rec">Recording</span>
      <Elapsed />
      {skip && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            skip()
          }}
        >
          Skip <Kbd k="Escape" size="sm" />
        </button>
      )}
    </header>
  )
}

function SharedIcon() {
  return (
    <svg viewBox="0 0 20 16" aria-hidden="true">
      <path d="M1.5 1.5 h17 v11 h-17 Z M7 15 h6 M10 10 V4.6 M7.4 7 L10 4.4 L12.6 7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Elapsed() {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setSec((n) => n + 1), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span className="oc-elapsed">
      {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
    </span>
  )
}

function Plate({ name, muted = false }: { name: string; muted?: boolean }) {
  return (
    <span className="oc-plate">
      {muted && (
        <svg viewBox="0 0 16 16" aria-label="Muted">
          <path d="M8 1.6 a2.6 2.6 0 0 1 2.6 2.6 V7.4 a2.6 2.6 0 0 1 -5.2 0 V4.2 A2.6 2.6 0 0 1 8 1.6 Z M3 7.4 a5 5 0 0 0 10 0 M8 12.4 V15 M2 1.6 L14 14.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
      {name}
    </span>
  )
}

/** You are on mute, so your questions go in here. One you have asked stays where it was, as sent. */
function Chat({ script, c }: { script: CallScript; c: CallView }) {
  const ask = (i: number) => {
    sfx('send', 'work')
    c.ask(i)
  }
  return (
    <section className={cx('oc-ask', c.talking && 'oc-listening')} aria-label="Chat" onClick={(e) => c.talking || e.stopPropagation()}>
      {script.questions.map((q, i) =>
        c.asked.has(i) ? (
          <p key={q.ask} className={cx('oc-sent', c.answering === i && 'oc-on')}>
            {q.ask}
          </p>
        ) : (
          <button key={q.ask} type="button" onMouseDown={(e) => e.preventDefault()} onClick={(e) => (e.stopPropagation(), ask(i))}>
            <Kbd k={String(i + 1)} />
            {q.ask}
          </button>
        ),
      )}
      <button type="button" className="oc-none" onMouseDown={(e) => e.preventDefault()} onClick={(e) => (e.stopPropagation(), c.leave())}>
        <Kbd k=" " />
        {c.asked.size > 0 ? 'No more questions' : NO_QUESTIONS}
      </button>
    </section>
  )
}
