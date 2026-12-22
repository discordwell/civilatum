// The film's clock. Each shot counts its own steps from the moment it is cut to. Time stops while the tab is hidden.
import { useEffect, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'

export interface Steps {
  /** How many of the times have passed. */
  step: number
  /** Seconds since the cut, for what moves on every frame. */
  clock: MutableRefObject<number>
}

/** Counts through `times` (seconds since the cut, rising) and calls `onStep` with the count as each one passes. */
export function useSteps(times: readonly number[], onStep?: (step: number) => void): Steps {
  const [step, setStep] = useState(0)
  const clock = useRef(0)
  const latest = useRef({ times, onStep })
  latest.current = { times, onStep }
  useEffect(() => {
    let raf = 0
    let was = performance.now()
    let at = 0
    clock.current = 0
    const frame = (now: number): void => {
      raf = requestAnimationFrame(frame)
      clock.current += Math.min(0.25, Math.max(0, now - was) / 1000)
      was = now
      while (clock.current >= (latest.current.times[at] ?? Infinity)) {
        at++
        setStep(at)
        latest.current.onStep?.(at)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return { step, clock }
}

/** The player asked their system for less motion: still pictures that change. The CSS half is in look.css. */
export const isStill = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
