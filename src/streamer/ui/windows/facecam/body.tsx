// The facecam: "This is you", a cartoon of the streamer that wears the player's expression (brief, 2026-12-14). The
// face is whatever the sim says it is (senses.expr): the camera's read, or the = and - keys, drifting to bored when
// nobody taps. The example body for the window registry: any ui/windows/<kind>/body.tsx works the same way.
import { SENSES } from '../../../sim/systems/senses'
import type { Expr } from '../../../sim/systems/senses/types'
import { MicBars } from '../../live/MicBars'
import { useGame } from '../../store'
import type { BodyProps } from '../types'
import { Face } from './Face'
import './facecam.css'

const LABEL: Record<Expr, string> = {
  happy: 'Happy',
  frustrated: 'Frustrated',
  neutral: 'Neutral',
  bored: 'Bored',
  away: 'Away',
}

export default function FacecamBody({ cells }: BodyProps) {
  const s = useGame()
  const v = s.senses
  const live = s.clock.phase === 'live'
  const talking = live && v.talking
  const level = v.config.mic === 'off' ? 0 : v.voice.level
  const yell = live && v.voice.yell && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec
  // Dead air: the "..." bubble (stream.md 9).
  const deadAir = live && v.silentSec >= SENSES.deadAirSec
  // A keyboard player's face drifts to bored unless they tap: once it has, say which keys fix it.
  const hint = live && !v.config.camera && v.expr === 'bored'
  return (
    <div className={`sm-facecam${cells.w * cells.h >= 9 ? ' big' : ''}`} data-expr={v.expr}>
      {v.expr === 'away' ? (
        <span className="sm-face-away">Be right back</span>
      ) : (
        <Face expr={v.expr} talking={talking} yell={yell} />
      )}
      {deadAir && <span className="sm-face-dots">...</span>}
      {hint && (
        <span className="sm-face-hint">
          <kbd className="sm-key">=</kbd> grin <kbd className="sm-key">-</kbd> rage
        </span>
      )}
      <span className="sm-face-tag" data-expr={v.expr}>
        {LABEL[v.expr]}
      </span>
      <span className="sm-face-meter">
        <MicBars level={level} talking={talking} />
      </span>
    </div>
  )
}
