// Juice for numbers: a signed, coloured delta, and a number that bumps and throws its change into the air.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { deltaTone, signed } from './format'
import type { UpIs } from './format'
import { cx } from './world'
import type { Tone } from './world'
import './NumberPop.css'

const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

/**
 * A signed, coloured change: <Delta value={-24} format={fmtMoney} /> reads "−$24" in the bad colour.
 * upIs="gamble" reads "±25" in amber: it could go either way.
 */
export function Delta({ value, format, upIs = 'good', suffix, className }: { value: number; format?: (abs: number) => string; upIs?: UpIs; suffix?: ReactNode; className?: string }) {
  return (
    <span className={cx('k-delta', `k-tone-${deltaTone(value, upIs)}`, className)}>
      {upIs === 'gamble' ? `±${(format ?? String)(Math.abs(value))}` : signed(value, format)}
      {suffix}
    </span>
  )
}

/** The change since the last pop when it is big enough to show, else null (small drifts accumulate). */
export function popDelta(base: number, value: number, minDelta: number): number | null {
  const d = value - base
  return Number.isFinite(d) && Math.abs(d) >= minDelta && d !== 0 ? d : null
}

export interface NumberPopProps {
  value: number
  /** How the number reads. Default: rounded with thousands separators. Pass fmtMoney for money. */
  format?: (n: number) => string
  /** How the popped change reads, given its absolute value. Default: `format`. */
  formatDelta?: (abs: number) => string
  /** Smallest change that pops. Smaller changes add up until they reach it. Default 1. */
  minDelta?: number
  /** Which direction is good for the player. Default 'good' (up is good). */
  upIs?: UpIs
  /** Where the change floats: 'above' (default), 'below' (for numbers at the top edge), 'right', or 'none': said elsewhere. */
  at?: 'above' | 'below' | 'right' | 'none'
  className?: string
}

interface Pop { id: number; text: string; tone: Tone; big: boolean }

function reducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** A number that counts to its new value, bumps, and floats its signed change off: money, heat, rapport. */
export function NumberPop({ value, format = fmtInt, formatDelta, minDelta = 1, upIs = 'good', at = 'above', className }: NumberPopProps) {
  const base = useRef(value)
  const latest = useRef(value)
  latest.current = value
  const [tween, setTween] = useState<number | null>(null)
  const shownRef = useRef(value)
  const [pops, setPops] = useState<Pop[]>([])
  const [bump, setBump] = useState<{ n: number; tone: Tone }>({ n: 0, tone: 'neutral' })
  const nextId = useRef(0)
  const timers = useRef(new Set<number>())
  const raf = useRef(0)

  useEffect(() => {
    const d = popDelta(base.current, value, minDelta)
    if (d === null) return
    base.current = value
    const tone = deltaTone(d, upIs)
    const id = ++nextId.current
    setPops((p) => [...p.slice(-3), { id, text: signed(d, formatDelta ?? format), tone, big: Math.abs(d) >= minDelta * 10 }])
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      setPops((p) => p.filter((x) => x.id !== id))
    }, 1000)
    timers.current.add(t)
    setBump((b) => ({ n: b.n + 1, tone }))
    if (reducedMotion()) return
    // Count from what is on screen now to the latest value, easing out over 450 ms.
    const from = shownRef.current
    const t0 = performance.now()
    cancelAnimationFrame(raf.current)
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 450)
      const eased = 1 - Math.pow(1 - k, 3)
      const v = from + (latest.current - from) * eased
      shownRef.current = v
      if (k < 1) {
        setTween(v)
        raf.current = requestAnimationFrame(step)
      } else setTween(null)
    }
    raf.current = requestAnimationFrame(step)
  }, [value, minDelta]) // format and upIs are read at the moment of change; only the value drives a pop

  useEffect(() => {
    const live = timers.current
    return () => {
      cancelAnimationFrame(raf.current)
      for (const t of live) window.clearTimeout(t)
    }
  }, [])

  const shown = tween ?? value
  if (tween === null) shownRef.current = value
  return (
    <span className={cx('k-num', className)}>
      <span key={bump.n} className={cx('k-num-v', bump.n > 0 && 'k-num-bump', `k-tone-${bump.tone}`)}>
        {format(shown)}
      </span>
      {at !== 'none' && pops.map((p) => (
        <span key={p.id} className={cx('k-pop', `k-pop-${at}`, `k-tone-${p.tone}`, p.big && 'k-pop-big')} aria-hidden="true">
          {p.text}
        </span>
      ))}
    </span>
  )
}
