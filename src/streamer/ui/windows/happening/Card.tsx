// What the day has of its own, in chat's tray: who sends his viewers over, with his face, or what is asked, and the things there
// are to say to it. The keys that say one from where the keys are are on it: T in a game, 1 2 3 in chat, else Alt+Y.
import { CHANNELS } from '../../../content/login'
import { RAIDS, isRaider } from '../../../content/happenings'
import type { Raider } from '../../../content/happenings/script'
import { character } from '../../../senses/vtuber/cast'
import { Vtuber } from '../../../senses/vtuber/Vtuber'
import { askedNow, happeningOn, readyOf } from '../../../sim/systems/happening'
import type { Scene } from '../../../sim/systems/happening/types'
import { handsOnGame } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { fmtInt } from '../../format'
import { altCap } from '../../KeyCap'
import { act } from '../../store'
import { Badge } from '../chat/emotes'
import { fillHeard } from '../chat/heard'
import { Typed } from '../chat/Line'
import './happening.css'

/** He waves them off: the last anybody sees of his stream today. */
function Sender({ who, scene }: { who: Raider; scene: Scene }) {
  const known = character(who).id === who
  return (
    <div className="sm-hap-face" data-from={who}>
      {known ? <Vtuber who={who} cut label={RAIDS[who].name} mood={scene.t < 4 ? 'happy' : 'neutral'} voice={{ talk: scene.t < 3 ? 0.8 : 0 }} /> : <Badge of={who} />}
    </div>
  )
}

export function HappeningCard({ s }: { s: GameState }) {
  const scene = happeningOn(s)
  if (!scene) return null
  const ask = askedNow(s)
  const raid = isRaider(scene.kind) ? scene.kind : null
  // Three of Gary's: it is one of them who asks.
  const sender = raid && (!ask || ask.from === RAIDS[raid].name) ? raid : null
  if ((!ask && !raid) || scene.kind === 'restart') return null // that one stands on the stream, with its buttons
  const cap = (i: number): string | null => {
    if (ask?.faces?.grin === ask?.choices[i]?.id && ask?.faces) return '='
    if (s.desk.focus === 'chat') return String(i + 1)
    return !ask ? null : i === readyOf(ask) ? (handsOnGame(s) ? 'T' : altCap('Y')) : handsOnGame(s) ? String(i + 1) : null
  }
  return (
    <div className={`sm-ask sm-hap${sender ? ' from' : ''}`} data-happening={scene.kind} data-keeps-keys>
      {sender && <Sender who={sender} scene={scene} />}
      <div className="sm-ask-main">
        <small>
          {sender ? RAIDS[sender].name : ask?.from}
          {sender && <em>+{fmtInt(CHANNELS[sender].viewers)} viewers</em>}
        </small>
        <div className="sm-ask-text" data-nofit>
          <Typed text={sender ? RAIDS[sender].word : (ask?.text ?? '')} />
        </div>
        {ask && (
          <ol className="sm-ask-replies">
            {ask.choices.map((c, i) => (
              <li
                key={c.id}
                onPointerDown={(e) => {
                  if (e.button !== 0) return
                  e.preventDefault()
                  act({ type: 'happening/answer', id: ask.id, option: i })
                }}
              >
                <span>{fillHeard(c.say)}</span>
                {cap(i) && <kbd className="sm-key">{cap(i)}</kbd>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
