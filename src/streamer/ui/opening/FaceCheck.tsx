// What a light of the face lesson wants, beside its words: the key to hold, or with a webcam how big his face is against how
// big it has to be; then how long it has been right. (user, 2026-12-22) "you have to make a happy face and angry face so
// the player can see how the recognition works & what it's expecting."
import { INTRO } from '../../sim/systems/intro'
import { SENSES } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'

const WANT = { happy: 'happy', angry: 'frustrated' } as const

export function FaceCheck({ s }: { s: GameState }) {
  const l = s.lights.on
  if (!l || l.cue !== 'lesson') return null
  const v = s.senses
  const right = l.face === 'right'
  const cam = v.config.camera ? v.camera : null
  if (!cam && !right)
    return (
      <span className="d1-hold">
        Hold <kbd className="sm-cap">{l.feeling === 'happy' ? '=' : '-'}</kbd>
      </span>
    )
  const size = right ? Math.min(1, s.intro.face.sec / INTRO.holdSec) : cam && cam.expr === WANT[l.feeling] ? cam.strength : 0
  return (
    <span className={`d1-bar${right ? ' right' : ''}`}>
      <i style={{ width: `${Math.round(size * 100)}%` }} />
      {!right && <u style={{ left: `${SENSES.bigFace * 100}%` }} />}
    </span>
  )
}
