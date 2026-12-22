// How a bar goes up. Most go up the way the template animates everything. Today's, at her second meeting, takes as long
// as she holds the line (script.ts CallLine.hold), and nobody can tell from its start how it ends.
import { useEffect, useRef, useState } from 'react'

const still = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (x: number): number => Math.min(1, Math.max(0, x))
const outCubic = (t: number): number => 1 - (1 - clamp(t)) ** 3
const inOut = (t: number): number => ((x) => x * x * (3 - 2 * x))(clamp(t))

/** Up, a little too far, and back: 0..1 of the way there. */
export function bounce(t: number): number {
  const x = clamp(t)
  return x < 0.62 ? inOut(x / 0.62) * 1.045 : 1 + 0.045 * (1 - inOut((x - 0.62) / 0.38))
}

/** The first stretch is the same whatever is coming: this much of the way to the line, in this much of the time. */
const DASH = { to: 0.62, by: 0.27 }
/** When a bar that is not going to make it turns red. */
export const SHORT_FALL = 0.94
/** When a bar that makes it is at the line. */
const OVER_AT = 0.8

/** Today's bar, `t` (0..1) into the hold: how high it is, on its way to `level`. The line it has to reach is at `line`. */
export function creep(t: number, level: number, line: number): number {
  const dash = line * DASH.to
  if (level <= dash) {
    // It stops while it still looks as if it is getting going. A moment later it tries once more, and that was it.
    const speed = dash / DASH.by
    const until = level / speed
    const again = 0.012 * Math.max(0, Math.sin(Math.PI * clamp((t - 0.58) / 0.16)))
    return Math.min(level, level * outCubic((t / until) * 0.6)) + again
  }
  if (t < DASH.by) return dash * (1 - (1 - t / DASH.by) ** 1.5)
  if (level >= line) {
    if (t < OVER_AT) return dash + (line - dash) * outCrawl((t - DASH.by) / (OVER_AT - DASH.by))
    return line + (level - line) * bounce((t - OVER_AT) / (1 - OVER_AT))
  }
  // Slower and slower, a last push, and it settles where it is.
  const crawl = dash + (level - dash) * outCrawl((t - DASH.by) / (0.86 - DASH.by))
  return crawl + 0.006 * Math.sin(Math.PI * clamp((t - 0.74) / 0.2))
}
const outCrawl = (t: number): number => 1 - (1 - clamp(t)) ** 1.9

/**
 * Milliseconds since `on` came true, a new number every frame until `ms`. It is `ms` at once with reduced motion, or
 * for something that had finished before it was drawn (`done`).
 */
export function useSince(on: boolean, ms: number, done = false): number {
  const [at, setAt] = useState(done || (on && still()) ? ms : 0)
  const ended = useRef(done)
  useEffect(() => {
    if (!on || ended.current) return
    if (still()) return setAt(ms)
    const t0 = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      setAt(Math.min(ms, Math.max(0, now - t0)))
      if (now - t0 < ms) raf = requestAnimationFrame(step)
      else ended.current = true
    })
    return () => cancelAnimationFrame(raf)
  }, [on, ms])
  return at
}
