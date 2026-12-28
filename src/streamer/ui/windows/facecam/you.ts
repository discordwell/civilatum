// What your face does now, for both ways it is drawn: cut out over the stream (FaceOut.tsx) and filling it (body.tsx).
import type { FaceMood, FaceVoice, PoseFeed, PoseInput } from '../../../senses/avatar/types'
import { SENSES, handsPlaying } from '../../../sim/systems/senses'
import type { Expr } from '../../../sim/systems/senses/types'
import type { GameState } from '../../../sim/types'
import { calloutLine } from '../../say'
import { cameraPose } from '../../senses/bridge'
import { speaking, typedVoice } from '../../senses/typed'

export const LABEL: Record<Expr, string> = {
  happy: 'Happy',
  frustrated: 'Frustrated',
  neutral: 'Neutral',
  bored: 'Bored',
  away: 'Away',
}

/** Away is not a mood the cartoon has: he leaves his chair. */
const AWAY: PoseInput = { present: false }

/** How wide a call-out flaps the mouth once its voice is done: a normal voice. */
const SAY_TALK = 0.5

/** What the bubble by the face says: a line being said, the "..." of dead air, or the key that mends it. */
export interface Bubble {
  text: string
  shout?: boolean
  kind: 'typed' | 'callout' | 'dots'
}

export interface FaceNow {
  mood: FaceMood
  pose: PoseFeed | undefined
  voice: FaceVoice
  label: string
  bubble: Bubble | null
  /** The keys that mend a bored face, or a silence in a game. */
  hint: 'faces' | 'talk' | null
}

export function faceNow(s: GameState): FaceNow {
  const v = s.senses
  const live = s.clock.phase === 'live'
  const saying = speaking()
  const said = typedVoice()
  const talking = live && (v.talking || saying !== null)
  const level = v.config.mic === 'off' ? 0 : v.voice.level
  const yell = said.yell || (live && v.voice.yell && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec)
  // Nobody in the chair is not silent there, and the face lesson has the place over his head.
  const deadAir = live && v.expr !== 'away' && s.lights.on?.cue !== 'lesson' && v.silentSec >= SENSES.deadAirSec && saying === null
  const called = calloutLine(s)
  // Between the end of a line and the end of its air the mouth rests: it moves with the voice that reads.
  const aloud = talking && v.config.mic !== 'off' ? Math.max(level, 0.2) : called !== null ? SAY_TALK : 0
  const bubble: Bubble | null =
    saying !== null && called === null
      ? { text: saying.caption, shout: saying.shout, kind: 'typed' }
      : called !== null
        ? { text: called, kind: 'callout' }
        : deadAir
          ? { text: '...', kind: 'dots' }
          : null
  return {
    mood: v.expr === 'away' ? 'neutral' : v.expr,
    pose: v.expr === 'away' ? AWAY : v.config.camera ? cameraPose : undefined,
    voice: { talk: saying ? said.talk : aloud, yell },
    label: `This is you: ${LABEL[v.expr]}`,
    bubble,
    // A keyboard player's face drifts to bored unless they tap; gone quiet while playing, T talks. A light's sign has its key.
    hint: live && !v.config.camera && v.expr === 'bored' && !s.lights.on ? 'faces' : deadAir && v.config.mic === 'off' && handsPlaying(s) ? 'talk' : null,
  }
}
