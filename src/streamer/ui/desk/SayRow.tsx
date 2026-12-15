// The Say box, drawn by the shell as the chat window's bottom row under whatever body chat has, so talking from the
// keyboard always works (SPEC section 6, item 1). While chat has focus, mashed letters fill the line and Enter says
// it; a microphone's talking shows here too.
import { keyCap } from '../KeyCap'
import { MicBars } from '../live/MicBars'
import { useSayLine } from '../say'
import { useGame } from '../store'

/** Air a Say line can bank ahead, at most (SENSES.airQueueMaxSec): the bar under the row is full at this. */
const AIR_MAX = 8

export function SayRow({ focused }: { focused: boolean }) {
  const s = useGame()
  const line = useSayLine()
  const v = s.senses
  const live = s.clock.phase === 'live'
  const chars = Math.min(v.say.chars, line.text.length)
  const air = live ? Math.max(0, v.say.airUntil - s.clock.sec) : 0
  const talking = live && v.talking
  const full = chars >= line.text.length
  return (
    <div className={`sm-say${focused ? ' focus' : ''}${talking ? ' talking' : ''}`} data-say>
      <span className="sm-say-mouth">
        <MicBars level={v.config.mic === 'off' ? 0 : v.voice.level} talking={talking} bars={3} height={12} />
        {talking ? 'Talking' : 'Say'}
      </span>
      <span className="sm-say-line">
        {focused || chars > 0 ? (
          <>
            <b>{line.text.slice(0, chars)}</b>
            {focused && <i className="sm-caret" />}
            <span>{line.text.slice(chars)}</span>
          </>
        ) : (
          <span className="sm-say-hint">
            {v.config.mic === 'off' ? `${keyCap('chat')} to talk` : `or ${keyCap('chat')} to type a line`}
          </span>
        )}
      </span>
      {chars > 0 && <kbd className={`sm-key${full ? ' ready' : ''}`}>{full ? '↵ say it' : '↵'}</kbd>}
      {air > 0 && <i className="sm-say-air" style={{ width: `${Math.min(100, (air / AIR_MAX) * 100)}%` }} />}
    </div>
  )
}
