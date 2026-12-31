// Over the live screen while paused. The night summary and the ending have screens of their own (SummaryScreen.tsx,
// EndingScreen.tsx).
import { useState } from 'react'
import { afterwards } from '../../sim/afterwards'
import { clockLabel } from '../../sim/systems/clock'
import type { SensesConfig } from '../../sim/systems/senses/types'
import type { GameState } from '../../sim/types'
import { OLD_RUN_TEXT } from '../../content/screens'
import { altCap } from '../KeyCap'
import { updatedLine } from '../panes'
import { openGear } from '../senses/gearOpen'
import { act, resumedFrom } from '../store'
import { setTypingMode, useTypingMode } from '../windows/terminal/typing'
import { LogOutButton, NewRunButton } from './RunMenu'
import './screens.css'

/** The devices a config has on, in words: 'microphone', 'camera', 'microphone and camera'; null for none. */
export function devicesOn(c: SensesConfig): string | null {
  const on = [c.mic !== 'off' && 'microphone', c.camera && 'camera'].filter((x): x is string => !!x)
  return on.length > 0 ? on.join(' and ') : null
}

/** How the prompts are typed: each letter, or any keys. It is the player's hand and not the day's, so it is set here. */
function Typing({ s }: { s: GameState }) {
  const mode = useTypingMode()
  return (
    <div className="sm-typing" role="group" aria-label={afterwards(s) ? 'Typing to Claude' : 'Prompts'}>
      <span>{afterwards(s) ? 'To Claude' : 'Prompts'}</span>
      <button className="sm-btn" aria-pressed={mode === 'mash'} onClick={() => setTypingMode('mash')}>
        Mash any keys
      </button>
      <button className="sm-btn" aria-pressed={mode === 'type'} onClick={() => setTypingMode('type')}>
        Type every letter
      </button>
    </div>
  )
}

/**
 * Over the live screen while paused: Escape comes back. After a reload or a crash the stream waits here at the second
 * it left, and says so; a microphone or camera that was on stays off until the player turns it on again.
 */
export function Paused({ s }: { s: GameState }) {
  const [asking, setAsking] = useState(false)
  const back = resumedFrom(s)
  const now = s.senses.config
  // What was on before the page went, while it is still off.
  const off = back !== null && (back.senses.mic !== now.mic || back.senses.camera !== now.camera)
  const devices = back && off ? devicesOn(back.senses) : null
  const both = devices?.includes(' and ')
  return (
    <div className="sm-screen sm-paused">
      <div className="sm-card">
        <h1>Paused</h1>
        {back ? (
          <p className="sm-lede" data-resumed>
            {`You left at ${clockLabel(back.sec)} on day ${back.day}. The stream waited here`}
            {back.updated ? `. ${OLD_RUN_TEXT.title}. ${updatedLine(s)}` : ': nothing was lost.'}
            {devices && ` Your ${devices} ${both ? 'stay' : 'stays'} off until you turn ${both ? 'them' : 'it'} on.`}
          </p>
        ) : (
          <p className="sm-lede">Day {s.clock.day}</p>
        )}
        {back && devices && (
          <button className="sm-btn" onClick={() => act({ type: 'stream/senses', ...back.senses })}>
            {`Turn the ${devices} back on`}
          </button>
        )}
        <div className="sm-row">
          <button className="sm-btn" onClick={() => act({ type: 'clock/pause', paused: false })}>
            {/* While New run asks, Esc answers it ("Keep it"), so only that button shows the key. */}
            Resume {!asking && <kbd className="sm-key">Esc</kbd>}
          </button>
          <button className="sm-btn" onClick={() => openGear(s).forEach(act)}>
            Mic and camera <kbd className="sm-key">{altCap('G')}</kbd>
          </button>
          <button className="sm-btn" onClick={() => act({ type: 'clock/endStream' })}>
            End the stream
          </button>
        </div>
        {s.agents.terminals.length > 0 && <Typing s={s} />}
        <div className="sm-row sm-run-row">
          <NewRunButton day={s.clock.day} onAsking={setAsking} />
          {!asking && <LogOutButton />}
        </div>
      </div>
    </div>
  )
}
