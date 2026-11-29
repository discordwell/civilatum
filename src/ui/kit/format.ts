// Small formatters shared by kit components. Pure, so they are unit-tested.
import type { Tone } from './world'

/** "0:09", "1:12", "12:00" from seconds; rounds up so a timer reads 0:00 only when it has run out. */
export function fmtTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** A signed delta: "+12", "−$24" (a real minus sign). `format` gets the absolute value. Zero has no sign. */
export function signed(n: number, format: (abs: number) => string = (a) => String(Math.round(a))): string {
  const body = format(Math.abs(n))
  if (n > 0) return `+${body}`
  if (n < 0) return `−${body}`
  return body
}

/** Which way is good for a number: money up is good, heat up is bad, a coin flip is a gamble. */
export type UpIs = 'good' | 'bad' | 'neutral' | 'gamble'

/** The tone of a change: green when it helps you, orange-red when it hurts, amber for a gamble. */
export function deltaTone(n: number, upIs: UpIs = 'good'): Tone {
  if (upIs === 'gamble') return 'warn'
  if (upIs === 'neutral' || n === 0) return 'neutral'
  return (n > 0) === (upIs === 'good') ? 'good' : 'bad'
}

/** How urgent a countdown looks from the share of its time left: calm, then amber, then red. */
export function deadlineTone(timeLeft: number, timeTotal: number): Tone {
  const left = timeTotal > 0 ? timeLeft / timeTotal : 0
  if (left > 0.5) return 'good'
  if (left > 0.25) return 'warn'
  return 'bad'
}
