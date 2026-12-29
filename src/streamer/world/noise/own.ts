import type { Out } from '../../../ui/audio/synth'
import { GAME_GAIN } from '../../ui/audio/engine'

/** Loudspeakers of a page's own, for a world that is not on the desk. They open with the first key or click, as browsers want it. */
export function ownOut(): { out(): Out | null; close(): void } {
  let ctx: AudioContext | null = null
  let gain: GainNode | null = null
  const open = () => {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      gain = ctx.createGain()
      gain.gain.value = GAME_GAIN
      const limit = ctx.createDynamicsCompressor()
      Object.assign(limit.threshold, { value: -6 })
      Object.assign(limit.ratio, { value: 20 })
      gain.connect(limit).connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  }
  window.addEventListener('pointerdown', open, true)
  window.addEventListener('keydown', open, true)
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
