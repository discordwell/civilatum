// Bars and rings: a meter, a segmented meter, a deadline bar and a countdown ring.
import type { CSSProperties, ReactNode } from 'react'
import { deadlineTone, fmtTimer } from './format'
import { cx, useWorld, worldClass } from './world'
import type { Tone, World } from './world'
import './Meter.css'

const clamp01 = (x: number) => (x > 1 ? 1 : x > 0 ? x : 0)
type Size = 'sm' | 'md' | 'lg'

export interface MeterMark {
  /** 0..1 along the bar. */
  at: number
  /** A tiny caption: "Press notices at 70". */
  label?: ReactNode
  /** Which side of the line the label sits on. Default: right, or left near the end of the bar. */
  side?: 'left' | 'right'
  tone?: Tone
}

export interface MeterProps {
  /** 0..1, clamped. */
  value: number
  world?: World
  tone?: Tone
  size?: Size
  /** 0..1: a striped stretch from `value` to here. What a choice would do, or bonus time. */
  ghost?: number
  ghostTone?: Tone
  /** Threshold lines along the bar. */
  marks?: MeterMark[]
  /** Fill from the right (negative momentum). */
  fromRight?: boolean
  /** Striped fill: spent, overdue, limit hit. */
  striped?: boolean
  /** Spoken name for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

/** A horizontal meter. Flat and ruled at work, a glowing pill at home, a skewed ticked HUD bar in the game. */
export function Meter({ value, world, tone = 'good', size = 'md', ghost, ghostTone, marks, fromRight, striped, label, className, style }: MeterProps) {
  const w = useWorld(world)
  const v = clamp01(value)
  const g = ghost === undefined ? null : clamp01(ghost)
  const lo = g === null ? 0 : Math.min(v, g)
  const hi = g === null ? 0 : Math.max(v, g)
  const labelled = marks?.some((m) => m.label)
  return (
    <div
      className={cx('k-meter', worldClass(w, tone), `k-${size}`, fromRight && 'k-from-right', striped && 'k-striped', labelled && 'k-has-labels', className)}
      style={style}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <div className="k-meter-track">
        <i className="k-meter-fill" style={{ ['--v' as string]: v }} />
        {g !== null && hi > lo && <i className={cx('k-meter-ghost', `k-tone-${ghostTone ?? tone}`)} style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }} />}
      </div>
      {marks?.map((m, i) => (
        <span key={i} className={cx('k-meter-mark', m.tone && `k-tone-${m.tone}`, (m.side ?? (m.at > 0.75 ? 'left' : 'right')) === 'left' && 'k-mark-r')} style={{ left: `${clamp01(m.at) * 100}%` }}>
          {m.label && <span className="k-meter-mark-label">{m.label}</span>}
        </span>
      ))}
    </div>
  )
}

export interface SegmentedMeterProps {
  /** A count of equal blocks, or relative widths (the tier bar: [3, 5, 8, 12, 17, 23, 30]). */
  segments: number | number[]
  /** How many blocks are full: 5.8 = five full, the sixth 80% full. */
  filled: number
  world?: World
  tone?: Tone
  /** 'level': every full block is bright (security). 'stages': finished blocks dim, the current one glows (tiers). */
  mode?: 'level' | 'stages'
  size?: Size
  label?: string
  className?: string
  style?: CSSProperties
}

/** A meter made of blocks: job security chunks, the tier ladder, account slots. */
export function SegmentedMeter({ segments, filled, world, tone = 'good', mode = 'level', size = 'md', label, className, style }: SegmentedMeterProps) {
  const w = useWorld(world)
  const weights = typeof segments === 'number' ? Array.from({ length: Math.max(0, Math.floor(segments)) }, () => 1) : segments
  return (
    <div
      className={cx('k-seg', worldClass(w, tone), `k-${size}`, `k-seg-${mode}`, className)}
      style={style}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={weights.length}
      aria-valuenow={Math.round(filled * 10) / 10}
    >
      {weights.map((wt, i) => {
        const f = clamp01(filled - i)
        return (
          <span key={i} className={cx('k-seg-block', f >= 1 ? 'k-full' : f > 0 ? 'k-now' : 'k-empty')} style={{ flexGrow: wt }}>
            {f > 0 && <i className="k-seg-fill" style={{ ['--v' as string]: f }} />}
          </span>
        )
      })}
    </div>
  )
}

export interface DeadlineBarProps {
  timeLeft: number
  timeTotal: number
  world?: World
  size?: Size
  /** true shows the time left ("0:09") after the bar; or pass your own text ("Due in 42 min"). */
  label?: ReactNode | boolean
  /** Show time left shrinking (a burning fuse) instead of time used filling up. */
  drain?: boolean
  className?: string
  style?: CSSProperties
}

/** Time running out: fills (or drains) and turns from calm to amber to red; striped once overdue. */
export function DeadlineBar({ timeLeft, timeTotal, world, size = 'sm', label, drain, className, style }: DeadlineBarProps) {
  const w = useWorld(world)
  const over = timeLeft <= 0
  const tone = deadlineTone(timeLeft, timeTotal)
  const left = timeTotal > 0 ? clamp01(timeLeft / timeTotal) : 0
  const text = label === true ? (over ? 'Overdue' : fmtTimer(timeLeft)) : label === false ? null : label
  return (
    <div className={cx('k-deadline', worldClass(w, tone), over && 'k-over', className)} style={style}>
      <Meter value={over ? 1 : drain ? left : 1 - left} world={w} tone={tone} size={size} striped={over} label="Time left" />
      {text !== null && text !== undefined && <span className="k-deadline-label">{text}</span>}
    </div>
  )
}

export interface CountdownRingProps {
  timeLeft: number
  timeTotal: number
  /** Diameter in px. Default 38. */
  size?: number
  world?: World
  /** Replaces the time in the middle. */
  children?: ReactNode
  label?: string
  className?: string
}

const R = 16
const C = 2 * Math.PI * R

/** A draining ring with the seconds in the middle; rings red in its last quarter. */
export function CountdownRing({ timeLeft, timeTotal, size = 38, world, children, label, className }: CountdownRingProps) {
  const w = useWorld(world)
  const tone = deadlineTone(timeLeft, timeTotal)
  const left = timeTotal > 0 ? clamp01(timeLeft / timeTotal) : 0
  return (
    <span
      className={cx('k-ring', worldClass(w, tone), tone === 'bad' && timeLeft > 0 && 'k-ringing', className)}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.3) }}
      role="timer"
      aria-label={label ?? `${Math.ceil(Math.max(0, timeLeft))} seconds left`}
    >
      <svg viewBox="0 0 38 38" aria-hidden="true">
        <circle className="k-ring-track" cx="19" cy="19" r={R} />
        <circle className="k-ring-arc" cx="19" cy="19" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - left)} />
      </svg>
      <b className="k-ring-text">{children ?? fmtTimer(timeLeft)}</b>
    </span>
  )
}
