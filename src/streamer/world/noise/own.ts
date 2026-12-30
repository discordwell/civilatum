import type { Out } from '../../../ui/audio/synth'
import { gameOnly } from '../../ui/audio/speakers'

/** Loudspeakers of a page's own, for a world that is not on the desk. They open with the first key or click, as browsers want it. */
export function ownOut(): { out(): Out | null; close(): void } {
  let ctx: AudioContext | null = null
  let gain: GainNode | null = null
  const open = () => {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      gain = gameOnly(ctx)
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  }
  window.addEventListener('pointerdown', open, true)
  window.addEventListener('keydown', open, true)
  // Whoever has pressed something while it was loading need not do it again.
  if (navigator.userActivation?.hasBeenActive) open()
  return {
    out: () => (ctx?.state === 'running' ? { ctx, dest: gain! } : null),
    close() {
      window.removeEventListener('pointerdown', open, true)
      window.removeEventListener('keydown', open, true)
      void ctx?.close().catch(() => {})
      ctx = null
    },
  }
}
