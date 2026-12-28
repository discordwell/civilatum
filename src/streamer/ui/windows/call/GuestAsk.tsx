// The guest's open line, waiting in chat's tray like an ask: what they said, the seconds left, and three ways to answer.
// The key that sends the reply from where the keys are is on it: T in a game, Enter in chat, else chat's own key first.
import type { CSSProperties } from 'react'
import { GUESTS } from '../../../content/mail'
import { GUESTS_TUNING, openLine } from '../../../sim/systems/guests'
import { handsOnGame } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { keyCap } from '../../KeyCap'
import { keyedReply } from '../../say'
import { act } from '../../store'

export function GuestAsk({ s }: { s: GameState }) {
  const line = openLine(s)
  if (!line?.def.ask) return null
  const g = GUESTS[line.guest]
  const keyed = keyedReply(line.def.ask.wrong)
  const cap = handsOnGame(s) ? 'T' : s.desk.focus === 'chat' ? '↵' : keyCap('chat')
  return (
    <div className="sm-ask front guest" data-line={line.line} data-keeps-keys>
      <span className="sm-ring" style={{ '--left': Math.max(0, (line.until - s.clock.sec) / GUESTS_TUNING.lineWindow).toFixed(3) } as CSSProperties} />
      <div className="sm-ask-main">
        <small style={{ color: g.color }}>{g.id}</small>
        <div className="sm-ask-text">{line.def.text}</div>
        <ol className="sm-ask-replies">
          {line.def.ask.replies.map((r, i) => (
            <li key={i} onPointerDown={() => act({ type: 'guests/answer', id: line.id, option: i as 0 | 1 | 2 })}>
              <span>{r}</span>
              {i === keyed && <kbd className="sm-key">{cap}</kbd>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
