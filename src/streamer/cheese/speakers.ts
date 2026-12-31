import type { Out } from '../../ui/audio/synth'
import { gameOnly } from '../ui/audio/speakers'

// Where one hears it. A browser opens the loudspeakers with the first key, tap or button and not before; and while nobody looks they are shut.

const OPENS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const

export interface Speakers { out(): Out | null; open(): void; close(): void }
export function speakers(): Speakers {
  let ctx: AudioContext | null = null
  let gain: GainNode | null = null
  const open = (): void => {
    if (!window.AudioContext || document.hidden) return
    if (!ctx) {
      try {
        ctx = new AudioContext({ latencyHint: 'interactive' })
        gain = gameOnly(ctx)
      } catch {
        // No loudspeaker, or too many pages that have one: he rolls in silence, and the next key asks again.
        void ctx?.close().catch(() => {})
        ctx = gain = null
        return
      }
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }
  const seen = (): void => {
    if (document.hidden) void ctx?.suspend().catch(() => {})
    else if (ctx) open()
  }
  for (const e of OPENS) window.addEventListener(e, open, { capture: true, passive: true })
  document.addEventListener('visibilitychange', seen)
  // Whoever has pressed something while the island was being built need not do it again.
  if (navigator.userActivation?.hasBeenActive) open()
  return {
    out: () => (ctx?.state === 'running' && gain ? { ctx, dest: gain } : null),
    open,
    close() {
      for (const e of OPENS) window.removeEventListener(e, open, { capture: true })
      document.removeEventListener('visibilitychange', seen)
      void ctx?.close().catch(() => {})
      ctx = null
    },
  }
}
