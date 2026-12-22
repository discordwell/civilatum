// The face lesson, over his own face filling the stream. (user, 2026-12-22) "you have to make a happy face and angry face so
// the player can see how the recognition works & what it's expecting."
import { SENSES } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'

const WANT = { happy: 'happy', angry: 'frustrated' } as const

/** How big the face is now, against how big it has to be: 0..1 of the bar, with the line at `need`. */
export function FaceCheck({ s }: { s: GameState }) {
  const l = s.lights.on
  if (!l || l.cue !== 'lesson') return null
  const v = s.senses
  const right = l.face === 'right'
  const cam = v.config.camera ? v.camera : null
  const size = right ? 1 : cam && cam.expr === WANT[l.feeling] ? cam.strength : 0
  return (
    <div className={`d1-face ${l.feeling}${right ? ' right' : ''}`} role="status">
      <b>{right ? 'There it is. Hold it.' : l.feeling === 'happy' ? 'Thrilled!' : 'Furious!'}</b>
      {cam ? (
        <span className="d1-face-bar">
          <i style={{ width: `${Math.round(size * 100)}%` }} />
          <u style={{ left: `${SENSES.bigFace * 100}%` }} />
        </span>
      ) : (
        <span className="d1-face-key">
          Hold <kbd className="sm-key">{l.feeling === 'happy' ? '=' : '-'}</kbd>
        </span>
      )}
    </div>
  )
}
