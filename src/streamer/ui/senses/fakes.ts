// Scripted senses for a page with no devices: `?voice=fake`, `?speech=fake` and `?camera=fake` put each library's own
// fake behind the bridge, so a script plays a whole stream through the same path a player's microphone and camera
// take. A variant after a colon picks what the fake browser does: `?camera=fake:refused`, `?voice=fake:denied`,
// `?speech=fake:no-api`. A script says something with `window.streamer.senses.say('quiet waffle')`.
import type { FakeScriptName } from '../../senses/camera/fake'
import type { FakeOptions as SpeechFakeOptions, FakeLine } from '../../senses/speech/fake'
import type { UnavailableReason } from '../../senses/voice/types'
import { query } from '../url'

export type SenseKind = 'voice' | 'speech' | 'camera'

/** For each sense, null for the real device, or the fake's variant ('' for the default). */
export type FakeChoice = Record<SenseKind, string | null>

export function fakeChoice(q = query()): FakeChoice {
  const one = (k: SenseKind): string | null => {
    const v = q.get(k)
    return v === null || !v.startsWith('fake') ? null : v.slice(5)
  }
  return { voice: one('voice'), speech: one('speech'), camera: one('camera') }
}

const VOICE_OUTCOMES: readonly UnavailableReason[] = ['unsupported', 'denied', 'no-device', 'busy', 'ended', 'failed']

/** The voice fake's outcome: running unless the variant names a refusal. */
export const voiceOutcome = (variant: string): 'running' | UnavailableReason =>
  VOICE_OUTCOMES.find((o) => o === variant) ?? 'running'

const CAMERA_SCRIPTS: readonly FakeScriptName[] = ['cycle', 'swings', 'refused', 'hang', 'unsupported', 'failed']

/** The camera fake's script: every mood in turn by default. */
export const cameraScript = (variant: string): FakeScriptName => CAMERA_SCRIPTS.find((s) => s === variant) ?? 'cycle'

/** How often the speech fake looks for a line a script asked it to say. */
const SAY_POLL_MS = 300

/**
 * The speech fake's options. Its script is read again on every loop, so the lines a script asks for are handed over
 * at the next loop and said at once. Variants: no-api, prefixed-only, no-on-device, downloadable (a model to fetch),
 * deny (the microphone refused), refused (the download refused).
 */
export function speechFakeOptions(variant: string, said: FakeLine[]): SpeechFakeOptions {
  const browser =
    variant === 'no-api' || variant === 'prefixed-only' || variant === 'no-on-device' || variant === 'downloadable'
      ? variant
      : undefined
  return {
    ...(browser ? { browser } : {}),
    ...(variant === 'deny' ? { mic: 'deny' as const } : {}),
    ...(variant === 'refused' ? { browser: 'downloadable' as const, install: 'refused' as const } : {}),
    installMs: 1500,
    loopMs: SAY_POLL_MS,
    get script() {
      return said.splice(0)
    },
  }
}
