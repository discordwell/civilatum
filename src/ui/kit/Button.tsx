// Buttons in three worlds, a press-and-hold button for mouse-only typing, and the numbered choice row used
// by ping replies, decision cards and neighbour pitches.
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, MouseEvent, PointerEvent, ReactNode } from 'react'
import { Kbd } from './Kbd'
import { cx, useWorld, worldClass } from './world'
import type { Tone, World } from './world'
import './Button.css'

export type ButtonVariant = 'default' | 'primary' | 'danger' | 'warn' | 'good'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  world?: World
  variant?: ButtonVariant
  size?: ButtonSize
  /** Shows a key cap, e.g. keyHint="R". The button does not listen for the key; register it with useViewKeys. */
  keyHint?: string
  /** Where the key cap sits. Default: 'start' in the game world, 'end' on the laptops. */
  keyAt?: 'start' | 'end'
  /** Toggled on (a selected tab-like button, the laptop you are looking at). */
  active?: boolean
  /** Full width. */
  block?: boolean
}

const TINT: Partial<Record<ButtonVariant, Tone>> = { danger: 'bad', warn: 'warn', good: 'good' }

// Clicking must not move keyboard focus onto the button: the player's next Space or Enter is mashing, and a
// focused button would swallow it as a second click.
function keepFocus(e: MouseEvent<HTMLButtonElement>) {
  e.preventDefault()
}

/** A button. `variant` picks meaning (primary, danger...), `world` picks the look. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { world, variant = 'default', size = 'md', keyHint, keyAt, active, block, className, children, onMouseDown, ...rest },
  ref,
) {
  const w = useWorld(world)
  const tint = TINT[variant]
  const at = keyAt ?? (w === 'game' ? 'start' : 'end')
  const invertKey = w === 'game' && (variant === 'primary' || active)
  const key = keyHint ? <Kbd k={keyHint} size={w === 'game' && size !== 'sm' ? (size === 'lg' ? 'lg' : 'md') : 'sm'} invert={invertKey} /> : null
  return (
    <button
      ref={ref}
      type="button"
      className={cx('k-btn', worldClass(w, tint), `k-${size}`, `k-v-${variant}`, tint && 'k-btn-tint', active && 'k-on', block && 'k-block', className)}
      aria-pressed={active === undefined ? undefined : active}
      onMouseDown={(e) => {
        keepFocus(e)
        onMouseDown?.(e)
      }}
      {...rest}
    >
      <span className="k-btn-in">
        {at === 'start' && key}
        {children !== undefined && children !== null && <span className="k-btn-label">{children}</span>}
        {at === 'end' && key}
      </span>
    </button>
  )
})

export interface HoldButtonProps extends Omit<ButtonProps, 'onClick'> {
  /** Called once on press, then `rate` times a second while held. */
  onFire: () => void
  /** Fires per second while held. Default 8, a little slower than a human mashing. */
  rate?: number
}

/** Press and hold to fire `onFire` repeatedly: the mouse-only way to type. A keyboard click fires once. */
export function HoldButton({ onFire, rate = 8, disabled, className, onPointerDown, onPointerUp, ...rest }: HoldButtonProps) {
  const fire = useRef(onFire)
  fire.current = onFire
  const timer = useRef<number | null>(null)
  const [holding, setHolding] = useState(false)

  const stop = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
    setHolding(false)
  }, [])
  useEffect(() => stop, [stop])
  useEffect(() => {
    if (disabled) stop()
  }, [disabled, stop])
  useEffect(() => {
    if (!holding) return
    window.addEventListener('blur', stop)
    return () => window.removeEventListener('blur', stop)
  }, [holding, stop])

  const start = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e)
    if (disabled || e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    stop()
    fire.current()
    timer.current = window.setInterval(() => fire.current(), 1000 / Math.max(0.5, rate))
    setHolding(true)
  }

  return (
    <Button
      {...rest}
      disabled={disabled}
      className={cx('k-hold', holding && 'k-holding', className)}
      onPointerDown={start}
      onPointerUp={(e) => {
        onPointerUp?.(e)
        stop()
      }}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.detail === 0) fire.current() // Enter or Space on a focused button
      }}
    />
  )
}

export interface ChoiceProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  world?: World
  /** The key that picks it, usually a digit: k="1". */
  k?: string
  /** What you say or do. */
  label: ReactNode
  /** What it costs or earns, e.g. a <Delta>. Drawn right-aligned on the work laptop, under the label elsewhere. */
  detail?: ReactNode
  /** Highlighted: hovered by keyboard, or the one you picked. */
  selected?: boolean
  /** After the fact: the right call, or the wrong one. */
  mark?: 'right' | 'wrong'
}

/** A numbered option row: ping replies, decision-card options, neighbour pitches, demand answers. */
export function Choice({ world, k, label, detail, selected, mark, className, onMouseDown, ...rest }: ChoiceProps) {
  const w = useWorld(world)
  return (
    <button
      type="button"
      className={cx('k-choice', worldClass(w, mark === 'right' ? 'good' : mark === 'wrong' ? 'bad' : undefined), selected && 'k-on', mark && `k-mark-${mark}`, className)}
      onMouseDown={(e) => {
        keepFocus(e)
        onMouseDown?.(e)
      }}
      {...rest}
    >
      {k && <Kbd k={k} size={w === 'gov' ? 'sm' : w === 'dev' ? 'md' : 'lg'} />}
      <span className="k-choice-label">{label}</span>
      {detail !== undefined && detail !== null && <small className="k-choice-detail">{detail}</small>}
      {mark && <span className="k-choice-mark" aria-label={mark === 'right' ? 'Right call' : 'Wrong call'}>{mark === 'right' ? '✓' : '✗'}</span>}
    </button>
  )
}
