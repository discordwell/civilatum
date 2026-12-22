// The Say box, drawn by the shell as the chat window's bottom row under whatever body chat has, so talking from the
// keyboard always works (SPEC section 6, item 1). While chat has focus, what the player types fills the line and
// Enter has it said, word by word; a microphone's talking shows here too. A line worth saying is offered in grey, and
// a shout-out's paints the name it goes to. The face keys (= and -) shout a word here for a moment, the way he would.
// While a game has the keys the row says T talks (once the hands play it: a call-out is about what they do there), or
// that T answers the guest whose line is open, and shows each call-out's line as it is said.
import { useEffect, useState } from 'react'
import { REACTION_WORDS } from '../../content/chat'
import { SAY_TEXT } from '../../content/screens'
import { openLine } from '../../sim/systems/guests'
import { handsOnGame, handsPlaying } from '../../sim/systems/senses'
import { keyCap } from '../KeyCap'
import { MicBars } from '../live/MicBars'
import { calloutLine, shoutLapsed, useSayLine } from '../say'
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
  const called = unsaid ? null : calloutLine(s)
  const game = live && handsOnGame(s)
  const playing = game && handsPlaying(s)
  // (play-w3f defect 3) A guest's line open while a game has the keys: T answers it, playing or not.
  const guest = game ? openLine(s) : null
  const micOff = v.config.mic === 'off'
  const gone = called === null ? shoutLapsed(s) : null
  // What is left of the offered line once its beginning is typed; any other words put it away.
  const rest = offer && offer.text.toLowerCase().startsWith(typed.toLowerCase()) ? offer.text.slice(typed.length) : ''
  return (
    <div
      className={`sm-say${focused ? ' focus' : ''}${talking && !unsaid ? ' talking' : ''}`}
      data-say
      data-unsaid={unsaid || undefined}
    >
      <span className="sm-say-mouth">
        <MicBars level={micOff ? 0 : v.voice.level} talking={talking} bars={3} height={12} />
        {/* (verify-keysplay-w3e-r1) A call-out takes the row's width, on one line: the green bars say talking. */}
        {called === null && !unsaid && !(saying && !focused) && (talking ? 'Talking' : 'Say')}
      </span>
      <span className="sm-say-line">
        {called !== null ? (
          <span className="sm-say-called" data-callout>
            <b>{called}</b>
          </span>
        ) : gone !== null ? (
          <span className="sm-say-gone" data-say-gone>
            ✕ <b className="sm-rb">{gone}</b> left
          </span>
        ) : unsaid ? (
          <>
            <b className="sm-say-typed">{typed}</b>
            {focused && <i className="sm-caret" />}
            <span>{rest}</span>
          </>
        ) : saying ? (
          <span className="sm-say-saying" data-saying>
            <b>{saying.line.slice(0, saying.upto)}</b>
            {saying.line.slice(saying.upto)}
          </span>
        ) : focused || (offer?.to !== undefined && !guest) ? (
          <>
            {focused && <i className="sm-caret" />}
            <span>{offer ? <Painted text={offer.text} name={offer.to} /> : SAY_TEXT.empty}</span>
          </>
        ) : game && guest ? (
          <span className="sm-say-hint" data-callout-hint>
            <kbd className="sm-key">T</kbd> answers {guest.guest}
          </span>
        ) : game ? (
          <span className="sm-say-hint" data-callout-hint>
            {micOff ? '' : 'or '}
            <kbd className="sm-key">T</kbd>
            {playing ? (micOff ? ' to talk while you play' : ' to call out') : micOff ? ' talks once you play' : ' once you play'}
          </span>
        ) : (
          <span className="sm-say-hint">
            {micOff ? `${keyCap('chat')} to talk` : `or ${keyCap('chat')} to type a line`}
          </span>
        )}
      </span>
      {/* The face key's word takes the Enter key's place for a moment, in the row's flow, so it lies over no typed
          word (play3). One thing said at a time: during a call-out the face reacts and the row says the call-out. */}
      {shout && called === null ? (
        <b key={shout.n} className={`sm-say-shout ${shout.mood}`} data-say-shout>
          {shout.word}
        </b>
      ) : (
        unsaid && <kbd className="sm-key ready">{SAY_TEXT.enter}</kbd>
      )}
      {air > 0 && <i className="sm-say-air" style={{ width: `${Math.min(100, (air / AIR_MAX) * 100)}%` }} />}
    </div>
  )
}
