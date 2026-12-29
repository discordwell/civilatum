// The Say box, drawn by the shell as the chat window's bottom row under whatever body chat has, so talking from the
// keyboard always works (SPEC section 6, item 1). While chat has focus, what the player types fills the line and
// Enter has it said, word by word; a microphone's talking shows here too. A line worth saying is offered in grey, and
// a shout-out's paints the name it goes to. The face keys (= and -) shout a word here for a moment, the way he would.
// A call-out (T in a game) shows here as it is said, and so do the words typed over his face. In the lesson a line
// offered for a name writes itself, and is the loud thing; later it stands there for Enter, and what he types has the name before it.
import { useEffect, useState } from 'react'
import { REACTION_WORDS } from '../../content/chat'
import { SAY_TEXT } from '../../content/screens'
import { lessonOf } from '../../sim/systems/intro'
import { handsOnGame } from '../../sim/systems/senses'
import { keyCap } from '../KeyCap'
import { tDoes } from '../line'
import { MicBars } from '../live/MicBars'
import { calloutLine, exchangeNow, offered as writesItself, shoutLapsed, typesTo, useSayLine } from '../say'
import { speaking } from '../senses/typed'
import { onEvents, useGame } from '../store'
import '../windows/chat/chat.css'

/** Air a Say line can bank ahead, at most (SENSES.airQueueMaxSec): the bar under the row is full at this. */
const AIR_MAX = 8

/** What the face keys shout, in turn, for under a second. */
function useShout(): { word: string; mood: 'happy' | 'frustrated'; n: number } | null {
  const [shout, setShout] = useState<{ word: string; mood: 'happy' | 'frustrated'; n: number } | null>(null)
  useEffect(() => {
    let n = 0
    let timer = 0
    const stop = onEvents((ev) => {
      if (ev.type !== 'stream/gesture' || ev.via !== 'keys' || ev.valence === 0) return
      const mood = ev.valence > 0 ? 'happy' : 'frustrated'
      const words = REACTION_WORDS[mood]
      n++
      setShout({ word: words[n % words.length]!, mood, n })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setShout(null), 900)
    })
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [])
  return shout
}

/** Words with the rainbow name in them painted as chat paints it. */
function Painted({ text, name }: { text: string; name?: string }) {
  const at = name ? text.indexOf(name) : -1
  if (!name || at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <span className="sm-rb">{name}</span>
      {text.slice(at + name.length)}
    </>
  )
}

export function SayRow({ focused }: { focused: boolean }) {
  const s = useGame()
  const { offer, typed } = useSayLine(s)
  const shout = useShout()
  const v = s.senses
  const live = s.clock.phase === 'live'
  const air = live ? Math.max(0, v.say.airUntil - s.clock.sec) : 0
  const saying = speaking()
  const talking = live && (v.talking || saying !== null)
  // A typed line is not said until Enter: the mouth says so, not "Talking" (play3).
  const unsaid = typed !== ''
  // The line is over his face, with its key.
  const elsewhere = v.line.open !== null
  // Enter is the row's while it has the keys. In a game T goes on with what he has begun, and elsewhere the way back here does.
  const key = focused ? SAY_TEXT.enter : !handsOnGame(s) ? keyCap('chat') : tDoes(s) === 'line' ? 'T' : null
  const answer = exchangeNow(s)
  const called = unsaid ? null : (calloutLine(s) ?? (answer?.done === null ? answer.says : null))
  const micOff = v.config.mic === 'off'
  const gone = called === null ? shoutLapsed(s) : null
  const offered = offer !== null && (focused || offer.to !== undefined)
  const says = called !== null || gone !== null || unsaid || saying !== null || offered
  // What is left of the offered line once its beginning is typed; any other words put it away.
  const rest = offer && offer.text.toLowerCase().startsWith(typed.toLowerCase()) ? offer.text.slice(typed.length) : ''
  const to = typesTo(s)
  // In the lesson any key writes it.
  const teaches = micOff && lessonOf(s) !== null
  if (focused && offer && (writesItself(s) || to) && (teaches || offer.to === s.chat.rainbow?.name))
    return (
      <div className="sm-say focus lesson" data-say data-unsaid={unsaid || undefined}>
        <span className="sm-say-line">
          <b className="sm-say-typed">
            {!teaches && to && <><span className="sm-rb">{to}</span>{'! '}</>}
            <Painted text={typed} name={offer.to} />
          </b>
          <i className="sm-caret" />
          <span>{teaches ? rest : !unsaid && <Painted text={rest} name={offer.to} />}</span>
        </span>
        <kbd className={`sm-cap${teaches && rest !== '' ? '' : ' ready'}`}>{teaches && rest !== '' ? SAY_TEXT.anyKey : SAY_TEXT.enter}</kbd>
      </div>
    )
  return (
    <div
      className={`sm-say${focused ? ' focus' : ''}${talking && !unsaid ? ' talking' : ''}`}
      data-say
      data-unsaid={unsaid || undefined}
    >
      <span className="sm-say-mouth">
        <MicBars level={micOff ? 0 : v.voice.level} talking={talking} bars={4} height={16} />
        {/* (verify-keysplay-w3e-r1) One text in the row: beside words of its own the green bars say talking. */}
        {talking && !says && 'Talking'}
      </span>
      <span className="sm-say-line">
        {called !== null ? (
          <span className="sm-say-called" data-callout data-nofit>
            <b>{called}</b>
          </span>
        ) : gone !== null ? (
          <span className="sm-say-gone" data-say-gone>
            ✕ <b className="sm-rb">{gone}</b> left
          </span>
        ) : unsaid ? (
          <>
            <b className="sm-say-typed">
              {to && <><span className="sm-rb">{to}</span>{'! '}</>}
              {typed}
            </b>
            {focused && <i className="sm-caret" />}
            {!elsewhere && <span>{rest}</span>}
          </>
        ) : saying ? (
          <span className="sm-say-saying" data-saying>
            <b>{saying.line.slice(0, saying.upto)}</b>
            {saying.line.slice(saying.upto)}
          </span>
        ) : focused || offered ? (
          <>
            {focused && <i className="sm-caret" />}
            <span>{offer ? <Painted text={offer.text} name={offer.to} /> : !talking && SAY_TEXT.empty}</span>
          </>
        ) : (
          !talking && <span>Quiet</span>
        )}
      </span>
      {/* The face key's word takes the Enter key's place for a moment, in the row's flow, so it lies over no typed
          word (play3). One thing said at a time: during a call-out the face reacts and the row says the call-out. */}
      {shout && called === null ? (
        <b key={shout.n} className={`sm-say-shout ${shout.mood}`} data-say-shout>
          {shout.word}
        </b>
      ) : (
        unsaid &&
        !elsewhere &&
        key && (
          <span className="sm-say-key">
            <kbd className={`sm-key${focused ? ' ready' : ''}`}>{key}</kbd>
            {!focused && SAY_TEXT.goOn}
          </span>
        )
      )}
      {/* A stranger yelled into Claude's terminal, and he read everything again (2026-12-29): which key is the way here. */}
      {live && !focused && !says && !talking && !shout && !elsewhere && !handsOnGame(s) && (
        <span className="sm-say-key">
          <kbd className="sm-key">{keyCap('chat')}</kbd>
        </span>
      )}
      {air > 0 && <i className="sm-say-air" style={{ width: `${Math.min(100, (air / AIR_MAX) * 100)}%` }} />}
    </div>
  )
}
