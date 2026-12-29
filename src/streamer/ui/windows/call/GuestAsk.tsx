// The guest's open line, waiting in chat's tray like an ask: what they said, the seconds left, and three ways to answer.
// The keys that send one from where the keys are are on it: T in a game, 1, 2 and 3 in chat, else chat's own key first.
import type { CSSProperties } from 'react'
import { GUESTS } from '../../../content/mail'
import { GUESTS_TUNING, keyedReply, openLine } from '../../../sim/systems/guests'
import { handsOnGame } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { keyCap } from '../../KeyCap'
import { act } from '../../store'

export function GuestAsk({ s }: { s: GameState }) {
  const line = openLine(s)
  if (!line?.def.ask) return null
  const g = GUESTS[line.guest]
  const keyed = keyedReply(line.def)
  const cap = handsOnGame(s) ? 'T' : keyCap('chat')
  const capOf = (i: number): string | null => (s.desk.focus === 'chat' ? String(i + 1) : i === keyed ? cap : handsOnGame(s) ? String(i + 1) : null)
  return (
    <div className="sm-ask guest" data-line={line.line} data-keeps-keys>
      <span className="sm-ring" style={{ '--left': Math.max(0, (line.until - s.clock.sec) / GUESTS_TUNING.lineWindow).toFixed(3) } as CSSProperties} />
      <div className="sm-ask-main">
        <small style={{ color: g.color }}>{g.id}</small>
        <div className="sm-ask-text">{line.def.text}</div>
        <ol className="sm-ask-replies">
          {line.def.ask.replies.map((r, i) => (
            <li key={i} onPointerDown={() => act({ type: 'guests/answer', id: line.id, option: i as 0 | 1 | 2 })}>
              <span>{r}</span>
              {capOf(i) && <kbd className="sm-key">{capOf(i)}</kbd>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
