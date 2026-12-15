// How numbers read on Streamer Mode's screens: a broadcast ticker's, with real minus signs.
import { CLOCK } from '../sim/systems/clock'

/** A real minus sign, not a hyphen. */
export const MINUS = '−'

/** 9812 -> '9,812'. */
export const fmtInt = (n: number): string => Math.round(n).toLocaleString('en-US')

/** 12400 -> '$12,400'; negative amounts keep a real minus. */
export const fmtMoney = (n: number): string => `${n < 0 ? MINUS : ''}$${fmtInt(Math.abs(n))}`

/** Money in a tight spot: '$950', '$1.2k', '$250k', '$1.2M'. */
export function fmtCompact(n: number): string {
  const v = Math.abs(n)
  const body =
    v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M`
    : v >= 1e4 ? `${Math.round(v / 1e3)}k`
    : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}k`
    : `${Math.round(v)}`
  return `${n < 0 ? MINUS : ''}$${body}`
}

/** A signed rate a second: '+$6/s', '−$12/s', '+0.8/s'. */
export function fmtRate(n: number, money: boolean): string {
  const sign = n < -1e-9 ? MINUS : '+'
  const v = Math.abs(n)
  const body = money ? `$${v >= 10 ? fmtInt(v) : v.toFixed(v < 1 && v > 0 ? 1 : 0)}` : v.toFixed(1)
  return `${sign}${body}/s`
}

/** Seconds as 'm:ss', rounding up: '0:09'. */
export function fmtTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** How long the stream has run in game time, 'h:mm': 41 s in is '1:22' (two game minutes a real second). */
export function fmtUptime(sec: number): string {
  const min = Math.floor(sec * CLOCK.minPerSec)
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`
}
