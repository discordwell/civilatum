// Over the live screen while paused. The bench, the night summary and the endings have screens of their own
// (ui/bench/BenchScreen.tsx, SummaryScreen.tsx, EndingScreen.tsx).
import type { GameState } from '../../sim/types'
import { act } from '../store'
import './screens.css'

/** Over the live screen while paused: Escape comes back. */
export function Paused({ s }: { s: GameState }) {
  return (
    <div className="sm-screen sm-paused">
      <div className="sm-card">
        <h1>Paused</h1>
        <p className="sm-lede">The stream and its clock wait for you. Day {s.clock.day}.</p>
        <div className="sm-row">
          <button className="sm-btn" onClick={() => act({ type: 'clock/pause', paused: false })}>
            Resume <kbd className="sm-key">Esc</kbd>
          </button>
          <button className="sm-btn" onClick={() => act({ type: 'clock/endStream' })}>
            End the stream
          </button>
        </div>
      </div>
    </div>
  )
}
