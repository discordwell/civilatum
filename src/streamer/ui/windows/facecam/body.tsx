// The facecam: "This is you", the cartoon xQc wearing the player's expression (brief, 2026-12-14). With the camera on,
// the camera's pose moves the face frame by frame and the sim's expression sets its mood; with it off, the sim's
// expression (the = and - keys, drifting to bored) and the face's own idle motion drive it. The player's video is
// never drawn here, nor anywhere: only the cartoon is.
import { XqcFace } from '../../../senses/avatar/XqcFace'
import type { FaceMood, PoseInput } from '../../../senses/avatar/types'
import { SENSES, handsPlaying } from '../../../sim/systems/senses'
import type { Expr } from '../../../sim/systems/senses/types'
import { MicBars } from '../../live/MicBars'
import { calloutLine } from '../../say'
import { cameraPose } from '../../senses/bridge'
import { useGame } from '../../store'
import type { BodyProps } from '../types'
import './facecam.css'

const LABEL: Record<Expr, string> = {
  happy: 'Happy',
  frustrated: 'Frustrated',
  neutral: 'Neutral',
  bored: 'Bored',
  away: 'Away',
}

/** Away is not a mood the cartoon has: he leaves his chair. */
const AWAY: PoseInput = { present: false }

/** How wide a Say line flaps the mouth with no microphone: a normal voice. */
const SAY_TALK = 0.5

export default function FacecamBody({ cells }: BodyProps) {
  const s = useGame()
  const v = s.senses
  const live = s.clock.phase === 'live'
  const talking = live && v.talking
  const level = v.config.mic === 'off' ? 0 : v.voice.level
  const yell = live && v.voice.yell && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec
  // Dead air: the "..." bubble (stream.md 9). A call-out fills the bubble with its line while it is on the air.
  const deadAir = live && v.silentSec >= SENSES.deadAirSec
  const called = calloutLine(s)
  // A keyboard player's face drifts to bored unless they tap: once it has, say which keys fix it. Gone quiet while
  // playing a game that has the keys, say which key talks there.
  const hint = live && !v.config.camera && v.expr === 'bored'
  const talkHint = deadAir && v.config.mic === 'off' && handsPlaying(s)
  const mood: FaceMood = v.expr === 'away' ? 'neutral' : v.expr
  const pose = v.expr === 'away' ? AWAY : v.config.camera ? cameraPose : undefined
  const talk = talking ? Math.max(level, v.config.mic === 'off' ? SAY_TALK : 0.2) : 0
  return (
    <div className={`sm-facecam${cells.w * cells.h >= 9 ? ' big' : ''}`} data-expr={v.expr}>
      <XqcFace className="sm-face" pose={pose} mood={mood} voice={{ talk, yell }} label={`This is you: ${LABEL[v.expr]}`} />
      {/* (verify-keysplay-w3e-r1) One band across the top: the keys' hint at its left, the bubble at its right or,
          too wide to sit beside it, under it. The bubble used to lie under the hint. */}
      <div className="sm-face-top">
        {(hint || talkHint) && (
          <span className="sm-face-hint">
            {hint && (
              <>
                <kbd className="sm-key">=</kbd> grin <kbd className="sm-key">-</kbd> rage
              </>
            )}
            {talkHint && (
              <>
                <kbd className="sm-key">T</kbd> talk
              </>
            )}
          </span>
        )}
        {called !== null ? (
          // Two lines at most in a small cam, its tail cut there on purpose (facecam.css).
          <span className="sm-face-says" data-callout data-nofit>
            {called}
          </span>
        ) : (
          deadAir && <span className="sm-face-dots">...</span>
        )}
      </div>
      <span className="sm-face-tag" data-expr={v.expr}>
        {LABEL[v.expr]}
      </span>
      <span className="sm-face-meter">
        <MicBars level={level} talking={talking} />
      </span>
    </div>
  )
}
