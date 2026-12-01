// Small view-state hooks for the work laptop. None of them touch the game state.
import { useCallback, useEffect, useRef, useState } from 'react'
import { SIM_MIN_PER_SEC } from '../../sim/types'

/**
 * A bureaucratic reply that shows for a few seconds after you click a decorative button or press a key with nothing
 * to do: in the inbox status bar, or as a Slackerbot note while Slacker is in front. `where` is the app it was said
 * in, so a line about the mail app never follows you into Slacker, or the other way.
 */
export function useJokes<W>(): { line: { text: string; where: W } | null; say: (text: string, where: W) => void } {
  const [line, setLine] = useState<{ text: string; where: W } | null>(null)
  const timer = useRef<number | null>(null)
  const say = useCallback((text: string, where: W) => {
    setLine({ text, where })
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLine(null), 4200)
  }, [])
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )
  return { line, say }
}

/**
 * How fast the breach meter is moving, in points per in-game hour, measured from what the screen has seen over
 * the last few seconds of play. Display only: the rate is whatever the sim did, not a rule restated here.
 */
export function useBreachRate(breach: number, elapsedSec: number): number {
  const samples = useRef<{ t: number; b: number }[]>([])
  const list = samples.current
  const last = list[list.length - 1]
  if (!last || elapsedSec < last.t) list.splice(0, list.length, { t: elapsedSec, b: breach })
  else if (elapsedSec - last.t >= 0.25) list.push({ t: elapsedSec, b: breach })
  while (list.length > 2 && elapsedSec - list[0]!.t > 4) list.shift()
  const first = list[0]!
  const dt = elapsedSec - first.t
  if (dt < 0.5) return 0
  return ((breach - first.b) / dt / SIM_MIN_PER_SEC) * 60
}

/** A value that is set for about a second, then clears: which window to flash when its taskbar button is clicked. */
export function useFlash<T>(ms = 1100): { on: T | null; set: (v: T) => void } {
  const [on, setOn] = useState<T | null>(null)
  const timer = useRef<number | null>(null)
  const set = useCallback(
    (v: T) => {
      setOn(v)
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setOn(null), ms)
    },
    [ms],
  )
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )
  return { on, set }
}
