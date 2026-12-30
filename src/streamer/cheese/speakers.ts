import type { Out } from '../../ui/audio/synth'

// Where one hears it. A browser opens the loudspeakers with the first key, tap or button and not before; and while nobody looks they are shut.

/** As loud as the desk has its games (ui/audio/engine.ts). */
const GAIN = 0.8
const OPENS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const

export interface Speakers { out(): Out | null; open(): void; close(): void }
export function speakers(): Speakers {
  let ctx: AudioContext | null = null
  let gain: GainNode | null = null
  const open = (): void => {
    if (!window.AudioContext || document.hidden) return
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      gain = ctx.createGain()
      gain.gain.value = GAIN
      const limit = ctx.createDynamicsCompressor()
      limit.threshold.value = -6
      limit.ratio.value = 20
      gain.connect(limit).connect(ctx.destination)
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }
  const seen = (): void => {
    if (document.hidden) void ctx?.suspend().catch(() => {})
    else if (ctx) open()
  }
  for (const e of OPENS) window.addEventListener(e, open, { capture: true, passive: true })
  document.addEventListener('visibilitychange', seen)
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
