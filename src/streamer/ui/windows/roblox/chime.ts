// The milestone chime (look.md 14: "A milestone chime: Cars."): Civilatum's store-free tier fanfare, a step higher for
// each build. Its own small audio graph, opened on the first tier-up; by then the player has pressed keys, so the
// browser lets it play.
import { SOUNDS } from '../../../../ui/audio/sounds'
import type { Out } from '../../../../ui/audio/synth'

const VOLUME = 0.45

let out: Out | null = null

export function chime(tier: number): void {
  if (typeof AudioContext === 'undefined') return
  try {
    if (!out) {
      const ctx = new AudioContext()
      const gain = ctx.createGain()
      gain.gain.value = VOLUME
      gain.connect(ctx.destination)
      out = { ctx, dest: gain }
    }
    const ctx = out.ctx as AudioContext
    if (ctx.state === 'suspended') void ctx.resume()
    SOUNDS.tierUp.play(out, ctx.currentTime + 0.03, { n: tier })
  } catch {
    // No audio device, or the browser refused it: the toast and the meter still mark the moment.
  }
}
