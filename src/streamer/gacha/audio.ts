// Gacha Gamblor's own audio out: a master level into a gentle compressor, so a jackpot's pile of voices never clips.
// Made at once and woken by the first press anywhere on the page (a browser starts audio only after a gesture).
import { useEffect, useState } from 'react'
import type { Out } from '../../ui/audio/synth'

export function useAudio(mute: boolean, level: number): Out | null {
  const [out, setOut] = useState<Out | null>(null)
  useEffect(() => {
    if (mute || typeof AudioContext === 'undefined') return
    const ctx = new AudioContext()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 4
    comp.attack.value = 0.004
    comp.release.value = 0.2
    const master = ctx.createGain()
    master.gain.value = level
    master.connect(comp)
    comp.connect(ctx.destination)
    // A press that wakes the audio can also close the window it plays for (Alt+3 puts Deadwatch in Gacha Gamblor's
    // slot): the wake then rejects, as nothing is left to wake (verify-keysplay-w3e-r1: "AudioContext is closed").
    const wake = () => void ctx.resume().catch(() => {})
    window.addEventListener('pointerdown', wake, { capture: true })
    window.addEventListener('keydown', wake, { capture: true })
    setOut({ ctx, dest: master })
    return () => {
      window.removeEventListener('pointerdown', wake, { capture: true })
      window.removeEventListener('keydown', wake, { capture: true })
      void ctx.close().catch(() => {})
    }
  }, [mute, level])
  return out
}
