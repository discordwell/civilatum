// A rubber stamp: the government's way of having an opinion. Inked texture, crooked, slams in when `landed`
// flips true.
import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../kit'
import './Stamp.css'

export function Stamp({
  children,
  tone = 'bad',
  shape = 'box',
  tilt = -8,
  landed = true,
  className,
  style,
}: {
  children: ReactNode
  tone?: 'good' | 'warn' | 'bad' | 'neutral'
  shape?: 'box' | 'ring'
  tilt?: number
  landed?: boolean
  className?: string
  style?: CSSProperties
}) {
  return (
    <span
      className={cx('sc-stamp', `sc-stamp-${tone}`, `sc-stamp-${shape}`, landed ? 'sc-stamp-landed' : 'sc-stamp-waiting', className)}
      style={{ ...style, ['--tilt' as string]: `${tilt}deg` }}
    >
      <span className="sc-stamp-ink">{children}</span>
    </span>
  )
}
