// Small labels: a status pill (working, waiting, Compromised, Talking) and a count badge (37, LIVE, 12 new).
import type { ReactNode } from 'react'
import { cx, useWorld, worldClass } from './world'
import type { Tone, World } from './world'
import './Pill.css'

export interface StatusPillProps {
  tone?: Tone
  world?: World
  /** Filled with the tone (dev chips always are). Otherwise a tinted label. */
  solid?: boolean
  /** A status dot before the text. Default: on in dev, off elsewhere. */
  dot?: boolean
  /** Breathes, for states that want you now. */
  pulse?: boolean
  /** Knocked crooked, for things that have gone off the rails. */
  tilt?: boolean
  className?: string
  children: ReactNode
}

/** A status label: a glowing chip at home, a square tag at work, a soft pill in the game layer. */
export function StatusPill({ tone = 'neutral', world, solid, dot, pulse, tilt, className, children }: StatusPillProps) {
  const w = useWorld(world)
  const showDot = dot ?? w === 'dev'
  return (
    <span className={cx('k-pill', worldClass(w, tone), (solid || w === 'dev') && 'k-solid', pulse && 'k-pulse', tilt && 'k-tilt', className)}>
      {showDot && <i className="k-pill-dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

export interface BadgeProps {
  /** A count, or a short word like "LIVE". A count of 0 draws nothing unless `showZero`. */
  children: number | string
  tone?: Tone
  world?: World
  /** Counts above this read "99+". Default 99. */
  max?: number
  showZero?: boolean
  className?: string
}

/** A count badge: red square on the gov taskbar, a pill on a dev tab, a round pip in the game layer. */
export function Badge({ children, tone = 'bad', world, max = 99, showZero, className }: BadgeProps) {
  const w = useWorld(world)
  if (typeof children === 'number' && children <= 0 && !showZero) return null
  const text = typeof children === 'number' ? (children > max ? `${max}+` : String(Math.round(children))) : children
  return <span className={cx('k-badge', worldClass(w, tone), text.length > 2 && 'k-badge-wide', className)}>{text}</span>
}
