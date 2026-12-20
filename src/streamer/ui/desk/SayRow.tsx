// The Say box, drawn by the shell as the chat window's bottom row under whatever body chat has, so talking from the
// keyboard always works (SPEC section 6, item 1). While chat has focus, mashed letters fill the line and Enter says
// it; a microphone's talking shows here too. A shout-out's line paints the name it goes to, and the face keys (= and -)
// shout a word here for a moment, the way he would. While a game has the keys the row says T talks (once the hands play
// it: a call-out is about what they do there), or that T answers the guest whose line is open, and shows each
// call-out's line as it is said.
import { useEffect, useState } from 'react'
import { REACTION_WORDS } from '../../content/chat'
import { SAY_TEXT } from '../../content/screens'
import { openLine } from '../../sim/systems/guests'
import { handsOnGame, handsPlaying } from '../../sim/systems/senses'
import { keyCap } from '../KeyCap'
import { MicBars } from '../live/MicBars'
import { calloutLine, shoutLapsed, useSayLine } from '../say'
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

/**
 * The line in two parts, what is mashed and what is left, with the rainbow name a shout-out goes to painted as chat
 * paints it, wherever the mashing has got to.
 */
function Line({ text, chars, name, caret }: { text: string; chars: number; name?: string; caret: boolean }) {
  const at = name ? text.indexOf(name) : -1
  const cuts = [...new Set([0, chars, ...(at >= 0 ? [at, at + name!.length] : []), text.length])].sort((a, b) => a - b)
  const parts = cuts.slice(0, -1).map((from, i) => ({ from, to: cuts[i + 1]! }))
  const piece = (from: number, to: number) => {
    const words = text.slice(from, to)
    return at >= 0 && from >= at && to <= at + name!.length ? <span className="sm-rb">{words}</span> : words
  }
  return (
    <>
      <b>{parts.filter((p) => p.to <= chars).map((p) => <span key={p.from}>{piece(p.from, p.to)}</span>)}</b>
      {caret && <i className="sm-caret" />}
      <span>{parts.filter((p) => p.from >= chars).map((p) => <span key={p.from}>{piece(p.from, p.to)}</span>)}</span>
    </>
  )
}

export function SayRow({ focused }: { focused: boolean }) {
  const s = useGame()
  const line = useSayLine(s)
  const shout = useShout()
  const v = s.senses
  const live = s.clock.phase === 'live'
  const chars = Math.min(v.say.chars, line.text.length)
  const air = live ? Math.max(0, v.say.airUntil - s.clock.sec) : 0
  const talking = live && v.talking
  // A typed line is not said until Enter: the mouth says so, not "Talking" (play3).
  const unsaid = chars > 0
  const full = chars >= line.text.length
  const called = chars === 0 ? calloutLine(s) : null
  const game = live && handsOnGame(s)
  const playing = game && handsPlaying(s)
  // (play-w3f defect 3) A guest's line open while a game has the keys: T answers it, playing or not.
  const guest = game ? openLine(s) : null
  // A shout-out's line shows in full from the start, so the name it goes to can be read before it is mashed. A guest's
  // reply in a game is T's to send, not the box's to mash: the row says so instead.
  const showLine = focused || chars > 0 || (line.to !== undefined && !guest)
  const micOff = v.config.mic === 'off'
  const gone = called === null ? shoutLapsed(s) : null
  return (
    <div className={`sm-say${focused ? ' focus' : ''}${talking && !unsaid ? ' talking' : ''}`} data-say data-unsaid={unsaid || undefined}>
      <span className="sm-say-mouth">
        <MicBars level={micOff ? 0 : v.voice.level} talking={talking} bars={3} height={12} />
        {/* (verify-keysplay-w3e-r1) A call-out takes the row's width, on one line: the green bars say talking. */}
        {called === null && (unsaid ? SAY_TEXT.unsaid : talking ? 'Talking' : 'Say')}
      </span>
      <span className="sm-say-line">
        {called !== null ? (
          <span className="sm-say-called" data-callout>
            <Line text={called} chars={called.length} caret={false} />
          </span>
        ) : gone !== null ? (
          <span className="sm-say-gone" data-say-gone>
            ✕ <b className="sm-rb">{gone}</b> left
          </span>
        ) : showLine ? (
          <>
            {/* (play-first10) Before the first key, the box says it mashes: a typist who typed his own words saw this
                line said in their place. */}
            {focused && chars === 0 && <span className="sm-say-mash">Any key types:</span>}
            <Line text={line.text} chars={chars} name={line.to} caret={focused} />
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
        unsaid && <kbd className={`sm-key${full ? ' ready' : ''}`}>{SAY_TEXT.enter}</kbd>
      )}
      {air > 0 && <i className="sm-say-air" style={{ width: `${Math.min(100, (air / AIR_MAX) * 100)}%` }} />}
    </div>
  )
}
