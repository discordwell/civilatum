// Short-lived messages: a bureaucratic notice at work, a glowing notifier at home, a hype banner in the room.
import type { ReactNode } from 'react'
import type { Toast as SimToast } from '../../sim/types'
import { cx, useWorld, worldClass } from './world'
import type { Tone, World } from './world'
import './Toast.css'

/** Which world a sim toast's `side` draws in. */
export const SIDE_WORLD: Record<SimToast['side'], World> = { work: 'gov', home: 'dev', room: 'game' }

// Even good news reaches the work laptop as a form letter.
const GOV_TITLE: Record<Tone, string> = {
  good: 'Notice of Favorable Outcome',
  bad: 'Security Notice',
  warn: 'Advisory',
  info: 'Notification',
  hype: 'Notice',
  neutral: 'Notification',
  alarm: 'Alert',
}

export interface ToastProps {
  tone?: Tone
  world?: World
  /** Work toasts have a title strip; this replaces the form-letter default. Ignored elsewhere. */
  title?: ReactNode
  /** Fading out. */
  leaving?: boolean
  onClose?: () => void
  className?: string
  children: ReactNode
}

/** One toast. Usually you render ToastStack instead, which reads the sim's toasts. */
export function Toast({ tone = 'info', world, title, leaving, onClose, className, children }: ToastProps) {
  const w = useWorld(world)
  const loud = tone === 'bad' || tone === 'warn' || tone === 'alarm'
  return (
    <div className={cx('k-toast', worldClass(w, tone), leaving && 'k-leaving', className)} role={loud ? 'alert' : 'status'}>
      {w === 'gov' && (
        <div className="k-toast-title">
          <span>{title ?? GOV_TITLE[tone]}</span>
          {onClose && (
            <button type="button" className="k-winbtn" onClick={onClose} aria-label="Dismiss">
              ×
            </button>
          )}
        </div>
      )}
      <div className="k-toast-body">
        {w === 'gov' ? (
          <span className={cx('k-toast-icon', loud ? 'k-icon-warn' : 'k-icon-info')} aria-hidden="true" />
        ) : (
          <i className="k-toast-dot" aria-hidden="true" />
        )}
        <span className="k-toast-text">{children}</span>
        {w !== 'gov' && onClose && (
          <button type="button" className="k-toast-x" onClick={onClose} aria-label="Dismiss">
            ×
          </button>
        )}
      </div>
    </div>
  )
}

export interface ToastStackProps {
  toasts: SimToast[]
  /** Only toasts for this side. Each toast draws in its side's world unless `world` is given. */
  side?: SimToast['side']
  world?: World
  /** Show at most this many, newest kept. Default 4. */
  max?: number
  className?: string
}

/** The sim's toasts, newest at the bottom, fading out over their last moments. Position it yourself. */
export function ToastStack({ toasts, side, world, max = 4, className }: ToastStackProps) {
  const shown = (side ? toasts.filter((t) => t.side === side) : toasts).slice(-max)
  return (
    <div className={cx('k-toasts', className)} aria-live="polite">
      {shown.map((t) => (
        <Toast key={t.id} tone={t.tone} world={world ?? SIDE_WORLD[t.side]} leaving={t.ttl < 0.45}>
          {t.text}
        </Toast>
      ))}
    </div>
  )
}
