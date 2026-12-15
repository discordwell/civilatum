// The microphone as five bars, sized for the facecam's corner (look.md: "the mic level bottom-right"). The bars stand
// at the voice's level against the player's normal voice; they light green while the player talks and go hot while
// they yell. With no microphone they sit grey. It draws from a reading alone, so the sim's state can drive it too.
import type { VoiceReading } from './types'
import './mic-meter.css'

const SHAPE = [0.5, 0.78, 1, 0.78, 0.5]

export interface MicMeterProps {
  reading: VoiceReading | null
  /** No microphone (off, refused, unsupported): grey bars, at rest. */
  off?: boolean
  /** Bar height in pixels (the corner meter is 14). */
  height?: number
}

export type MicState = 'off' | 'quiet' | 'talking' | 'yelling'

export function micState(reading: VoiceReading | null, off = false): MicState {
  if (off || !reading) return 'off'
  return reading.yelling ? 'yelling' : reading.talking ? 'talking' : 'quiet'
}

const LABEL: Record<MicState, string> = {
  off: 'Microphone off',
  quiet: 'Microphone on, quiet',
  talking: 'Talking',
  yelling: 'Yelling',
}

export function MicMeter({ reading, off = false, height = 14 }: MicMeterProps) {
  const state = micState(reading, off)
  const level = state === 'off' ? 0 : reading!.level
  return (
    <span className="sv-meter" data-state={state} style={{ height }} role="img" aria-label={LABEL[state]} title={LABEL[state]}>
      {SHAPE.map((k, i) => {
        // Each bar lights from its own share of the level, so a quiet voice lights the middle bar first. Sound that is
        // not a voice (keys, music) barely moves them: the bars are the voice.
        const lit =
          state === 'off' ? 0.18 : state === 'quiet' ? Math.max(0.18, Math.min(0.3, level)) : Math.max(0.18, Math.min(1, level * 1.35 * k + 0.12))
        return <i key={i} style={{ height: Math.max(3, Math.round(height * k * lit)) }} />
      })}
    </span>
  )
}
