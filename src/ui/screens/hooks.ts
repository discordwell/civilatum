// Keys and timing for the screens outside the running day. The shell's key router ignores every key outside
// phase 'day', so each screen listens for its own while it is mounted.
import { useEffect, useRef, useState } from 'react'

type KeyHandler = (e: KeyboardEvent) => boolean | void

/**
 * How a screen outside the day waits for the player to stop typing. Mashing is the game's main verb, so a screen
 * that opens mid-mash takes no key until `minMs` after it opened AND no key has gone down for `quietMs`.
 */
export interface KeyGate {
  minMs: number
  quietMs: number
}

// The ending is the payoff of a whole run and the easiest to blow past into a new one: it waits longest.
export const KEY_GATES = {
  title: { minMs: 600, quietMs: 700 },
  brief: { minMs: 1200, quietMs: 800 },
  summary: { minMs: 1500, quietMs: 800 },
  ending: { minMs: 3000, quietMs: 1200 },
} satisfies Record<string, KeyGate>

/**
 * One screen's gate, opened at `openedAt` with the last keydown so far at `lastKeyAt`. `press(now)` records a
 * keydown and says whether it may act; once one may, the screen stays armed, so a deliberate digit and then Enter
 * both count. `readyAt()` is when the next key would act if none comes before.
 */
export function keyGate(g: KeyGate, openedAt: number, lastKeyAt = -Infinity) {
  let last = lastKeyAt
  let armed = false
  const at = () => Math.max(openedAt + g.minMs, last + g.quietMs)
  return {
    readyAt: () => (armed ? openedAt : at()),
    press(now: number): boolean {
      if (!armed && now >= at()) armed = true
      last = now
      return armed
    },
  }
}

// The last keydown anywhere, the running day's included, so a screen that opens mid-mash knows the player is
// still typing. Capture phase, so it sees keys whatever handles them.
let lastKeyAt = -Infinity
if (typeof window !== 'undefined') window.addEventListener('keydown', () => void (lastKeyAt = performance.now()), true)

/**
 * Is the key meant for a focused control (a Tab-focused button) rather than for the screen? Enter and Space
 * click it. Only Tab focuses a button (kit buttons keep focus where it was on a click). A button out of the Tab
 * order, like the summary's groceries, never takes the key, so Enter there is always the screen's.
 */
function forControl(e: KeyboardEvent): boolean {
  if (e.key !== 'Enter' && e.key !== ' ') return false
  const control = e.target instanceof Element ? e.target.closest('button, a, input, textarea, select') : null
  return control instanceof HTMLElement && control.tabIndex >= 0
}

/**
 * Listen for keys while the screen is mounted, behind the screen's `gate`. Return true from the handler when the
 * key was used. Returns whether the screen takes keys yet, for lighting up its key hints. Keys that arrive too
 * soon are swallowed, Enter and Space included, so they cannot click a focused button either. Held-key repeats
 * never count. The mouse is never gated.
 */
export function useScreenKeys(handler: KeyHandler, gate: KeyGate): boolean {
  const ref = useRef(handler)
  ref.current = handler
  const [ready, setReady] = useState(false)
  const { minMs, quietMs } = gate
  useEffect(() => {
    const g = keyGate({ minMs, quietMs }, performance.now(), lastKeyAt)
    let timer = 0
    const wake = () => {
      window.clearTimeout(timer)
      const wait = g.readyAt() - performance.now()
      if (wait <= 0) setReady(true)
      else timer = window.setTimeout(wake, wait)
    }
    const onKey = (e: KeyboardEvent) => {
      if (!g.press(performance.now())) {
        if (e.key === 'Enter' || e.key === ' ') e.preventDefault()
        return wake()
      }
      setReady(true)
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || forControl(e)) return
      if (ref.current(e)) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    wake()
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [minMs, quietMs])
  return ready
}

function reducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Milliseconds since mount, ticking on animation frames until `totalMs`, then frozen there. Everything on a
 * screen that counts up or lands in sequence reads this one clock. `skip()` jumps to the end; with reduced
 * motion it starts at the end.
 */
export function useTimeline(totalMs: number): { t: number; done: boolean; skip: () => void } {
  const [t, setT] = useState(() => (reducedMotion() ? totalMs : 0))
  const skipped = useRef(false)
  useEffect(() => {
    if (reducedMotion()) return
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const next = skipped.current ? totalMs : Math.min(totalMs, now - t0)
      setT(next)
      if (next < totalMs) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [totalMs])
  return {
    t,
    done: t >= totalMs,
    skip: () => {
      skipped.current = true
      setT(totalMs)
    },
  }
}

/** 0..1 eased progress of a step that starts at `start` ms and lasts `dur` ms on a timeline at `t`. */
export function stepAt(t: number, start: number, dur: number): number {
  if (dur <= 0) return t >= start ? 1 : 0
  const k = Math.min(1, Math.max(0, (t - start) / dur))
  return 1 - Math.pow(1 - k, 3)
}
