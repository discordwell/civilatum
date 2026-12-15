// What the microphone sense and its fake share: listeners that can never break the sense, and the plain sentences a
// page shows when there is no voice.
import type { UnavailableReason, VoiceEvent, VoiceListener, VoiceStatus } from './types'

export function createEmitter() {
  const listeners = new Set<VoiceListener>()
  return {
    subscribe(listener: VoiceListener): () => void {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    emit(event: VoiceEvent): void {
      for (const listener of [...listeners]) {
        try {
          listener(event)
        } catch (err) {
          // A listener's bug is the game's to fix; the sense keeps listening.
          console.error('voice listener failed', err)
        }
      }
    },
  }
}

const MESSAGES: Record<UnavailableReason, string> = {
  unsupported: 'This browser cannot listen to a microphone here.',
  denied: 'The microphone is blocked. Allow it for this site in the browser to play with your voice.',
  'no-device': 'No microphone found.',
  busy: 'The microphone is in use by another app, or would not start.',
  ended: 'The microphone stopped: unplugged, or its permission was taken away.',
  failed: 'The microphone stopped working.',
}

export function unavailable(reason: UnavailableReason, message = MESSAGES[reason]): VoiceStatus {
  return { kind: 'unavailable', reason, message }
}
