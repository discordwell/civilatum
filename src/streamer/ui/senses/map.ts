// What each sense's event becomes in the game: pure, and no rule. What counts (a big face, a name said, a yell) is
// decided by the sim's tuning or the sense's own, so a bot and a test reach the same thresholds the player does.
import { oneDeadwatch } from '../../deadwatch/name'
import type { PoseInput } from '../../senses/avatar/types'
import type { FacePose } from '../../senses/camera/types'
import type { SpokenName } from '../../senses/speech/types'
import type { VoiceReading } from '../../senses/voice/types'
import type { Expr, SensesAction } from '../../sim/systems/senses/types'
import type { GameState } from '../../sim/types'

/** The last microphone report the bridge sent: when (ms), and whether it said talk and yell. */
export interface VoiceSent {
  at: number
  talking: boolean
  yell: boolean
}

/** Is a reading due as a report? Ten a second, and at once when talk or a yell starts or stops. */
export const voiceDue = (last: VoiceSent, r: VoiceReading, nowMs: number): boolean =>
  r.talking !== last.talking || r.yelling !== last.yell || nowMs - last.at >= 100

/** The voice meter's reading as the sim's microphone report, with the meter's clock to time talk by. */
export const voiceAction = (r: VoiceReading): SensesAction => ({
  type: 'stream/voice',
  speaking: r.talking,
  level: r.level,
  yell: r.yelling,
  ms: r.atMs,
})

/** A caption as the words the sim matches names and exclamations in. Null for an empty interim caption. */
export function heardAction(text: string, final: boolean): Extract<SensesAction, { type: 'stream/heard' }> | null {
  const words = oneDeadwatch(text).split(/\s+/).filter((w) => w.length > 0)
  return words.length === 0 ? null : { type: 'stream/heard', words, final }
}

/** The camera's mood with its strength: the sim decides whether the face is big enough to count. */
export const faceAction = (mood: Expr, strength: number): SensesAction => ({ type: 'stream/face', expr: mood, strength })

/**
 * The camera's pose as the cartoon takes it. Both are already mirrored like a selfie view. The camera measures turn,
 * tilt and nod in units of 40, 30 and 25 degrees, and each brow from -1 (a scowl) to 1 (raised); the cartoon takes
 * degrees, a raise of 0..1 per brow and one furrow for both. The mouth's frown and pucker are left to the mood's idle.
 */
export function avatarPose(p: FacePose): PoseInput {
  if (!p.present) return { present: false }
  return {
    present: true,
    head: { yaw: p.turn * 40, roll: p.tilt * 30, pitch: p.nod * 25 },
    eyes: { openScreenLeft: p.eyeLeft, openScreenRight: p.eyeRight },
    brows: {
      raiseScreenLeft: Math.max(0, p.browLeft),
      raiseScreenRight: Math.max(0, p.browRight),
      furrow: Math.max(0, -(p.browLeft + p.browRight) / 2),
    },
    mouth: { open: p.mouthOpen, smile: p.smile },
  }
}

/**
 * The names on screen for the recognizer's phrase list: the rainbow viewer waiting for a shout-out. Matching is the
 * sim's (chat's match.ts); the list only helps the recognizer spell an odd name.
 */
export function namesOnScreen(s: GameState): SpokenName[] {
  const r = s.chat.rainbow
  return r ? [{ id: String(r.id), display: r.name, say: r.say, rainbow: true }] : []
}
