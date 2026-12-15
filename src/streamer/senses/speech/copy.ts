// The speech sense's words for the player: what the browser can do, and why listening stopped. Plain and short, since
// they show beside a button.
import type { ListenStop, SpeechSupport } from './types'

// SPEC section 6 (coordinator, 2026-12-14): shown before any device is opened, "in these words or shorter".
export const PRIVACY_NOTICE =
  'Your microphone and camera are processed in this browser. Nothing is recorded or sent anywhere.'

const mb = (bytes: number): string => `${Math.round(bytes / 1e6)} MB`

const WHERE = 'Chrome 139 or later, or Firefox 160 or later, on a desktop computer can.'

export function supportText(s: SpeechSupport): string {
  switch (s.kind) {
    case 'checking':
      return 'Checking what this browser can do.'
    case 'ready':
      return 'Speech recognition is ready on this device.'
    case 'downloadable':
      if (s.failed === 'refused') return 'The browser refused the download. Press Download again.'
      if (s.failed === 'failed') return 'The download did not finish. Try again.'
      return (
        'Turn speech recognition on for this site. ' +
        `If the browser lacks its English model, it downloads up to ${mb(s.bytes)} once.`
      )
    case 'downloading':
      return `Getting the speech model, up to ${mb(s.bytes)}. The browser does not say how far along it is.`
    case 'unsupported':
      return s.why === 'no-api'
        ? `This browser has no speech recognition. ${WHERE}`
        : `This browser cannot keep speech recognition on this device, so the game does not use it. ${WHERE}`
  }
}

export function stopText(why: ListenStop): string {
  switch (why) {
    case 'stopped':
      return 'Not listening.'
    case 'not-allowed':
      return 'The microphone was refused. Allow it in the site settings to talk to chat.'
    case 'no-microphone':
      return 'No microphone found, or it was unplugged.'
    case 'not-ready':
      return 'Speech recognition is not ready on this device, so nothing was opened.'
    case 'failed':
      return 'Speech recognition kept stopping, so it was turned off. Start it again to retry.'
  }
}
