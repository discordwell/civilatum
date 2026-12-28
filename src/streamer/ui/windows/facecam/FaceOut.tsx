// You, cut out over the stream like a VTuber, with what you say in a bubble; under a light, the mood it wants.
// (user, 2026-12-14) "This is you": the cartoon wearing the player's expression. The player's video is never drawn.
import type { CSSProperties } from 'react'
import { LIGHTS } from '../../../sim/systems/lights'
import type { GameState } from '../../../sim/types'
import type { Box } from '../../desk/stream'
import { YouFace } from '../../senses/YouFace'
import { faceNow } from './you'
import type { FaceNow } from './you'
import './facecam.css'

/** The keys that help, at the foot of the bubble's place. */
export function FaceHint({ hint }: { hint: FaceNow['hint'] }) {
  if (!hint) return null
  return hint === 'faces' ? (
    <span className="sm-face-hint">
      <kbd className="sm-key">=</kbd> grin <kbd className="sm-key">-</kbd> rage
    </span>
  ) : (
    <span className="sm-face-hint">
      <kbd className="sm-key">T</kbd> talk
    </span>
  )
}

export function FaceBubble({ now }: { now: FaceNow }) {
  const b = now.bubble
  return b && <span className={`sm-face-says ${b.kind}${b.shout ? ' shout' : ''}`} data-caption={b.kind === 'typed' || undefined} data-callout={b.kind === 'callout' || undefined}>{b.text}</span>
}

const WANTS = { happy: { word: 'THRILLED', key: '=' }, angry: { word: 'FURIOUS', key: '-' } } as const

/**
 * The face a light wants, large, with what is left of it; lit when yours is the one. Over your head at the stream's top,
 * or worn on your chest where something else has the top. `over` is your face on the stream.
 */
export function Mood({ s, over, worn = false }: { s: GameState; over?: Box; worn?: boolean }) {
  const l = s.lights.on
  if (!l || l.cue === 'lesson') return null
  const w = WANTS[l.feeling]
  const at = over && ({ left: over.x + over.w / 2, '--over': `${over.w}px` } as CSSProperties)
  const left = l.until === null ? 1 : Math.max(0, (l.until - s.clock.sec) / LIGHTS.sec)
  return (
    <div className={`sm-mood ${l.feeling}${l.face === 'right' ? ' right' : ''}${over ? ' over' : ''}${worn ? ' worn' : ''}`} style={at} role="status" data-mood={l.feeling}>
      <i className="sm-ring" style={{ '--left': left.toFixed(3) } as CSSProperties} />
      {l.face === 'right' ? 'HOLD IT' : w.word}
      {l.face !== 'right' && !s.senses.config.camera && <kbd className="sm-cap">{w.key}</kbd>}
    </div>
  )
}

export function FaceOut({ s }: { s: GameState }) {
  const now = faceNow(s)
  return (
    <>
      <YouFace className="sm-face" cut pose={now.pose} mood={now.mood} voice={now.voice} label={now.label} />
      <span className="sm-face-top" data-expr={s.senses.expr}>
        <FaceBubble now={now} />
        <FaceHint hint={now.hint} />
      </span>
    </>
  )
}
