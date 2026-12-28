// The face lesson: what the light wants, over his own face on the stream. (user, 2026-12-22) "you have to make a happy face
// and angry face so the player can see how the recognition works & what it's expecting."
import type { CSSProperties } from 'react'
import { SENSES } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'
import { useGrid } from '../desk/grid'
import { faceBox, faceCut } from '../desk/stream'

const WANT = { happy: 'happy', angry: 'frustrated' } as const

/** How big the face is now, against how big it has to be: 0..1 of the bar, with the line at `need`. */
export function FaceCheck({ s }: { s: GameState }) {
  const g = useGrid()
  const l = s.lights.on
  if (!l || l.cue !== 'lesson') return null
  const v = s.senses
  const right = l.face === 'right'
  const cam = v.config.camera ? v.camera : null
  const size = right ? 1 : cam && cam.expr === WANT[l.feeling] ? cam.strength : 0
  // Over his head at the stream's top, as every later light's sign is; with his face filling the stream, at its foot.
  const face = faceBox(s, g)
  const over = faceCut(s)
  return (
    <div className={`d1-face ${l.feeling}${right ? ' right' : ''}${over ? ' over' : ''}`} style={over ? ({ '--mid': `${face.x + face.w / 2}px` } as CSSProperties) : undefined} role="status">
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
